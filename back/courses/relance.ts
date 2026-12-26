// Relance des recherches restées sans réponse.

import { ESSAIS_MAX, RELANCE_MS } from '../commun/reglages.ts';
import { bd } from './base.ts';
import { annoncer } from './evenements.ts';
import { enfiler } from './file.ts';
import { lire } from './modele.ts';

// Relance : offre restée sans réponse, ou message perdu. SKIP LOCKED évite les doublons entre instances.
let occupe = false;
export const relance = setInterval(async () => {
  if (occupe) return;
  occupe = true;
  try {
    const f = await bd.query(
      `UPDATE courses SET statut='sans_chauffeur', version=version+1 WHERE id IN (SELECT id FROM courses WHERE statut='recherche' AND essai >= $1 AND relance_le < now() - $2 * interval '1 ms' FOR UPDATE SKIP LOCKED LIMIT 50) RETURNING id`,
      [ESSAIS_MAX, RELANCE_MS],
    );
    for (const { id } of f.rows) await annoncer(await lire(id));
    const r = await bd.query(
      `UPDATE courses SET essai=essai+1, relance_le=now() WHERE id IN (SELECT id FROM courses WHERE statut='recherche' AND essai < $1 AND relance_le < now() - $2 * interval '1 ms' FOR UPDATE SKIP LOCKED LIMIT 50) RETURNING id`,
      [ESSAIS_MAX, RELANCE_MS],
    );
    for (const { id } of r.rows) await enfiler(await lire(id));
  } catch (e) {
    console.error('relance', e);
  } finally {
    occupe = false;
  }
}, 1000);
