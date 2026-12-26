// Envoi d'événements au passager, par Kafka.
import kafkajs from 'kafkajs';
import { patienter } from './cycle-de-vie.ts';
import { env } from './environnement.ts';

const kafka = new kafkajs.Kafka({
  clientId: env('SERVICE'),
  brokers: [env('KAFKA')],
  logLevel: kafkajs.logLevel.ERROR,
});
const plume = kafka.producer({ allowAutoTopicCreation: false });
await patienter('Kafka', async () => {
  const a = kafka.admin();
  await a.connect();
  try {
    await a.createTopics({
      topics: [{ topic: 'evenements-courses', numPartitions: 6, replicationFactor: 1 }],
    });
  } finally {
    await a.disconnect();
  }
  await plume.connect();
});
export const publier = (passager: string, evenement: object) =>
  plume.send({
    topic: 'evenements-courses',
    messages: [{ key: passager, value: JSON.stringify(evenement) }],
  });
export const fermerEvenements = () => plume.disconnect();
