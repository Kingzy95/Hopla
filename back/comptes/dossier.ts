// Dossier d'un chauffeur : documents envoyés, vérifiés, et validation du compte.
import { PIECES, type Piece } from '../commun/pieces.ts';
import { bd } from './base.ts';

export async function lireDossier(id: string) {
  const u = (await bd.query('SELECT statut FROM utilisateurs WHERE id=$1', [id])).rows[0];
  const p = await bd.query('SELECT genre, statut, motif FROM pieces WHERE chauffeur_id=$1', [id]);
  const pieces = (Object.keys(PIECES) as Piece[]).flatMap(
    g => p.rows.filter(x => x.genre === g).map(x => ({ ...x, nom: PIECES[g] })) as any[],
  );
  return { statut: u?.statut as string, pieces };
}

/** Valide le compte quand le dernier document est accepté. */
export async function validerSiComplet(id: string): Promise<boolean> {
  const r = await bd.query(
    `UPDATE utilisateurs SET statut='valide', valide_le=coalesce(valide_le, now()) WHERE id=$1 AND role='chauffeur' AND statut='attente'
     AND NOT EXISTS (SELECT 1 FROM pieces WHERE chauffeur_id=$1 AND statut<>'validee')`,
    [id],
  );
  return !!r.rowCount;
}
