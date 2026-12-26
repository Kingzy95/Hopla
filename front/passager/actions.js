// Boutons : le nom de l'action correspond à l'attribut data-do du bouton.
import { $ } from '../commun/js/dom.js';
import { probleme, voir } from './affichage.js';
import { action, synchroniser } from './course.js';
import { autreVille, etat, souvenir } from './etat.js';
import { estimer, poser } from './lieux.js';
import { appel, sortir } from './session.js';

export const ACTIONS = {
  accueil() {
    etat.arrivee = null;
    etat.est = null;
    voir('accueil');
  },
  depart() {
    etat.champ = 'depart';
    voir('recherche');
  },
  arrivee() {
    etat.champ = 'arrivee';
    voir('recherche');
  },
  inverser() {
    [etat.depart, etat.arrivee] = [etat.arrivee, etat.depart];
    estimer();
  },
  ici() {
    if (!navigator.geolocation) return probleme(new Error('Position indisponible sur cet appareil.'));
    navigator.geolocation.getCurrentPosition(
      async p => {
        try {
          etat.champ = 'depart';
          await poser(await appel(`/api/lieux/proche?p=${p.coords.longitude},${p.coords.latitude}`));
        } catch (e) {
          probleme(e);
        }
      },
      () => probleme(new Error('Position refusée. Cherchez un lieu ou touchez la carte.')),
      { timeout: 10000, enableHighAccuracy: true },
    );
  },
  async commander() {
    etat.repere = $('#rep').value;
    const b = $('[data-do=commander]');
    b.disabled = true;
    await action('/api/courses', {
      estimation: etat.est.id,
      vehicule: etat.vehicule,
      paiement: etat.paiement,
      repere: etat.repere,
    });
    if (b.isConnected) {
      b.disabled = false;
      if (etat.err.includes('expiré')) estimer();
    }
  },
  annuler() {
    if (!etat.sur) {
      etat.sur = true;
      return voir(etat.ecran, true);
    }
    action(`/api/courses/${etat.course.id}/annuler`).then(() => {
      if (!etat.course && etat.est) estimer();
    });
  },
  abord() {
    action(`/api/courses/${etat.course.id}/a-bord`);
  },
  async finir() {
    const id = etat.course.id;
    if (etat.note) appel(`/api/courses/${id}/note`, { note: etat.note }, { insister: true }).catch(() => {});
    etat.depart = etat.course.arrivee;
    etat.course = null;
    etat.repere = '';
    ACTIONS.accueil();
    synchroniser();
  },
  reessayer() {
    etat.course = null;
    etat.est || etat.arrivee ? estimer() : ACTIONS.accueil();
  },
  async historique() {
    await synchroniser();
    voir('historique');
  },
  sortir,
  async ville() {
    const [k] = autreVille();
    try {
      const r = await appel('/api/ville', { ville: k });
      etat.moi = { jeton: r.jeton, utilisateur: { ...etat.moi.utilisateur, ville: k } };
      souvenir.ecrire(etat.moi);
      location.reload();
    } catch (e) {
      probleme(e);
    }
  },
};
