// Annonce d'un changement de course au passager (étape 18).
import { publier } from '../commun/evenements.ts';
import { tracer } from '../commun/trace.ts';
import { pourPassager } from './modele.ts';

export async function annoncer(c: any): Promise<void> {
  // étape 18
  tracer(18, c.passager_id, c.statut);
  await publier(c.passager_id, { type: 'course', course: pourPassager(c) }).catch(e =>
    console.error('kafka', e.message),
  ); // le passager se resynchronise à la reconnexion
}
