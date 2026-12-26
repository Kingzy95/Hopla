// Boutons : le nom de l'action correspond à l'attribut data-do du bouton.
import { viser, voir } from './affichage.js';
import { avancer, synchroniser } from './course.js';
import { etat } from './etat.js';
import { position } from './position.js';
import { appel, sortir } from './session.js';

export const ACTIONS = {
  ligne() {
    etat.enLigne = true;
    voir();
    position();
  },
  async pause() {
    etat.enLigne = false;
    voir();
    await appel('/api/chauffeur/position', { lng: etat.pos[0], lat: etat.pos[1], disponible: false }).catch(
      () => {},
    );
  },
  accepter() {
    avancer('accepter', { offre: etat.offre.offre });
  },
  refuser() {
    avancer('refuser', { offre: etat.offre.offre });
  },
  rouler() {
    if (!etat.route) return;
    if (etat.route.i >= etat.route.pts.length - 1) return;
    etat.route.roule = !etat.route.roule;
    voir(true);
    viser();
  },
  arrivee() {
    avancer('arrivee');
  },
  fin() {
    avancer('fin');
  },
  abandonner() {
    if (!etat.sur) {
      etat.sur = true;
      return voir(true);
    }
    avancer('abandonner');
  },
  suite() {
    etat.fin = null;
    voir();
    synchroniser();
  },
  sortir,
};
