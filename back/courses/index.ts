// Service de courses (étapes 4 à 9, 16 à 18) : prix, création, états, événements.

import { arretPropre } from '../commun/cycle-de-vie.ts';
import { fermerEvenements } from '../commun/evenements.ts';
import { serveur } from '../commun/serveur.ts';
import { bd } from './base.ts';
import { fermerFile } from './file.ts';
import { relance } from './relance.ts';
import { routesChauffeur } from './routes/chauffeur.ts';
import { routesEstimations } from './routes/estimations.ts';
import { routesPassager } from './routes/passager.ts';
import { routesSolde } from './routes/solde.ts';

serveur(
  {
    ...routesSolde,
    ...routesEstimations,
    ...routesPassager,
    ...routesChauffeur,
  },
  8080,
);

arretPropre(async () => {
  clearInterval(relance);
  await fermerEvenements();
  await fermerFile();
  await bd.end();
});
