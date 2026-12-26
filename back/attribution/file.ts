// Lecture de la file d'attribution (étape 10).
import amqp from 'amqplib';
import { patienter } from '../commun/cycle-de-vie.ts';
import { env } from '../commun/environnement.ts';
import { tracer } from '../commun/trace.ts';
import { attribuer } from './recherche.ts';

let ferme = false;
const lien = await patienter('File', () => amqp.connect(env('FILE')));
lien.on('error', () => {});
lien.on('close', () => {
  if (!ferme) process.exit(1);
}); // relancé par Docker
const canal = await lien.createChannel();
await canal.assertQueue('attribution', { durable: true });
await canal.prefetch(10);
await canal.consume('attribution', async m => {
  if (!m) return;
  const d = JSON.parse(m.content.toString());
  tracer(10, d.passager, `essai ${d.essai}`);
  try {
    await attribuer(d);
    canal.ack(m);
  } catch (e) {
    console.error(e);
    canal.ack(m); /* le service de courses relance tout seul */
  }
});

export async function fermerFile(): Promise<void> {
  ferme = true;
  await lien.close();
}
