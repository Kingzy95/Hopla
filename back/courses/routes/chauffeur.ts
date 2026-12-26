// Actions du chauffeur : répondre, arriver, partir, finir (étapes 16 et 17).

import { Erreur } from '../../commun/erreur.ts';
import { publier } from '../../commun/evenements.ts';
import { ESSAIS_MAX } from '../../commun/reglages.ts';
import type { Routes } from '../../commun/serveur.ts';
import { tracer } from '../../commun/trace.ts';
import { uuid } from '../../commun/validation.ts';
import { bd } from '../base.ts';
import { droits } from '../comptes.ts';
import { controlerOffre, passer } from '../etats.ts';
import { annoncer } from '../evenements.ts';
import { enfiler } from '../file.ts';
import { COMPLET, ids, lire, pourChauffeur } from '../modele.ts';
import { finDeCourse } from '../solde.ts';

export const routesChauffeur: Routes = {
  'GET /chauffeurs/:id/etat': async ({ params }) => {
    const id = uuid(params.id);
    const c = (
      await bd.query(`${COMPLET} WHERE c.chauffeur_id=$1 AND c.statut IN ('acceptee','arrivee','en_route')`, [
        id,
      ])
    ).rows[0];
    const g = (
      await bd.query(
        `SELECT count(*)::int AS courses, coalesce(sum(prix),0)::int AS total, coalesce(sum(prix-commission),0)::int AS net, coalesce(sum(prix) FILTER (WHERE paiement='especes'),0)::int AS especes FROM courses WHERE chauffeur_id=$1 AND statut='terminee' AND terminee_le >= date_trunc('day', now() AT TIME ZONE 'Africa/Brazzaville') AT TIME ZONE 'Africa/Brazzaville'`,
        [id],
      )
    ).rows[0];
    const n = (
      await bd.query('SELECT round(avg(note),1)::float AS note FROM courses WHERE chauffeur_id=$1', [id])
    ).rows[0];
    const h = await bd.query(
      `${COMPLET} WHERE c.chauffeur_id=$1 AND c.statut='terminee' ORDER BY c.terminee_le DESC LIMIT 30`,
      [id],
    );
    return {
      course: c ? pourChauffeur(c) : null,
      gains: g,
      note: n.note,
      ...(await droits(id)),
      historique: h.rows.map(x => ({ ...pourChauffeur(x), trace: '' })),
    };
  },
  'POST /courses/:id/accepter': async ({ params, corps: c }) => {
    const id = uuid(params.id);
    const o = controlerOffre(c.offre, id, c.chauffeur);
    tracer(16, o.passager, 'acceptation transmise');
    const d = await droits(c.chauffeur);
    if (d.statut !== 'valide') throw new Erreur(403, d.statut, 'Votre compte ne permet pas de rouler.');
    const demandee = await lire(id);
    if (demandee?.paiement === 'especes' && d.solde < demandee.commission)
      throw new Erreur(403, 'solde', 'Solde trop bas pour cette course. Rechargez votre compte.');
    let r;
    try {
      r = await bd.query(
        `UPDATE courses SET chauffeur_id=$2, statut='acceptee', acceptee_le=now(), version=version+1 WHERE id=$1 AND statut='recherche' RETURNING id`,
        [id, c.chauffeur],
      );
    } catch (e: any) {
      if (e.constraint === 'un_chauffeur_une_course')
        throw new Erreur(409, 'deja_en_course', 'Vous avez déjà une course en cours.');
      throw e;
    }
    const n = await lire(id);
    if (!r.rowCount) {
      if (n?.chauffeur_id === c.chauffeur && n.statut === 'acceptee')
        return { ...pourChauffeur(n), ...ids(n) };
      throw new Erreur(409, 'prise', 'Cette course n’est plus disponible.');
    }
    tracer(17, o.passager, 'chauffeur enregistré');
    await annoncer(n);
    return { ...pourChauffeur(n), ...ids(n) };
  },
  'POST /courses/:id/refuser': async ({ params, corps: c }) => {
    const id = uuid(params.id);
    const o = controlerOffre(c.offre, id, c.chauffeur);
    tracer(16, o.passager, 'refus transmis');
    const r = await bd.query(
      `UPDATE courses SET essai=essai+1, relance_le=now() WHERE id=$1 AND statut='recherche' AND essai < $2 RETURNING id`,
      [id, ESSAIS_MAX],
    );
    if (r.rowCount) await enfiler(await lire(id), c.chauffeur);
    return { ok: true };
  },
  'POST /courses/:id/arrivee': async ({ params, corps }) => {
    const c = await passer(uuid(params.id), corps.chauffeur, 'chauffeur', ['acceptee'], `statut='arrivee'`);
    return { ...pourChauffeur(c), ...ids(c) };
  },
  'POST /courses/:id/depart': async ({ params, corps }) => {
    // le chauffeur saisit le code du passager
    const id = uuid(params.id);
    const c0 = await lire(id);
    if (!c0 || c0.chauffeur_id !== corps.chauffeur)
      throw new Erreur(404, 'introuvable', 'Course introuvable.');
    if (String(corps.code) !== c0.code)
      throw new Erreur(422, 'code', 'Code incorrect. Redemandez-le au passager.');
    const c = await passer(id, corps.chauffeur, 'chauffeur', ['arrivee'], `statut='en_route'`);
    return { ...pourChauffeur(c), ...ids(c) };
  },
  'POST /courses/:id/fin': async ({ params, corps }) => {
    // Mobile Money simulé : aucun opérateur n'est contacté
    const c = await passer(
      uuid(params.id),
      corps.chauffeur,
      'chauffeur',
      ['en_route'],
      `statut='terminee', terminee_le=now(), recu=CASE paiement WHEN 'especes' THEN 'ESPECES' ELSE 'SIMULE-'||upper(left(id::text,8)) END`,
      finDeCourse,
    );
    return { ...pourChauffeur(c), ...ids(c) };
  },
  'POST /courses/:id/noter-passager': async ({ params, corps }) => {
    const n = Number(corps.note);
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new Erreur(400, 'note', 'Note entre 1 et 5.');
    const r = await bd.query(
      `UPDATE courses SET note_passager=$3 WHERE id=$1 AND chauffeur_id=$2 AND statut='terminee'`,
      [uuid(params.id), corps.chauffeur, n],
    );
    if (!r.rowCount) throw new Erreur(404, 'introuvable', 'Course introuvable.');
    return { ok: true };
  },
  'POST /courses/:id/abandonner': async ({ params, corps }) => {
    // le chauffeur renonce : on cherche quelqu'un d'autre
    const c = await passer(
      uuid(params.id),
      corps.chauffeur,
      'chauffeur',
      ['acceptee', 'arrivee'],
      `statut='recherche', chauffeur_id=NULL, acceptee_le=NULL, essai=CASE WHEN essai>=${ESSAIS_MAX} THEN ${ESSAIS_MAX} ELSE essai+1 END, relance_le=now()`,
    );
    await enfiler(c, corps.chauffeur);
    return { ok: true, ...ids(c) };
  },
  'POST /courses/:id/position': async ({ params, corps: c }) => {
    const r = (
      await bd.query(
        `SELECT passager_id FROM courses WHERE id=$1 AND chauffeur_id=$2 AND statut IN ('acceptee','arrivee','en_route')`,
        [uuid(params.id), c.chauffeur],
      )
    ).rows[0];
    if (r)
      await publier(r.passager_id, {
        type: 'position',
        course: params.id,
        lng: c.lng,
        lat: c.lat,
        cap: c.cap,
      });
    return { suivi: !!r };
  },
};
