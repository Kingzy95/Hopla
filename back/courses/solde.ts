// Solde prépayé du chauffeur : toute écriture passe par ici.
import type { PoolClient } from 'pg';
import { PAIEMENTS, type Paiement, SOLDE } from '../commun/tarifs.ts';
import { transaction } from './base.ts';

/** Enregistre un mouvement et met le solde à jour. Faux si ce mouvement existait déjà. */
export async function mouvement(
  t: PoolClient,
  m: { cle: string; chauffeur: string; genre: string; montant: number; detail?: string },
): Promise<boolean> {
  if (!m.montant) return false;
  const r = await t.query(
    'INSERT INTO mouvements (cle,chauffeur_id,genre,montant,detail) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (cle) DO NOTHING',
    [m.cle, m.chauffeur, m.genre, m.montant, m.detail ?? ''],
  );
  if (!r.rowCount) return false;
  await t.query(
    'INSERT INTO soldes (chauffeur_id, solde) VALUES ($1,$2) ON CONFLICT (chauffeur_id) DO UPDATE SET solde=soldes.solde+excluded.solde',
    [m.chauffeur, m.montant],
  );
  return true;
}

const SOLDE_ROBOT = 100_000;
/** Solde offert à un chauffeur validé, une seule fois. Un robot reçoit de quoi rouler longtemps. */
export const ouvrirSolde = (chauffeur: string, robot: boolean) =>
  transaction(t =>
    mouvement(t, {
      cle: `offert:${chauffeur}`,
      chauffeur,
      genre: 'offert',
      montant: robot ? SOLDE_ROBOT : SOLDE.offert,
    }),
  );

/**
 * En espèces, le chauffeur a déjà l'argent : on retire la commission.
 * En Mobile Money, Hopla encaisse : on verse le prix moins la commission.
 */
export async function finDeCourse(t: PoolClient, c: any): Promise<void> {
  const especes = c.paiement === 'especes';
  await mouvement(t, {
    cle: `course:${c.id}`,
    chauffeur: c.chauffeur_id,
    genre: especes ? 'commission' : 'course',
    montant: especes ? -c.commission : c.prix - c.commission,
    detail: `${c.prix}|${PAIEMENTS[c.paiement as Paiement]}`,
  });
}
