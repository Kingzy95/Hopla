// Prix (étapes 4 à 6).

import { appel } from '../../commun/appel.ts';
import { env } from '../../commun/environnement.ts';
import { Erreur } from '../../commun/erreur.ts';
import type { Routes } from '../../commun/serveur.ts';
import { type IdVehicule, prix, VEHICULES } from '../../commun/tarifs.ts';
import { tracer } from '../../commun/trace.ts';
import { texte } from '../../commun/validation.ts';
import { dansVille, type IdVille, type Lieu, VILLES } from '../../commun/villes.ts';
import { bd } from '../base.ts';
import { refuserBloque } from '../comptes.ts';

const CARTE = env('CARTE_URL');

const lieu = (x: any, v: IdVille): Lieu => {
  if (!x || typeof x.lng !== 'number' || typeof x.lat !== 'number' || !dansVille(v, x))
    throw new Erreur(422, 'hors_zone', `Ce point est hors de ${VILLES[v].nom}.`);
  return { lng: x.lng, lat: x.lat, nom: texte(x.nom, 90) || 'Point sur la carte' };
};

export const routesEstimations: Routes = {
  'POST /estimations': async ({ corps: c }) => {
    await refuserBloque(c.passager);
    const v = c.ville as IdVille;
    const depart = lieu(c.depart, v);
    const arrivee = lieu(c.arrivee, v);
    tracer(4, c.passager, 'demande de prix');
    tracer(5, c.passager, 'calcul du trajet');
    const it = await appel(
      `${CARTE}/itineraire?de=${depart.lng},${depart.lat}&a=${arrivee.lng},${arrivee.lat}`,
    );
    if (it.metres < 150) throw new Erreur(422, 'trop_court', 'Départ et destination sont trop proches.');
    const tarifs = Object.fromEntries(
      (Object.keys(VEHICULES) as IdVehicule[]).map(k => [k, prix(k, it.metres, it.secondes)]),
    );
    const r = await bd.query(
      'INSERT INTO estimations (passager_id,ville,depart,arrivee,metres,secondes,trace,prix) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
      [c.passager, v, depart, arrivee, it.metres, it.secondes, it.trace, tarifs],
    );
    tracer(6, c.passager, 'estimation enregistrée');
    return {
      id: r.rows[0].id,
      depart,
      arrivee,
      metres: it.metres,
      secondes: it.secondes,
      trace: it.trace,
      prix: tarifs,
    };
  },
};
