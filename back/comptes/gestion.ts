// Outil de l'équipe : voir, valider et bloquer les comptes. Lancé par outils/comptes.sh, jamais exposé au réseau.
import { PIECES, type Piece } from '../commun/pieces.ts';
import { bd } from './base.ts';
import { lireDossier, validerSiComplet } from './dossier.ts';

const AIDE = `Commandes :
  npm run comptes                                        chauffeurs en attente
  npm run comptes -- valider 061234567                   accepte tous les documents reçus
  npm run comptes -- valider 061234567 permis            accepte un seul document
  npm run comptes -- refuser 061234567 assurance "La photo est floue"
  npm run comptes -- bloquer 061234567                   bloque le numéro, passager et chauffeur
  npm run comptes -- debloquer 061234567
Documents : ${Object.keys(PIECES).join(', ')}`;

const [commande = 'lister', tel = '', piece = '', motif = ''] = process.argv.slice(2);
const fini = (m: string, code = 0): never => {
  console.log(m);
  process.exit(code);
};
const numero = tel.replace(/[\s.-]/g, '').replace(/^(\+|00)242/, '');
async function chauffeur() {
  const u = (await bd.query(`SELECT * FROM utilisateurs WHERE telephone=$1 AND role='chauffeur'`, [numero]))
    .rows[0];
  return u ?? fini(`Aucun chauffeur avec le numéro ${numero || '(vide)'}.`, 1);
}
if (piece && !(piece in PIECES)) fini(AIDE, 1);

if (commande === 'lister') {
  const l = await bd.query(
    `SELECT id, telephone, prenom, nom, ville, modele, plaque, gilet FROM utilisateurs WHERE role='chauffeur' AND statut='attente' ORDER BY cree_le`,
  );
  if (!l.rowCount) console.log('Aucun chauffeur en attente.');
  for (const u of l.rows) {
    const { pieces } = await lireDossier(u.id);
    console.log(
      `\n${u.telephone}  ${u.prenom} ${u.nom}, ${u.ville}, ${u.modele}, ${u.plaque}${u.gilet ? `, gilet ${u.gilet}` : ''}`,
    );
    for (const p of pieces) console.log(`  ${p.genre.padEnd(12)} ${p.statut} ${p.motif}`);
  }
  fini(`\n${AIDE}`);
} else if (commande === 'valider') {
  const u = await chauffeur();
  const r = await bd.query(
    `UPDATE pieces SET statut='validee', motif='', maj_le=now() WHERE chauffeur_id=$1 AND statut='verification' AND ($2='' OR genre=$2)`,
    [u.id, piece],
  );
  const complet = await validerSiComplet(u.id);
  const reste = (await lireDossier(u.id)).pieces.filter(p => p.statut !== 'validee').map(p => p.nom);
  fini(
    `${r.rowCount} document(s) accepté(s). ${complet ? `${u.prenom} peut rouler.` : reste.length ? `Il manque : ${reste.join(', ')}.` : 'Compte déjà validé.'}`,
  );
} else if (commande === 'refuser' && piece && motif) {
  const u = await chauffeur();
  await bd.query(
    `UPDATE pieces SET statut='a_refaire', motif=$3, maj_le=now() WHERE chauffeur_id=$1 AND genre=$2`,
    [u.id, piece, motif.slice(0, 120)],
  );
  await bd.query(`UPDATE utilisateurs SET statut='attente' WHERE id=$1 AND statut='valide'`, [u.id]);
  fini(`${PIECES[piece as Piece]} à refaire. ${u.prenom ?? u.nom} ne peut pas rouler en attendant.`);
} else if (commande === 'bloquer' || commande === 'debloquer') {
  const r = await bd.query(
    commande === 'bloquer'
      ? `UPDATE utilisateurs SET statut='bloque' WHERE telephone=$1`
      : `UPDATE utilisateurs u SET statut=CASE WHEN EXISTS (SELECT 1 FROM pieces WHERE chauffeur_id=u.id AND statut<>'validee') THEN 'attente' ELSE 'valide' END WHERE telephone=$1 AND statut='bloque'`,
    [numero],
  );
  fini(r.rowCount ? `${numero} ${commande === 'bloquer' ? 'bloqué' : 'débloqué'}.` : 'Rien à changer.');
} else fini(AIDE, 1);
