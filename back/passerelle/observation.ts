// Traces des étapes pour la page du schéma, en mode démonstration seulement.
import type { ServerResponse } from 'node:http';
import { DEJA_REPONDU, type Requete, type Routes, serveur } from '../commun/serveur.ts';
import { DEMO } from './contexte.ts';
import { partage } from './partage.ts';

const spectateurs = new Set<ServerResponse>();
const recents: string[] = [];
if (DEMO) {
  // Une trace arrive à une seule passerelle : elle la passe à toutes, la page peut être ouverte sur n'importe laquelle.
  const ecoute = partage.duplicate();
  ecoute.on('error', e => console.error('redis', e.message));
  ecoute.on('message', (_, t) => {
    recents.push(t);
    if (recents.length > 600) recents.shift();
    for (const s of spectateurs) s.write(`data: ${t}\n\n`);
  });
  void ecoute.subscribe('traces').catch(() => {});
  serveur(
    {
      'POST /trace': ({ corps }) => {
        void partage.publish('traces', JSON.stringify(corps)).catch(() => {});
        return {};
      },
    },
    9000,
  ); // port interne, non publié
}

export const routesObservation: Routes = DEMO
  ? {
      'GET /api/observation': ({ rep, brut }: Requete) => {
        rep.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
        rep.write(': ok\n\n');
        for (const t of recents) rep.write(`data: ${t}\n\n`);
        spectateurs.add(rep);
        brut.on('close', () => spectateurs.delete(rep));
        return DEJA_REPONDU;
      },
    }
  : {};
