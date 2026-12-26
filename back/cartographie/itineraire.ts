// Itinéraires OSRM et consignes de conduite en français.

import { appel } from '../commun/appel.ts';
import { env } from '../commun/environnement.ts';
import { Erreur } from '../commun/erreur.ts';
import { FACTEUR_CIRCULATION } from '../commun/reglages.ts';
import type { Routes } from '../commun/serveur.ts';
import { point } from './parametres.ts';

const VIRAGE: Record<string, string> = {
  left: 'à gauche',
  right: 'à droite',
  'slight left': 'légèrement à gauche',
  'slight right': 'légèrement à droite',
  'sharp left': 'franchement à gauche',
  'sharp right': 'franchement à droite',
  straight: 'tout droit',
  uturn: 'demi-tour',
};

export const routesItineraire: Routes = {
  'GET /itineraire': async ({ query }) => {
    const a = point(query.get('de'));
    const b = point(query.get('a'));
    const r = await appel(
      `${env('OSRM_URL')}/route/v1/driving/${a};${b}?overview=full&geometries=polyline&steps=true`,
    ).catch(e => {
      if (e.statut === 400) throw new Erreur(422, 'sans_route', 'Aucune route entre ces deux points.');
      throw e;
    });
    const it = r.routes[0];
    if (r.waypoints.some((w: any) => w.distance > 700))
      throw new Erreur(422, 'sans_route', 'Ce point est trop loin d’une route.');
    const etapes = it.legs[0].steps.map((s: any) => ({
      lng: s.maneuver.location[0],
      lat: s.maneuver.location[1],
      texte:
        s.maneuver.type === 'arrive'
          ? 'Arrivée'
          : s.maneuver.type === 'depart'
            ? 'Départ'
            : s.maneuver.type.includes('rotary') || s.maneuver.type.includes('roundabout')
              ? `Rond-point, sortie ${s.maneuver.exit ?? 1}`
              : s.maneuver.modifier in VIRAGE && !['straight', 'uturn'].includes(s.maneuver.modifier)
                ? `Prenez ${VIRAGE[s.maneuver.modifier]}`
                : s.maneuver.modifier === 'uturn'
                  ? 'Faites demi-tour'
                  : 'Continuez tout droit',
      rue: s.name ?? '',
    }));
    return {
      metres: Math.round(it.distance),
      secondes: Math.round(it.duration * FACTEUR_CIRCULATION),
      trace: it.geometry,
      etapes,
    };
  },
};
