// Recherche de lieux dans les données OpenStreetMap.
import { readFileSync } from 'node:fs';
import { Erreur } from '../commun/erreur.ts';
import type { Routes } from '../commun/serveur.ts';
import { VILLES, dansVille, type IdVille } from '../commun/villes.ts';
import { point, ville } from './parametres.ts';

type L = { nom: string; genre: string; p: number; c: [number, number]; q?: string; cle: string };
const norme = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const charger = (sorte: 'lieux' | 'rues') =>
  Object.fromEntries(
    Object.keys(VILLES).map(v => [
      v,
      (JSON.parse(readFileSync(`/donnees/villes/${v}.${sorte}.json`, 'utf8')) as L[]).map(l => ({
        ...l,
        cle: norme(`${l.nom} ${l.genre} ${l.q ?? ''}`),
      })),
    ]),
  ) as Record<IdVille, L[]>;
const ABREGES: Record<string, string> = { bd: 'boulevard', bld: 'boulevard', ave: 'avenue', rte: 'route' };
const LIEUX = charger('lieux');
const RUES = charger('rues'); // à part : « Près de… » se base sur les lieux, pas sur le milieu des rues
const sortie = (l: L) => ({ nom: l.nom, genre: l.genre, quartier: l.q ?? '', lng: l.c[0], lat: l.c[1] });
const metres = (a: [number, number], b: [number, number]) =>
  Math.hypot((a[0] - b[0]) * 111_000, (a[1] - b[1]) * 111_000); // près de l'équateur

export const routesLieux: Routes = {
  'GET /lieux': ({ query }) => {
    const v = ville(query);
    const mots = norme(query.get('q') ?? '')
      .split(' ')
      .filter(Boolean)
      .map(m => ABREGES[m] ?? m);
    if (!mots.length) {
      const genres = [
        'Aéroport',
        'Marché',
        'Université',
        'Hôpital',
        'Stade',
        'Gare',
        'Mairie',
        'Supermarché',
      ];
      return { lieux: genres.flatMap(g => LIEUX[v].find(l => l.genre === g) ?? []).map(sortie) };
    }
    return {
      lieux: [...LIEUX[v], ...RUES[v]]
        .filter(l => mots.every(m => l.cle.includes(m)))
        .map(l => ({ l, s: l.p + (norme(l.nom).startsWith(mots[0]!) ? 10 : 0) }))
        .sort((a, b) => b.s - a.s)
        .slice(0, 12)
        .map(x => sortie(x.l)),
    };
  },
  'GET /proche': ({ query }) => {
    const v = ville(query);
    const p = point(query.get('p'));
    if (!dansVille(v, { lng: p[0], lat: p[1] }))
      throw new Erreur(422, 'hors_zone', `Ce point est hors de ${VILLES[v].nom}.`);
    let mieux: L | undefined;
    let d = Infinity;
    for (const l of LIEUX[v]) {
      const x = metres(l.c, p) / (l.genre === 'Quartier' ? 0.3 : 1);
      if (x < d) {
        d = x;
        mieux = l;
      }
    }
    const nom = !mieux
      ? 'Point sur la carte'
      : d < 40
        ? mieux.nom
        : d < 400
          ? `Près de ${mieux.nom}`
          : 'Point sur la carte';
    return { nom, lng: p[0], lat: p[1] };
  },
};
