// Service WebSocket passager (étapes 2 et 3) : pousse les événements de course lus dans Kafka.
import { hostname } from 'node:os';
import kafkajs from 'kafkajs';
import { WebSocketServer, type WebSocket } from 'ws';
import { arretPropre, patienter } from '../commun/cycle-de-vie.ts';
import { env } from '../commun/environnement.ts';
import { verifier, type Session } from '../commun/jetons.ts';
import { serveur } from '../commun/serveur.ts';
import { tracer } from '../commun/trace.ts';

const connectes = new Map<string, Set<WebSocket>>();
const kafka = new kafkajs.Kafka({
  clientId: 'ws-passager',
  brokers: [env('KAFKA')],
  logLevel: kafkajs.logLevel.ERROR,
});
// Un groupe par instance : chacune reçoit tout et ne garde que ses passagers connectés.
const lecteur = kafka.consumer({ groupId: `ws-${hostname()}`, sessionTimeout: 10_000, maxWaitTimeInMs: 200 });
await patienter('Kafka', async () => {
  await lecteur.connect();
  await lecteur.subscribe({ topic: 'evenements-courses' });
});
await lecteur.run({
  eachMessage: async ({ message }) => {
    const passager = message.key?.toString() ?? '';
    const cibles = connectes.get(passager);
    if (!cibles || !message.value) return;
    const texte = message.value.toString();
    for (const ws of cibles) if (ws.readyState === ws.OPEN) ws.send(texte);
    if (!texte.startsWith('{"type":"position"')) tracer(3, passager, 'événement poussé');
  },
});
const s = serveur({}, 8080);
const wss = new WebSocketServer({ server: s, maxPayload: 4096 });
wss.on('connection', ws => {
  let id = '';
  let vivant = true;
  const tropTard = setTimeout(() => ws.close(4401), 5000);
  const battement = setInterval(() => {
    if (!vivant) return ws.terminate();
    vivant = false;
    ws.ping();
  }, 20_000);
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
    if (u?.role !== 'passager') return ws.close(4401);
    clearTimeout(tropTard);
    id = u.id;
    let e = connectes.get(id);
    if (!e) connectes.set(id, (e = new Set()));
    e.add(ws);
    tracer(1, id, 'connexion', 'passerelle');
    tracer(2, id, 'connexion ouverte');
    tracer(3, id, 'abonné');
    ws.send('{"type":"pret"}');
  });
  ws.on('close', () => {
    clearTimeout(tropTard);
    clearInterval(battement);
    const e = connectes.get(id);
    e?.delete(ws);
    if (!e?.size) connectes.delete(id);
  });
});
arretPropre(() => lecteur.disconnect());
