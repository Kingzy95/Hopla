// Pages du front et fonds de carte.
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { DEJA_REPONDU } from '../commun/serveur.ts';
import { VILLES } from '../commun/villes.ts';
import { DEMO } from './contexte.ts';

const FRONT = '/app/front';
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};
const PAGES: Record<string, string> = {
  '/': '/passager/index.html',
  '/chauffeur': '/chauffeur/index.html',
  '/schema': '/schema/index.html',
  '/carte': '/carte/index.html', // fond de carte affiché dans l'app mobile
};
const reserve = new Map<string, { z: Buffer; tag: string }>();
export function fichier(req: IncomingMessage, rep: ServerResponse): typeof DEJA_REPONDU | undefined {
  if (req.method !== 'GET' && req.method !== 'HEAD') return;
  const p = normalize(decodeURIComponent(new URL(req.url!, 'http://x').pathname));
  if (p.includes('..') || p.includes('\0')) return;
  const ville = /^\/villes\/([a-z-]+)\.json$/.exec(p);
  const f = ville ? (ville[1]! in VILLES ? `/donnees${p}` : '') : `${FRONT}${PAGES[p] ?? p}`;
  if (!f || !existsSync(f) || !statSync(f).isFile()) return;
  const type = TYPES[extname(f)] ?? 'application/octet-stream';
  const tetes = {
    'content-type': type,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
    'content-security-policy': `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' ws: wss:; frame-ancestors 'self'${DEMO && p === '/carte' ? ` ${process.env.ORIGINE_ESSAI ?? ''}` : ''}`,
  };
  if (type === 'font/woff2') {
    rep.writeHead(200, { ...tetes, 'cache-control': 'max-age=604800' });
    createReadStream(f).pipe(rep);
    return DEJA_REPONDU;
  }
  const cle = `${f}:${statSync(f).mtimeMs}`;
  let x = reserve.get(cle);
  if (!x) {
    const b = readFileSync(f);
    x = { z: gzipSync(b), tag: `"${createHash('sha1').update(b).digest('base64url')}"` };
    for (const k of reserve.keys()) if (k.startsWith(`${f}:`)) reserve.delete(k);
    reserve.set(cle, x);
  }
  if (req.headers['if-none-match'] === x.tag) {
    rep.writeHead(304);
    rep.end();
  } else {
    rep.writeHead(200, { ...tetes, etag: x.tag, 'cache-control': 'no-cache', 'content-encoding': 'gzip' });
    rep.end(x.z);
  }
  return DEJA_REPONDU;
}
