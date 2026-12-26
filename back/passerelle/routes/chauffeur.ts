// Demandes du chauffeur (étape 15).

import { appel } from '../../commun/appel.ts';
import { Erreur } from '../../commun/erreur.ts';
import { type Offre, verifier } from '../../commun/jetons.ts';
import type { Requete, Routes } from '../../commun/serveur.ts';
import { tracer } from '../../commun/trace.ts';
import { dansVille, type IdVille, VILLES } from '../../commun/villes.ts';
import { ATTRIBUTION, COMPTES, COURSES, DEMO, occuper, sansIds } from '../contexte.ts';
import { session } from '../securite.ts';

/** Droits gardés quelques secondes : la position arrive toutes les 4 secondes. */
const droits = new Map<string, { statut: string; solde: number; t: number }>();
async function verifierDroits(id: string) {
  const d = droits.get(id);
  if (d && Date.now() - d.t < 10_000) return d;
  let n;
  try {
    n = { ...(await appel(`${COURSES}/chauffeurs/${id}/droits`)), t: Date.now() };
  } catch (e) {
    // Service de courses en panne : un chauffeur déjà en ligne le reste quelques minutes.
    if (d && e instanceof Erreur && e.statut === 503 && Date.now() - d.t < 300_000) return d;
    throw e;
  }
  if (droits.size > 20_000) droits.clear();
  droits.set(id, n);
  return n;
}
const argent = (action: 'recharge' | 'retrait') => async (r: Requete) => {
  const u = session(r, 'chauffeur');
  if (!DEMO) throw new Erreur(503, 'bientot', 'Mobile Money n’est pas encore branché.'); // simulé : jamais hors essai
  const { montant, operateur, cle } = r.corps;
  droits.delete(u.id);
  return appel(`${COURSES}/chauffeurs/${u.id}/${action}`, { montant, operateur, cle });
};

function demarche(action: string) {
  return async (r: Requete) => {
    const s = session(r, 'chauffeur');
    const reponse = action === 'accepter' || action === 'refuser';
    if (reponse) {
      const o = verifier<Offre>('offre', r.corps.offre);
      if (o) tracer(15, o.passager, action === 'accepter' ? 'offre acceptée' : 'offre refusée');
    }
    const c = await appel(`${COURSES}/courses/${encodeURIComponent(r.params.id!)}/${action}`, {
      chauffeur: s.id,
      offre: r.corps.offre,
      code: r.corps.code,
    });
    if (action === 'accepter') await occuper(s.id, { occupe: true });
    droits.delete(s.id);
    if (action === 'fin' || action === 'abandonner')
      await occuper(s.id, { occupe: false, course: r.params.id });
    return sansIds(c);
  };
}

export const routesChauffeur: Routes = {
  'GET /api/chauffeur/etat': async r => {
    const u = session(r, 'chauffeur');
    const e = await appel(`${COURSES}/chauffeurs/${u.id}/etat`);
    await occuper(u.id, { occupe: !!e.course });
    return e;
  },
  'POST /api/chauffeur/position': async r => {
    const u = session(r, 'chauffeur');
    const { lng, lat } = r.corps;
    const cap = Number(r.corps.cap) || 0;
    if (typeof lng !== 'number' || typeof lat !== 'number' || !dansVille(u.ville as IdVille, { lng, lat }))
      throw new Erreur(422, 'hors_zone', `Vous êtes hors de ${VILLES[u.ville].nom}.`);
    if (typeof r.corps.course === 'string')
      return appel(`${COURSES}/courses/${encodeURIComponent(r.corps.course)}/position`, {
        chauffeur: u.id,
        lng,
        lat,
        cap,
      });
    const disponible = r.corps.disponible === true;
    const d = disponible ? await verifierDroits(u.id) : { statut: 'valide', solde: 0 };
    if (d.statut !== 'valide')
      throw new Erreur(403, d.statut, 'Votre compte doit être validé avant de rouler.');
    return appel(`${ATTRIBUTION}/positions`, {
      chauffeur: u.id,
      ville: u.ville,
      vehicule: u.vehicule,
      lng,
      lat,
      disponible,
      solde: d.solde,
    });
  },
  'GET /api/chauffeur/dossier': r => appel(`${COMPTES}/chauffeurs/${session(r, 'chauffeur').id}/dossier`),
  'POST /api/chauffeur/pieces/:genre': r =>
    appel(
      `${COMPTES}/chauffeurs/${session(r, 'chauffeur').id}/pieces/${encodeURIComponent(r.params.genre!)}`,
      {},
    ),
  'GET /api/chauffeur/solde': r => appel(`${COURSES}/chauffeurs/${session(r, 'chauffeur').id}/solde`),
  'POST /api/chauffeur/recharge': argent('recharge'),
  'POST /api/chauffeur/retrait': argent('retrait'),
  'POST /api/courses/:id/noter-passager': r =>
    appel(`${COURSES}/courses/${encodeURIComponent(r.params.id!)}/noter-passager`, {
      chauffeur: session(r, 'chauffeur').id,
      note: r.corps.note,
    }),
  'POST /api/courses/:id/accepter': demarche('accepter'),
  'POST /api/courses/:id/refuser': demarche('refuser'),
  'POST /api/courses/:id/arrivee': demarche('arrivee'),
  'POST /api/courses/:id/depart': demarche('depart'),
  'POST /api/courses/:id/fin': demarche('fin'),
  'POST /api/courses/:id/abandonner': demarche('abandonner'),
};
