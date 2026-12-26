// Changements d'état d'une course et contrôle des offres.

import { Erreur } from '../commun/erreur.ts';
import { type Offre, verifier } from '../commun/jetons.ts';
import type { PoolClient } from 'pg';
import { transaction } from './base.ts';
import { annoncer } from './evenements.ts';
import { lire, type Statut } from './modele.ts';

/**
 * Change l'état seulement si l'état actuel le permet : deux ordres simultanés ne passent jamais tous les deux.
 * `avec` : écritures liées, faites en même temps ou pas du tout.
 */
export async function passer(
  id: string,
  qui: string,
  role: 'passager' | 'chauffeur',
  de: Statut[],
  set: string,
  avec?: (c: PoolClient, course: any) => Promise<void>,
): Promise<any> {
  await transaction(async t => {
    const r = await t.query(
      `UPDATE courses SET ${set}, version=version+1 WHERE id=$1 AND ${role}_id=$2 AND statut=ANY($3) RETURNING *`,
      [id, qui, de],
    );
    if (!r.rowCount) throw new Erreur(409, 'etat', 'La course a changé entre-temps.');
    await avec?.(t, r.rows[0]);
  });
  const c = await lire(id);
  await annoncer(c);
  return c;
}
export function controlerOffre(j: unknown, course: string, chauffeur: string): Offre {
  const o = verifier<Offre>('offre', j);
  if (!o || o.course !== course || o.chauffeur !== chauffeur)
    throw new Erreur(410, 'offre_expiree', 'Trop tard, l’offre a expiré.');
  return o;
}
