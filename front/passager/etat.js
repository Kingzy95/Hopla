// État de l'application passager : tout ce que les écrans affichent se trouve ici.
import { memoire } from '../commun/js/memoire.js';

export const souvenir = memoire('hopla-passager');
export const FINIS = ['terminee', 'annulee', 'sans_chauffeur'];

export const etat = {
  // Contexte, rempli au démarrage
  config: null,
  moi: souvenir.lire(),
  carte: null,
  lien: null,
  rafraichir: null,
  // Commande et course en cours
  ecran: 'accueil',
  champ: 'arrivee',
  depart: null,
  arrivee: null,
  est: null,
  vehicule: 'hop',
  paiement: 'especes',
  repere: '',
  course: null,
  hist: [],
  pos: null,
  note: 0,
  sur: false,
  occupe: false,
  err: '',
};

export const autreVille = () =>
  Object.entries(etat.config.villes).find(([k]) => k !== etat.moi.utilisateur.ville);
