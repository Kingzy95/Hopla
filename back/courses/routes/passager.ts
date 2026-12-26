// Actions du passager : commander, suivre, monter à bord, annuler, noter (étapes 7 et 8).
import { randomInt } from 'node:crypto';
import { Erreur } from '../../commun/erreur.ts';
import type { Routes } from '../../commun/serveur.ts';
import { PAIEMENTS, TAUX_COMMISSION, VEHICULES } from '../../commun/tarifs.ts';
import { tracer } from '../../commun/trace.ts';
import { texte, uuid } from '../../commun/validation.ts';
import { bd } from '../base.ts';
import { refuserBloque } from '../comptes.ts';
import { passer } from '../etats.ts';
import { enfiler } from '../file.ts';
import { COMPLET, ids, lire, pourPassager } from '../modele.ts';

export const routesPassager: Routes = {
  'POST /courses': async ({ corps: c }) => {
    tracer(7, c.passager, 'commande confirmée');
    const estimation = uuid(c.estimation);
    if (!Object.hasOwn(VEHICULES, c.vehicule) || !Object.hasOwn(PAIEMENTS, c.paiement))
      throw new Erreur(400, 'choix', 'Véhicule ou paiement inconnu.');
    const deja = (
      await bd.query(`${COMPLET} WHERE c.estimation_id=$1 AND c.passager_id=$2`, [estimation, c.passager])
    ).rows[0];
    if (deja) return pourPassager(deja);
    await refuserBloque(c.passager);
    let id: string | undefined;
    try {
      id = (
        await bd.query(
          `INSERT INTO courses (estimation_id,passager_id,vehicule,prix,commission,paiement,repere,code) SELECT e.id,e.passager_id,$3::text,(e.prix->>$3::text)::int,round((e.prix->>$3::text)::int*$7::numeric),$4,$5,$6 FROM estimations e WHERE e.id=$1 AND e.passager_id=$2 AND e.cree_le > now()-interval '15 minutes' ON CONFLICT (estimation_id) DO NOTHING RETURNING id`,
          [
            estimation,
            c.passager,
            c.vehicule,
            c.paiement,
            texte(c.repere, 160),
            String(randomInt(1000, 10000)),
            TAUX_COMMISSION,
          ],
        )
      ).rows[0]?.id;
    } catch (e: any) {
      if (e.constraint === 'un_passager_une_course') {
        const a = (await bd.query(`${COMPLET} WHERE c.estimation_id=$1`, [estimation])).rows[0];
        if (a) return pourPassager(a);
        throw new Erreur(409, 'deja_en_course', 'Vous avez déjà une course en cours.');
      }
      throw e;
    }
    if (!id) {
      const a = (
        await bd.query(`${COMPLET} WHERE c.estimation_id=$1 AND c.passager_id=$2`, [estimation, c.passager])
      ).rows[0];
      if (a) return pourPassager(a);
      throw new Erreur(410, 'prix_expire', 'Ce prix a expiré. Relancez l’estimation.');
    }
    const n = await lire(id);
    tracer(8, c.passager, 'course créée');
    await enfiler(n).catch(e => console.error('file', e.message)); // sinon la relance s'en charge
    return pourPassager(n);
  },
  'GET /passagers/:id/etat': async ({ params }) => {
    const l = (
      await bd.query(`${COMPLET} WHERE c.passager_id=$1 ORDER BY c.cree_le DESC LIMIT 30`, [uuid(params.id)])
    ).rows.map(pourPassager);
    const finis = ['terminee', 'annulee', 'sans_chauffeur'];
    return {
      course: l.find(c => !finis.includes(c.statut)) ?? null,
      historique: l.filter(c => c.statut === 'terminee'),
    };
  },
  'POST /courses/:id/a-bord': async ({ params, corps }) => {
    const c = await passer(uuid(params.id), corps.passager, 'passager', ['arrivee'], `statut='en_route'`);
    return { ...pourPassager(c), ...ids(c) };
  },
  'POST /courses/:id/annuler': async ({ params, corps }) => {
    const c = await passer(
      uuid(params.id),
      corps.passager,
      'passager',
      ['recherche', 'acceptee', 'arrivee'],
      `statut='annulee', annulee_par='passager'`,
    );
    return { ...pourPassager(c), ...ids(c) };
  },
  'POST /courses/:id/note': async ({ params, corps }) => {
    const n = Number(corps.note);
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new Erreur(400, 'note', 'Note entre 1 et 5.');
    const r = await bd.query(
      `UPDATE courses SET note=$3 WHERE id=$1 AND passager_id=$2 AND statut='terminee'`,
      [uuid(params.id), corps.passager, n],
    );
    if (!r.rowCount) throw new Erreur(404, 'introuvable', 'Course introuvable.');
    return { ok: true };
  },
};
