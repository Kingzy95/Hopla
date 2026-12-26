// Envoi des documents par le chauffeur.
import { Erreur } from '../../commun/erreur.ts';
import type { Routes } from '../../commun/serveur.ts';
import { uuid } from '../../commun/validation.ts';
import { bd } from '../base.ts';
import { lireDossier } from '../dossier.ts';

export const routesDossier: Routes = {
  'GET /chauffeurs/:id/dossier': ({ params }) => lireDossier(uuid(params.id)),
  'POST /chauffeurs/:id/pieces/:genre': async ({ params }) => {
    const id = uuid(params.id);
    const r = await bd.query(
      `UPDATE pieces SET statut='verification', motif='', maj_le=now() WHERE chauffeur_id=$1 AND genre=$2 AND statut IN ('manquante','a_refaire','verification')`,
      [id, params.genre],
    );
    if (!r.rowCount) throw new Erreur(409, 'piece', 'Ce document est déjà validé.');
    return lireDossier(id);
  },
};
