// Lecture des paramètres reçus.

import { Erreur } from '../commun/erreur.ts';
import { VILLES, type IdVille } from '../commun/villes.ts';

export const ville = (q: URLSearchParams): IdVille => {
  const v = q.get('ville') ?? '';
  if (!(v in VILLES)) throw new Erreur(400, 'ville', 'Ville non desservie.');
  return v as IdVille;
};
export const point = (s: string | null): [number, number] => {
  const [x, y] = (s ?? '').split(',').map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Erreur(400, 'point', 'Position invalide.');
  return [x!, y!];
};
