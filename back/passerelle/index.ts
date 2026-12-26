// Passerelle (étapes 1 et 15) : seule porte d'entrée. Identité, droits, débit, aiguillage.

import { serveur } from '../commun/serveur.ts';
import { fichier } from './fichiers.ts';
import { entetes, verification } from './origines.ts';
import { routesObservation } from './observation.ts';
import { relayerFlux } from './relais-websocket.ts';
import { routesChauffeur } from './routes/chauffeur.ts';
import { routesConnexion } from './routes/connexion.ts';
import { routesLieux } from './routes/lieux.ts';
import { routesMessages } from './routes/messages.ts';
import { routesPassager } from './routes/passager.ts';

const s = serveur(
  {
    ...routesConnexion,
    ...routesLieux,
    ...routesPassager,
    ...routesChauffeur,
    ...routesMessages,
    ...routesObservation,
  },
  8080,
  ({ brut, rep }) => verification(brut, rep) ?? fichier(brut, rep),
);
s.prependListener('request', entetes);
relayerFlux(s);
