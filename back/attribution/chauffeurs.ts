// Position et disponibilité des chauffeurs.

import type { Routes } from '../commun/serveur.ts';
import { cleGeo, liberer, positions } from './memoires.ts';
import { notifier } from './notifier.ts';

export const routesChauffeurs: Routes = {
  // Les positions des téléphones alimentent le cache que ce service possède.
  'POST /positions': async ({ corps: c }) => {
    const geo = cleGeo(c.ville, c.vehicule);
    if (!c.disponible || (await positions.exists(`occupe:${c.chauffeur}`))) {
      await positions.zrem(geo, c.chauffeur);
      return { disponible: false };
    }
    await positions
      .multi()
      .geoadd(geo, c.lng, c.lat, c.chauffeur)
      .set(`vu:${c.chauffeur}`, 1, 'EX', 20)
      .set(`solde:${c.chauffeur}`, Number(c.solde) || 0, 'EX', 20)
      .exec();
    return { disponible: true };
  },
  'POST /chauffeurs/:id/etat': async ({ params, corps }) => {
    if (corps.occupe) await positions.set(`occupe:${params.id}`, 1, 'EX', 14_400);
    else {
      await positions.del(`occupe:${params.id}`);
      if (corps.course) await liberer(params.id!, corps.course);
    }
    if (corps.message) await notifier(params.id!, corps.message);
    return { ok: true };
  },
};
