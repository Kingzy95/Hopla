// Course en cours : événements reçus en direct et ordres envoyés.
import { probleme, distance, viser, voir, voirCourse } from './affichage.js';
import { etat, FINIS } from './etat.js';
import { appel, sortir } from './session.js';

function maj(c) {
  // ignore tout événement plus vieux que ce qu'on affiche
  if (etat.course?.id === c.id && c.version <= etat.course.version) return;
  if (etat.course && etat.course.id !== c.id && FINIS.includes(c.statut)) return;
  if (etat.course?.id !== c.id) etat.note = 0;
  etat.course = c;
  if (c.statut === 'annulee') etat.course = null;
  etat.course ? voirCourse() : voir(etat.est ? 'choix' : 'accueil');
}
export async function synchroniser(p) {
  if (p?.code === 'session') return sortir();
  try {
    const e = await appel('/api/passager/etat');
    etat.hist = e.historique;
    if (e.course) {
      etat.depart ??= e.course.depart;
      maj(e.course);
    } else if (etat.course && !FINIS.includes(etat.course.statut)) {
      const f = e.historique.find(h => h.id === etat.course.id);
      if (f) maj(f);
      else {
        etat.course = null;
        voir('accueil');
      }
    }
  } catch (e) {
    probleme(e);
  }
}
export const recu = m => {
  if (m.type === 'course') maj(m.course);
  if (m.type === 'position' && m.course === etat.course?.id) {
    etat.pos = [m.lng, m.lat];
    etat.carte?.voiture(etat.pos, etat.course.vehicule, m.cap);
    distance();
    viser(false);
  }
};
export const action = async (chemin, corps = {}) => {
  if (etat.occupe) return;
  etat.occupe = true;
  etat.err = '';
  try {
    const c = await appel(chemin, corps, { insister: true });
    if (c.id) maj(c);
  } catch (e) {
    probleme(e);
    if (e.code === 'etat') synchroniser();
  } finally {
    etat.occupe = false;
  }
};
