// Données échangées avec la passerelle.
export type Role = 'passager' | 'chauffeur';
export type Ville = 'brazzaville' | 'pointe-noire';
export type Vehicule = 'moto' | 'hop' | 'confort' | 'tribu';
export type Paiement = 'especes' | 'mtn' | 'airtel';
export type Operateur = Exclude<Paiement, 'especes'>;
export type Coord = [lng: number, lat: number];
export type Lieu = { nom: string; lng: number; lat: number };
export type LieuTrouve = Lieu & { genre: string; quartier: string };
export type Statut =
  'recherche' | 'acceptee' | 'arrivee' | 'en_route' | 'terminee' | 'annulee' | 'sans_chauffeur';

export type Config = {
  villes: Record<Ville, { nom: string; centre: Coord; cadre: [number, number, number, number] }>;
  vehicules: Record<Vehicule, { nom: string; detail: string }>;
  paiements: Record<Paiement, string>;
  portsChauffeur: number[];
  solde: { offert: number; rechargeMin: number; rechargeMax: number; retraitMin: number };
  demo: boolean;
};
export type Utilisateur = {
  id: string;
  telephone: string;
  prenom: string;
  nom: string;
  ville: Ville;
  vehicule?: Vehicule;
  modele?: string;
  plaque?: string;
};
export type Moi = { jeton: string; utilisateur: Utilisateur };

type CourseCommune = {
  id: string;
  statut: Statut;
  version: number;
  vehicule: Vehicule;
  prix: number;
  paiement: Paiement;
  depart: Lieu;
  arrivee: Lieu;
  metres: number;
  secondes: number;
  trace: string;
  ville: Ville;
  creeLe: string;
  termineeLe: string | null;
  annuleePar: string | null;
};
export type CoursePassager = CourseCommune & {
  code: string;
  note: number | null;
  chauffeur: {
    nom: string;
    telephone: string;
    modele: string;
    plaque: string;
    note: number | null;
    robot: boolean;
  } | null;
};
export type CourseChauffeur = CourseCommune & {
  commission: number;
  gain: number;
  passager: { nom: string; telephone: string; note: number | null };
};
export type Estimation = {
  id: string;
  depart: Lieu;
  arrivee: Lieu;
  metres: number;
  secondes: number;
  trace: string;
  prix: Record<Vehicule, number>;
};
export type Offre = {
  offre: string;
  course: string;
  duree: number;
  distance: number;
  prix: number;
  commission: number;
  gain: number;
  paiement: Paiement;
  metres: number;
  secondes: number;
  depart: Lieu;
  arrivee: Lieu;
  nom: string;
  note: number | null;
};
export type Message = { id: number; de: Role; texte: string; creeLe: string };
export type Piece = {
  genre: string;
  nom: string;
  statut: 'manquante' | 'verification' | 'validee' | 'a_refaire';
  motif: string;
};
export type Mouvement = { id: number; genre: string; montant: number; detail: string; creeLe: string };
