// Droits d'un compte. Le statut vient du service des comptes : ici, on le lit seulement.
import { COMPTE_BLOQUE, Erreur } from '../commun/erreur.ts';
import { bd } from './base.ts';
import { ouvrirSolde } from './solde.ts';

const inconnu = () => new Erreur(401, 'session', 'Reconnectez-vous.');

/** Statut et solde d'un chauffeur. Verse le solde de départ s'il est dû. */
export async function droits(id: string): Promise<{ statut: string; solde: number }> {
  const lire = async () =>
    (
      await bd.query(
        `SELECT u.statut, u.robot, coalesce(s.solde, 0) AS solde,
         CASE WHEN u.robot THEN s.chauffeur_id IS NULL
         ELSE u.valide_le IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mouvements WHERE cle='offert:'||u.id) END AS du
         FROM utilisateurs u LEFT JOIN soldes s ON s.chauffeur_id=u.id WHERE u.id=$1 AND u.role='chauffeur'`,
        [id],
      )
    ).rows[0];
  let u = await lire();
  if (u?.du) {
    await ouvrirSolde(id, u.robot);
    u = await lire();
  }
  if (!u) throw inconnu();
  return { statut: u.statut, solde: u.solde };
}
export async function refuserBloque(id: string): Promise<void> {
  const u = (await bd.query('SELECT statut FROM utilisateurs WHERE id=$1', [id])).rows[0];
  if (!u) throw inconnu();
  if (u.statut === 'bloque') throw new Erreur(403, 'bloque', COMPTE_BLOQUE);
}
