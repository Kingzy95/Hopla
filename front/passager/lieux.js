// Recherche de lieux, choix du départ et de l'arrivée, demande de prix.
import { $ } from '../commun/js/dom.js';
import { probleme, voir } from './affichage.js';
import { ligne } from './ecrans.js';
import { etat } from './etat.js';
import { appel } from './session.js';

/** Derniers résultats affichés, dans l'ordre des lignes. */
export let trouves = [];
let tour = 0;
export async function lieux(q) {
  const n = ++tour;
  try {
    const r = await appel(`/api/lieux?q=${encodeURIComponent(q)}`);
    if (n !== tour || !$('#res')) return;
    trouves = etat.ecran === 'accueil' ? r.lieux.slice(0, 3) : r.lieux;
    $('#res').innerHTML =
      trouves.map(ligne).join('') || '<p class="dim">Aucun lieu trouvé. Touchez l’endroit sur la carte.</p>';
  } catch (e) {
    probleme(e);
  }
}

export async function poser(l) {
  etat.err = '';
  etat[etat.champ] = { nom: l.nom, lng: l.lng, lat: l.lat };
  if (!etat.depart) {
    etat.champ = 'depart';
    return voir('recherche');
  }
  if (!etat.arrivee) {
    etat.champ = 'arrivee';
    return voir(etat.ecran === 'accueil' ? 'accueil' : 'recherche');
  }
  await estimer();
}
export async function estimer() {
  try {
    etat.est = await appel(
      '/api/estimations',
      { depart: etat.depart, arrivee: etat.arrivee },
      { insister: true },
    );
    voir('choix');
  } catch (e) {
    etat.est = null;
    if (etat.ecran !== 'recherche') voir('recherche');
    probleme(e);
  }
}
export async function toucher([lng, lat]) {
  if (etat.course || !['accueil', 'recherche', 'choix'].includes(etat.ecran)) return;
  if (etat.ecran !== 'recherche') etat.champ = 'arrivee';
  try {
    await poser(await appel(`/api/lieux/proche?p=${lng},${lat}`));
  } catch (e) {
    probleme(e);
  }
}
