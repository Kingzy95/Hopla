// Lecture d'une course, et ce que chacun a le droit d'en voir.

import { bd } from './base.ts';

export type Statut =
  'recherche' | 'acceptee' | 'arrivee' | 'en_route' | 'terminee' | 'annulee' | 'sans_chauffeur';

export const COMPLET = `SELECT c.*, e.depart, e.arrivee, e.metres, e.secondes, e.trace, e.ville, coalesce(p.prenom, split_part(p.nom,' ',1)) AS passager_nom, p.telephone AS passager_tel,
 coalesce(h.prenom, split_part(h.nom,' ',1)) AS ch_nom, h.telephone AS ch_tel, h.modele AS ch_modele, h.plaque AS ch_plaque, h.robot AS ch_robot,
 (SELECT round(avg(note),1)::float FROM courses n WHERE n.chauffeur_id=c.chauffeur_id) AS ch_note,
 (SELECT round(avg(note_passager),1)::float FROM courses n WHERE n.passager_id=c.passager_id) AS passager_note
 FROM courses c JOIN estimations e ON e.id=c.estimation_id JOIN utilisateurs p ON p.id=c.passager_id LEFT JOIN utilisateurs h ON h.id=c.chauffeur_id`;
export const lire = async (id: string) => (await bd.query(`${COMPLET} WHERE c.id=$1`, [id])).rows[0];
const base = (c: any) => ({
  id: c.id,
  statut: c.statut as Statut,
  version: c.version,
  vehicule: c.vehicule,
  prix: c.prix,
  paiement: c.paiement,
  repere: c.repere,
  depart: c.depart,
  arrivee: c.arrivee,
  metres: c.metres,
  secondes: c.secondes,
  trace: c.trace,
  ville: c.ville,
  creeLe: c.cree_le,
  termineeLe: c.terminee_le,
  note: c.note,
  recu: c.recu,
  annuleePar: c.annulee_par,
});
export const pourPassager = (c: any) => ({
  ...base(c),
  code: c.code,
  chauffeur: c.chauffeur_id
    ? {
        nom: c.ch_nom,
        telephone: c.ch_tel,
        modele: c.ch_modele,
        plaque: c.ch_plaque,
        note: c.ch_note,
        robot: c.ch_robot,
      }
    : null,
});
export const pourChauffeur = (c: any) => ({
  ...base(c),
  commission: c.commission,
  gain: c.prix - c.commission,
  passager: { nom: c.passager_nom, telephone: c.passager_tel, note: c.passager_note },
}); // jamais le code
export const ids = (c: any) => ({ passagerId: c.passager_id, chauffeurId: c.chauffeur_id });
