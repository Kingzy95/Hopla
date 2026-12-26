// Recherche de lieux et itinéraires.

import { appel } from '../../commun/appel.ts';
import type { Routes } from '../../commun/serveur.ts';
import { texte } from '../../commun/validation.ts';
import { CARTE } from '../contexte.ts';
import { session } from '../securite.ts';

export const routesLieux: Routes = {
  'GET /api/lieux': r => {
    const u = session(r);
    return appel(`${CARTE}/lieux?${new URLSearchParams({ ville: u.ville, q: texte(r.query.get('q'), 60) })}`);
  },
  'GET /api/lieux/proche': r => {
    const u = session(r);
    return appel(`${CARTE}/proche?${new URLSearchParams({ ville: u.ville, p: r.query.get('p') ?? '' })}`);
  },
  'GET /api/itineraire': r => {
    session(r, 'chauffeur');
    return appel(
      `${CARTE}/itineraire?${new URLSearchParams({ de: r.query.get('de') ?? '', a: r.query.get('a') ?? '' })}`,
    );
  },
};
