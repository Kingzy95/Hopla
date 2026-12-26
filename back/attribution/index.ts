// Service d'attribution (étapes 10 à 13) : lit la file, trouve le chauffeur proche, le verrouille, le prévient.

import { arretPropre } from '../commun/cycle-de-vie.ts';
import { serveur } from '../commun/serveur.ts';
import { routesChauffeurs } from './chauffeurs.ts';
import { fermerFile } from './file.ts';

serveur(routesChauffeurs, 8080);
arretPropre(fermerFile);
