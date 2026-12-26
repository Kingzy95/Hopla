// Demandes du passager (étape 1).

import { appel } from '../../commun/appel.ts';
import type { Requete, Routes } from '../../commun/serveur.ts';
import { tracer } from '../../commun/trace.ts';
import { COURSES, occuper, sansIds } from '../contexte.ts';
import { session } from '../securite.ts';

function demande(action: string, message?: string) {
  return async (r: Requete) => {
    const s = session(r, 'passager');
    if (action === 'annuler' || action === 'a-bord') tracer(1, s.id, action);
    const c = await appel(`${COURSES}/courses/${encodeURIComponent(r.params.id!)}/${action}`, {
      passager: s.id,
      note: r.corps.note,
    });
    if (message && c.chauffeurId)
      await occuper(c.chauffeurId, {
        occupe: action !== 'annuler',
        course: r.params.id,
        message: { type: message, course: r.params.id },
      });
    return sansIds(c);
  };
}

export const routesPassager: Routes = {
  'GET /api/passager/etat': r => appel(`${COURSES}/passagers/${session(r, 'passager').id}/etat`),
  'POST /api/estimations': r => {
    const u = session(r, 'passager');
    tracer(1, u.id, 'demande de prix');
    return appel(
      `${COURSES}/estimations`,
      { passager: u.id, ville: u.ville, depart: r.corps.depart, arrivee: r.corps.arrivee },
      10_000,
    );
  },
  'POST /api/courses': r => {
    const u = session(r, 'passager');
    tracer(1, u.id, 'commande');
    return appel(
      `${COURSES}/courses`,
      {
        passager: u.id,
        estimation: r.corps.estimation,
        vehicule: r.corps.vehicule,
        paiement: r.corps.paiement,
        repere: r.corps.repere,
      },
      10_000,
    );
  },
  'POST /api/courses/:id/a-bord': demande('a-bord', 'a_bord'),
  'POST /api/courses/:id/annuler': demande('annuler', 'annulee'),
  'POST /api/courses/:id/note': demande('note'),
};
