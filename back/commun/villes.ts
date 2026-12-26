// Villes desservies et limites géographiques.
export type Point = { lng: number; lat: number };
export type Lieu = Point & { nom: string };
export type IdVille = 'brazzaville' | 'pointe-noire';

export const VILLES: Record<
  IdVille,
  { nom: string; centre: [number, number]; cadre: [number, number, number, number] }
> = {
  brazzaville: { nom: 'Brazzaville', centre: [15.2663, -4.2634], cadre: [15.12, -4.36, 15.36, -4.12] },
  'pointe-noire': { nom: 'Pointe-Noire', centre: [11.8635, -4.7889], cadre: [11.78, -4.9, 12.0, -4.66] },
};

export const dansVille = (v: IdVille, p: Point): boolean => {
  const [o, s, e, n] = VILLES[v].cadre;
  return p.lng > o && p.lng < e && p.lat > s && p.lat < n;
};
