// Création et lecture des comptes.

import { COMPTE_BLOQUE, Erreur } from '../../commun/erreur.ts';
import { piecesPour } from '../../commun/pieces.ts';
import type { Routes } from '../../commun/serveur.ts';
import { uuid } from '../../commun/validation.ts';
import { bd, transaction } from '../base.ts';

const trouver = async (telephone: string, role: string) => {
  const u = (await bd.query(`SELECT * FROM utilisateurs WHERE telephone=$1 AND role=$2`, [telephone, role]))
    .rows[0];
  if (u?.statut === 'bloque') throw new Erreur(403, 'bloque', COMPTE_BLOQUE);
  return u ?? null;
};

export const routesUtilisateurs: Routes = {
  'POST /utilisateurs/connexion': async ({ corps: c }) => ({
    utilisateur: await trouver(c.telephone, c.role),
  }),
  'POST /utilisateurs': async ({ corps: c }) => {
    const chauffeur = c.role === 'chauffeur';
    if (chauffeur && !c.robot) {
      const p = await bd.query(
        `SELECT 1 FROM utilisateurs WHERE role='chauffeur' AND NOT robot AND plaque=$1 AND telephone<>$2`,
        [c.plaque, c.telephone],
      );
      if (p.rowCount) throw new Erreur(409, 'plaque', 'Cette plaque est déjà enregistrée.');
    }
    await transaction(async t => {
      const r = await t.query(
        `INSERT INTO utilisateurs (telephone,role,prenom,nom,naissance,ville,vehicule,modele,plaque,gilet,robot,statut)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (telephone,role) DO NOTHING RETURNING id`,
        [
          c.telephone,
          c.role,
          c.prenom,
          c.nom,
          c.naissance,
          c.ville,
          c.vehicule,
          c.modele,
          c.plaque,
          c.gilet,
          !!c.robot,
          chauffeur && !c.robot ? 'attente' : 'valide',
        ],
      );
      if (r.rowCount && chauffeur && !c.robot)
        for (const g of piecesPour(c.vehicule))
          await t.query('INSERT INTO pieces (chauffeur_id, genre) VALUES ($1,$2)', [r.rows[0].id, g]);
    });
    return { utilisateur: await trouver(c.telephone, c.role) };
  },
  'POST /utilisateurs/:id/ville': async ({ params, corps }) => {
    await bd.query('UPDATE utilisateurs SET ville=$2 WHERE id=$1', [uuid(params.id), corps.ville]);
    return { ok: true };
  },
};
