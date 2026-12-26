// Service des comptes : inscription, connexion et dossiers des chauffeurs.

import { arretPropre } from '../commun/cycle-de-vie.ts';
import { serveur } from '../commun/serveur.ts';
import { bd } from './base.ts';
import { routesDossier } from './routes/dossier.ts';
import { routesUtilisateurs } from './routes/utilisateurs.ts';

serveur({ ...routesUtilisateurs, ...routesDossier }, 8080);
arretPropre(() => bd.end());
