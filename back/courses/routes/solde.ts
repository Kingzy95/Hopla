// Recharge et retrait du solde. Mobile Money simulé : aucun opérateur n'est contacté.
import { Erreur } from '../../commun/erreur.ts';
import type { Routes } from '../../commun/serveur.ts';
import { PAIEMENTS, type Paiement, SOLDE } from '../../commun/tarifs.ts';
import { montant, uuid } from '../../commun/validation.ts';
import { bd, transaction } from '../base.ts';
import { droits } from '../comptes.ts';
import { mouvement } from '../solde.ts';

const operateur = (x: unknown): string => {
  if (x !== 'mtn' && x !== 'airtel') throw new Erreur(422, 'operateur', 'Choisissez MTN ou Airtel.');
  return PAIEMENTS[x satisfies Paiement];
};
async function lire(id: string) {
  const { solde } = await droits(id); // d'abord : peut verser le solde offert
  const m = await bd.query(
    'SELECT id::int, genre, montant, detail, cree_le AS "creeLe" FROM mouvements WHERE chauffeur_id=$1 ORDER BY id DESC LIMIT 30',
    [id],
  );
  return { solde, mouvements: m.rows, limites: SOLDE };
}

export const routesSolde: Routes = {
  'GET /chauffeurs/:id/droits': ({ params }) => droits(uuid(params.id)),
  'GET /chauffeurs/:id/solde': ({ params }) => lire(uuid(params.id)),
  'POST /chauffeurs/:id/recharge': async ({ params, corps }) => {
    const id = uuid(params.id);
    const m = montant(corps.montant, SOLDE.rechargeMin, SOLDE.rechargeMax);
    const detail = operateur(corps.operateur);
    await transaction(t =>
      mouvement(t, {
        cle: `recharge:${id}:${uuid(corps.cle)}`,
        chauffeur: id,
        genre: 'recharge',
        montant: m,
        detail,
      }),
    );
    return lire(id);
  },
  'POST /chauffeurs/:id/retrait': async ({ params, corps }) => {
    const id = uuid(params.id);
    const m = montant(corps.montant, SOLDE.retraitMin, 1_000_000);
    const detail = operateur(corps.operateur);
    await transaction(async t => {
      // Le compte reste verrouillé jusqu'à la fin : deux retraits simultanés ne passent pas tous les deux.
      const u = (await t.query('SELECT solde FROM soldes WHERE chauffeur_id=$1 FOR UPDATE', [id])).rows[0];
      const cle = `retrait:${id}:${uuid(corps.cle)}`;
      if ((await t.query('SELECT 1 FROM mouvements WHERE cle=$1', [cle])).rowCount) return;
      const enCours = await t.query(
        `SELECT 1 FROM courses WHERE chauffeur_id=$1 AND statut IN ('acceptee','arrivee','en_route')`,
        [id],
      );
      if (enCours.rowCount) throw new Erreur(409, 'en_course', 'Terminez votre course avant de retirer.');
      if (!u || u.solde < m) throw new Erreur(422, 'solde', 'Votre solde ne suffit pas.');
      await mouvement(t, { cle, chauffeur: id, genre: 'retrait', montant: -m, detail });
    });
    return lire(id);
  },
};
