// Offre et course en cours : événements reçus en direct et ordres envoyés.
import { $ } from '../commun/js/dom.js';
import { probleme, voir } from './affichage.js';
import { ecran } from './ecrans.js';
import { etat } from './etat.js';
import { position, tracer } from './position.js';
import { appel, sortir } from './session.js';

async function changer(c) {
  etat.course = c;
  etat.offre = null;
  etat.code = '';
  await tracer();
  voir();
}

/** Compte à rebours de l'offre affichée. */
export function decompter() {
  const o = etat.offre;
  if (!o || etat.course) return;
  const r = o.fin - Date.now();
  if (r <= 0) {
    etat.offre = null;
    etat.err = '';
    voir();
    probleme(new Error('Offre expirée, passée à un autre chauffeur.'));
    return;
  }
  if ($('#reste')) {
    $('#reste').style.width = `${(100 * r) / o.duree}%`;
    $('#sec').textContent = `${Math.ceil(r / 1000)} s`;
  }
}

export async function synchroniser(p) {
  if (p?.code === 'session') return sortir();
  if (p?.code === 'ailleurs') {
    etat.enLigne = false;
    etat.lien.fermer();
    etat.offre = null;
    voir();
    return probleme(new Error('Compte ouvert sur un autre appareil. Rechargez pour reprendre ici.'));
  }
  try {
    etat.compte = await appel('/api/chauffeur/etat');
    const c = etat.compte.course;
    if (c ? c.id !== etat.course?.id || c.version > etat.course.version : etat.course) {
      etat.enLigne ||= !!c;
      await changer(c);
    } else if (ecran() === 'repos') voir(true);
    position();
  } catch (e) {
    probleme(e);
  }
}
export const recu = async m => {
  if (m.type === 'offre') {
    if (etat.course || etat.offre || etat.fin || !etat.enLigne) return;
    etat.offre = { ...m, fin: Date.now() + m.duree };
    navigator.vibrate?.([200, 100, 200]);
    voir();
  }
  if (m.type === 'annulee' && etat.course?.id === m.course) {
    await changer(null);
    probleme(new Error('Le passager a annulé la course.'));
    position();
  }
  if (m.type === 'a_bord' && etat.course?.id === m.course) synchroniser();
};
export async function avancer(quoi, corps = {}) {
  if (etat.occupe) return;
  etat.occupe = true;
  etat.err = '';
  const id = (etat.course ?? etat.offre)?.id ?? etat.offre?.course;
  try {
    const c = await appel(`/api/courses/${id}/${quoi}`, corps);
    if (quoi === 'fin') {
      etat.fin = c;
      etat.course = null;
      etat.route = null;
      voir();
    } else if (quoi === 'abandonner') {
      await changer(null);
      position();
    } else if (quoi === 'refuser') {
      etat.offre = null;
      voir();
    } else await changer(c);
  } catch (e) {
    if (quoi === 'accepter' || quoi === 'refuser') {
      etat.offre = null;
      voir();
    }
    probleme(e);
    if (e.code === 'etat' || e.code === 'reseau') synchroniser();
  } finally {
    etat.occupe = false;
  }
}
