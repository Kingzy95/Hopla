// Étape 2 : la connexion du passager traverse la passerelle jusqu'au service WebSocket.
import type { Server } from 'node:http';
import { connect } from 'node:net';
import { env } from '../commun/environnement.ts';
import { permise } from './origines.ts';

const [hote, port] = env('WS_PASSAGER').split(':') as [string, string];
export function relayerFlux(s: Server): void {
  s.on('upgrade', (req, client, tete) => {
    client.on('error', () => client.destroy());
    if (req.url !== '/api/flux') return client.destroy();
    const origine = req.headers.origin;
    if (origine && new URL(origine).host !== req.headers.host && !permise(req)) return client.destroy();
    const amont = connect(Number(port), hote, () => {
      amont.write(
        `GET / HTTP/1.1\r\n${Object.entries(req.headers)
          .map(([k, v]) => `${k}: ${v}`)
          .join('\r\n')}\r\n\r\n`,
      );
      amont.write(tete);
      amont.pipe(client);
      client.pipe(amont);
    });
    amont.on('error', () => client.destroy());
    amont.on('close', () => client.destroy());
    client.on('close', () => amont.destroy());
  });
}
