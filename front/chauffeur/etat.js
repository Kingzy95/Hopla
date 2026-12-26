// État de l'application chauffeur : tout ce que les écrans affichent se trouve ici.
import { memoire } from '../commun/js/memoire.js';

export const souvenir = memoire('hopla-chauffeur');

export const etat = {
  // Contexte, rempli au démarrage
  config: null,
  moi: souvenir.lire(),
  carte: null,
  lien: null,
  veille: null,
  // Service et course en cours
  enLigne: false,
  simule: true,
  pos: null,
  cap: 0,
  offre: null,
  course: null,
  route: null,
  compte: null,
  fin: null,
  sur: false,
  err: '',
  occupe: false,
  code: '',
};
