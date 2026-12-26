// Adresses des services appelés et mode démonstration.

import { appel } from '../commun/appel.ts';
import { env } from '../commun/environnement.ts';

export const COMPTES = env('COMPTES_URL');
export const COURSES = env('COURSES_URL');
export const MESSAGES = env('MESSAGES_URL');
export const CARTE = env('CARTE_URL');
export const ATTRIBUTION = env('ATTRIBUTION_URL');
export const PORTS_CHAUFFEUR = env('PORTS_CHAUFFEUR').split(',').map(Number);
/** Mode d'essai : code de connexion affiché, robots et page du schéma. À couper en production. */
export const DEMO = process.env.MODE_DEMO === '1';

export const occuper = (id: string, corps: object) =>
  appel(`${ATTRIBUTION}/chauffeurs/${id}/etat`, corps, 3000).catch(() => {}); // rattrapé par /api/chauffeur/etat
export const sansIds = ({ passagerId, chauffeurId, ...c }: any) => c;
