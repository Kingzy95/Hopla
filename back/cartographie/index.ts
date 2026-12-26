// Service de cartographie (étape 5) : itinéraires et lieux.

import { serveur } from '../commun/serveur.ts';
import { routesItineraire } from './itineraire.ts';
import { routesLieux } from './lieux.ts';

serveur({ ...routesLieux, ...routesItineraire }, 8080);
