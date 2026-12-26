// Service des messages : entre le passager et le chauffeur, pendant la course seulement.
import { ouvrirBase } from '../commun/base.ts';
import { arretPropre } from '../commun/cycle-de-vie.ts';
import { Erreur } from '../commun/erreur.ts';
import { fermerEvenements, publier } from '../commun/evenements.ts';
import { serveur } from '../commun/serveur.ts';
import { texte, uuid } from '../commun/validation.ts';

const bd = await ouvrirBase(new URL('./schema.sql', import.meta.url), 8);

const CHAMPS = 'id::int, de, texte, cree_le AS "creeLe"';
async function trouver(id: string, qui: string, actives: boolean) {
  const c = (
    await bd.query(
      `SELECT passager_id, chauffeur_id FROM courses WHERE id=$1 AND (passager_id=$2 OR chauffeur_id=$2) ${actives ? `AND statut IN ('acceptee','arrivee','en_route')` : ''}`,
      [id, qui],
    )
  ).rows[0];
  if (!c) throw new Erreur(404, 'introuvable', 'Conversation fermée.');
  return c;
}

serveur(
  {
    'GET /courses/:id/messages': async ({ params, query }) => {
      const id = uuid(params.id);
      await trouver(id, uuid(query.get('qui')), false);
      const r = await bd.query(
        `SELECT * FROM (SELECT ${CHAMPS} FROM messages WHERE course_id=$1 ORDER BY id DESC LIMIT 100) m ORDER BY id`,
        [id],
      );
      return { messages: r.rows };
    },
    'POST /courses/:id/messages': async ({ params, corps }) => {
      const id = uuid(params.id);
      const c = await trouver(id, uuid(corps.qui), true);
      const t = texte(corps.texte, 500);
      if (!t) throw new Erreur(422, 'texte', 'Écrivez un message.');
      const de = corps.qui === c.passager_id ? 'passager' : 'chauffeur';
      const message = (
        await bd.query(`INSERT INTO messages (course_id, de, texte) VALUES ($1,$2,$3) RETURNING ${CHAMPS}`, [
          id,
          de,
          t,
        ])
      ).rows[0];
      if (de === 'chauffeur')
        await publier(c.passager_id, { type: 'message', course: id, message }).catch(e =>
          console.error('kafka', e.message),
        );
      return { message, chauffeurId: c.chauffeur_id };
    },
  },
  8080,
);
arretPropre(async () => {
  await fermerEvenements();
  await bd.end();
});
