// Essais de l'app mobile dans un navigateur : elle tourne alors sur un autre port que la passerelle.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { DEJA_REPONDU } from '../commun/serveur.ts';
import { DEMO } from './contexte.ts';

const PERMISE = DEMO ? process.env.ORIGINE_ESSAI : undefined;
export const permise = (req: IncomingMessage): boolean => !!PERMISE && req.headers.origin === PERMISE;

export function entetes(req: IncomingMessage, rep: ServerResponse): void {
  if (!permise(req)) return;
  rep.setHeader('access-control-allow-origin', PERMISE!);
  rep.setHeader('access-control-allow-headers', 'authorization, content-type');
  rep.setHeader('vary', 'origin');
}
export function verification(req: IncomingMessage, rep: ServerResponse): typeof DEJA_REPONDU | undefined {
  if (req.method !== 'OPTIONS' || !permise(req)) return;
  rep.writeHead(204).end();
  return DEJA_REPONDU;
}
