// Service de notification (étapes 13 et 14) : pousse les offres vers les téléphones des chauffeurs.
import { WebSocketServer, type WebSocket } from 'ws';
import { Erreur } from '../commun/erreur.ts';
import { verifier, type Session } from '../commun/jetons.ts';
import { serveur } from '../commun/serveur.ts';
import { tracer } from '../commun/trace.ts';

const telephones = new Map<string, WebSocket>();
serveur(
  {
    'POST /notifier': ({ corps }) => {
      // réseau interne uniquement
      if (typeof corps.chauffeur !== 'string' || !corps.message)
        throw new Erreur(400, 'champs', 'Notification incomplète.');
      const ws = telephones.get(corps.chauffeur);
      if (!ws || ws.readyState !== ws.OPEN) return { livre: false };
      ws.send(JSON.stringify(corps.message));
      if (corps.message.type === 'offre') tracer(14, corps.message.passager, 'offre reçue par le téléphone');
      return { livre: true };
    },
  },
  8080,
);
const wss = new WebSocketServer({ port: 8090, maxPayload: 4096 });
wss.on('connection', ws => {
  let id = '';
  let vivant = true;
  const tropTard = setTimeout(() => ws.close(4401), 5000);
  const battement = setInterval(() => {
    if (!vivant) return ws.terminate();
    vivant = false;
    ws.ping();
  }, 10_000);
  ws.on('pong', () => {
    vivant = true;
  });
  ws.on('error', () => ws.terminate());
  ws.on('message', m => {
    if (id) return;
    let j: any;
    try {
      j = JSON.parse(m.toString());
    } catch {
      return ws.close(4400);
    }
    const u = verifier<Session>('session', j?.jeton);
    if (u?.role !== 'chauffeur') return ws.close(4401);
    clearTimeout(tropTard);
    id = u.id;
    telephones.get(id)?.close(4409);
    telephones.set(id, ws);
    ws.send('{"type":"pret"}');
  });
  ws.on('close', () => {
    clearTimeout(tropTard);
    clearInterval(battement);
    if (telephones.get(id) === ws) telephones.delete(id);
  });
});
