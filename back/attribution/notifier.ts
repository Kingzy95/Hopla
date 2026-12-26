// Demande au service de notification de joindre un chauffeur (étape 13).
import { resolve4 } from 'node:dns/promises';
import { appel } from '../commun/appel.ts';

export async function notifier(chauffeur: string, message: object): Promise<boolean> {
  // Plusieurs instances : le téléphone est connecté à l'une d'elles seulement.
  const ips = await resolve4('notifications').catch(() => []);
  const r = await Promise.all(
    ips.map(ip =>
      appel(`http://${ip}:8080/notifier`, { chauffeur, message }, 1500).catch(() => ({ livre: false })),
    ),
  );
  return r.some(x => x.livre);
}
