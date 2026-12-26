// Recherche du chauffeur le plus proche et pose du verrou (étapes 11 à 13).

import { signer } from '../commun/jetons.ts';
import { DUREE_OFFRE_MS, RAYON_KM } from '../commun/reglages.ts';
import { tracer } from '../commun/trace.ts';
import { cleGeo, liberer, positions, verrous } from './memoires.ts';
import { notifier } from './notifier.ts';

export async function attribuer(d: any): Promise<void> {
  if (d.libere) await liberer(d.libere, d.course);
  if (!(await verrous.set(`traite:${d.course}:${d.essai}`, 1, 'PX', 60_000, 'NX'))) return; // message livré deux fois
  tracer(11, d.passager, `recherche à ${RAYON_KM} km`);
  const geo = cleGeo(d.ville, d.vehicule);
  const essayes = `essayes:${d.course}`;
  const proches = (await positions.geosearch(
    geo,
    'FROMLONLAT',
    d.depart.lng,
    d.depart.lat,
    'BYRADIUS',
    RAYON_KM,
    'km',
    'ASC',
    'COUNT',
    40,
    'WITHDIST',
  )) as [string, string][];
  for (const [chauffeur, km] of proches) {
    const [vu, occupe, solde] = await positions.mget(
      `vu:${chauffeur}`,
      `occupe:${chauffeur}`,
      `solde:${chauffeur}`,
    );
    if (!vu) {
      await positions.zrem(geo, chauffeur);
      continue;
    }
    // En espèces, la commission est prise sur le solde : il doit la couvrir.
    if (d.paiement === 'especes' && Number(solde) < d.commission) continue;
    if (occupe || (await verrous.sismember(essayes, chauffeur))) continue;
    if (!(await verrous.set(`verrou:${chauffeur}`, d.course, 'PX', DUREE_OFFRE_MS, 'NX'))) continue; // déjà sollicité ailleurs
    tracer(12, d.passager, 'verrou pris');
    const offre = signer('offre', { course: d.course, passager: d.passager, chauffeur }, DUREE_OFFRE_MS);
    tracer(13, d.passager, 'notification demandée');
    const livre = await notifier(chauffeur, {
      type: 'offre',
      offre,
      course: d.course,
      passager: d.passager,
      expire: Date.now() + DUREE_OFFRE_MS,
      duree: DUREE_OFFRE_MS,
      distance: Math.round(Number(km) * 1000),
      prix: d.prix,
      commission: d.commission,
      gain: d.prix - d.commission,
      paiement: d.paiement,
      metres: d.metres,
      secondes: d.secondes,
      depart: d.depart,
      arrivee: d.arrivee,
      repere: d.repere,
      nom: d.nom,
      note: d.note,
    });
    if (!livre) {
      await liberer(chauffeur, d.course);
      await positions.zrem(geo, chauffeur);
      continue;
    }
    await verrous.multi().sadd(essayes, chauffeur).expire(essayes, 900).exec();
    return;
  }
}
