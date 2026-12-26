// Petit serveur HTTP JSON, commun à tous les services.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { Erreur } from './erreur.ts';

export type Requete = {
  params: Record<string, string>;
  query: URLSearchParams;
  corps: any;
  brut: IncomingMessage;
  rep: ServerResponse;
};
export type Traitement = (r: Requete) => Promise<unknown> | unknown;
export type Routes = Record<string, Traitement>;
/** Renvoyé par un traitement qui a déjà écrit sa réponse. */
export const DEJA_REPONDU = Symbol('deja-repondu');

async function lireCorps(req: IncomingMessage): Promise<unknown> {
  if (req.method === 'GET' || req.method === 'HEAD') return {};
  const morceaux: Buffer[] = [];
  let taille = 0;
  for await (const m of req) {
    taille += (m as Buffer).length;
    if (taille > 32_768) throw new Erreur(413, 'trop_gros', 'Requête trop volumineuse.');
    morceaux.push(m as Buffer);
  }
  if (!taille) return {};
  try {
    const c = JSON.parse(Buffer.concat(morceaux).toString());
    if (c && typeof c === 'object' && !Array.isArray(c)) return c;
  } catch {
    /* traité ci-dessous */
  }
  throw new Erreur(400, 'json', 'Requête illisible.');
}

export function serveur(routes: Routes, port: number, defaut?: Traitement): Server {
  const table = Object.entries(routes).map(([cle, f]) => {
    const [methode, chemin] = cle.split(' ') as [string, string];
    return { methode, motif: chemin.split('/'), f };
  });
  const s = createServer(async (brut, rep) => {
    const envoyer = (statut: number, corps: unknown) => {
      if (rep.headersSent) return rep.end();
      rep.writeHead(statut, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      });
      rep.end(JSON.stringify(corps ?? {}));
    };
    try {
      const url = new URL(brut.url ?? '/', 'http://x');
      const bouts = url.pathname.split('/');
      if (url.pathname === '/sante') return envoyer(200, { ok: true });
      for (const r of table) {
        if (r.methode !== brut.method || r.motif.length !== bouts.length) continue;
        const params: Record<string, string> = {};
        if (
          !r.motif.every((m, i) =>
            m.startsWith(':')
              ? ((params[m.slice(1)] = decodeURIComponent(bouts[i]!)), bouts[i] !== '')
              : m === bouts[i],
          )
        )
          continue;
        const res = await r.f({ params, query: url.searchParams, corps: await lireCorps(brut), brut, rep });
        return res === DEJA_REPONDU ? undefined : envoyer(200, res);
      }
      if (
        defaut &&
        (await defaut({ params: {}, query: url.searchParams, corps: {}, brut, rep })) === DEJA_REPONDU
      )
        return;
      throw new Erreur(404, 'introuvable', 'Adresse inconnue.');
    } catch (e) {
      if (e instanceof Erreur) return envoyer(e.statut, { erreur: e.code, message: e.message });
      if (e instanceof URIError) return envoyer(400, { erreur: 'adresse', message: 'Adresse invalide.' });
      console.error(e);
      envoyer(500, { erreur: 'interne', message: 'Problème de notre côté. Réessayez.' });
    }
  });
  s.listen(port, () => console.log(`à l'écoute sur ${port}`));
  return s;
}
