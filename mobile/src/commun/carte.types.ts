// Ce que l'app demande à la carte de montrer.
import type { Bornes } from './geo';
import type { Coord, Lieu, Vehicule, Ville } from './types';

export type Vue = {
  ville: Ville;
  sombre: boolean;
  depart?: Lieu | null;
  arrivee?: Lieu | null;
  trace?: string;
  approche?: string;
  voiture?: { p: Coord; cap: number; vehicule: Vehicule } | null;
  bornes: Bornes | null;
  zoom?: number;
  marges: { top: number; bottom: number; left?: number; right?: number };
  /** Change pour ramener la carte sur le trajet après un déplacement à la main. */
  recentrer: number;
};
export type PropsCarte = { vue: Vue; onTouche?: (p: Coord) => void };
