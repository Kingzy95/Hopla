// Messages entre le passager et le chauffeur d'une même course.
import { appel } from '../../commun/appel.ts';
import type { Routes } from '../../commun/serveur.ts';
import { MESSAGES, occuper } from '../contexte.ts';
import { limiter, session } from '../securite.ts';

export const routesMessages: Routes = {
  'GET /api/courses/:id/messages': r =>
    appel(`${MESSAGES}/courses/${encodeURIComponent(r.params.id!)}/messages?qui=${session(r).id}`),
  'POST /api/courses/:id/messages': async r => {
    const s = session(r);
    limiter(`messages:${s.id}`, 10, 0.5);
    const { message, chauffeurId } = await appel(
      `${MESSAGES}/courses/${encodeURIComponent(r.params.id!)}/messages`,
      { qui: s.id, texte: r.corps.texte },
    );
    if (s.role === 'passager')
      await occuper(chauffeurId, {
        occupe: true,
        message: { type: 'message', course: r.params.id, message },
      });
    return { message };
  },
};
