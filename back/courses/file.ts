// Dépôt des courses dans la file d'attribution (étape 9).
import amqp from 'amqplib';
import { patienter } from '../commun/cycle-de-vie.ts';
import { env } from '../commun/environnement.ts';
import { tracer } from '../commun/trace.ts';

let ferme = false;
const lien = await patienter('File', () => amqp.connect(env('FILE')));
lien.on('error', () => {});
lien.on('close', () => {
  if (!ferme) process.exit(1);
});
const canal = await lien.createConfirmChannel();
await canal.assertQueue('attribution', { durable: true });

export async function enfiler(c: any, libere?: string): Promise<void> {
  // étape 9
  tracer(9, c.passager_id, `essai ${c.essai}`);
  canal.sendToQueue(
    'attribution',
    Buffer.from(
      JSON.stringify({
        course: c.id,
        passager: c.passager_id,
        nom: c.passager_nom,
        note: c.passager_note,
        ville: c.ville,
        vehicule: c.vehicule,
        depart: c.depart,
        arrivee: c.arrivee,
        metres: c.metres,
        secondes: c.secondes,
        prix: c.prix,
        commission: c.commission,
        paiement: c.paiement,
        repere: c.repere,
        essai: c.essai,
        libere,
      }),
    ),
    { persistent: true },
  );
  await canal.waitForConfirms();
}

export async function fermerFile(): Promise<void> {
  ferme = true;
  await lien.close();
}
