// Affichage : change d'écran, place les repères et cadre la carte.
import { $ } from '../commun/js/dom.js';
import { dist } from '../commun/js/format.js';
import { decoder, metres } from '../commun/js/geo.js';
import { ECRANS } from './ecrans.js';
import { etat } from './etat.js';
import { lieux } from './lieux.js';

const panel = $('#panel');

export function voir(ecran, garder) {
  const avant = etat.ecran;
  const y = panel.scrollTop;
  etat.ecran = ecran;
  if (!garder) {
    etat.sur = false;
    if (avant !== ecran) etat.err = '';
  }
  panel.innerHTML = ECRANS[ecran === 'recherche' && etat.course ? 'recherche_chauffeur' : ecran](etat.course);
  panel.scrollTop = garder ? y : 0;
  if (ecran === 'recherche' && !etat.course) {
    const q = $(etat.champ === 'depart' ? '#qd' : '#qa');
    if (!garder) {
      q.focus();
      q.select();
    }
    lieux('');
  } else if (!garder) panel.querySelector('h1')?.focus({ preventScroll: true });
  if (ecran === 'accueil') lieux('');
  if (!garder) {
    dessiner();
    viser();
  }
  distance();
}
export const voirCourse = () => {
  const c = etat.course;
  voir(c.statut === 'annulee' ? 'accueil' : c.statut);
};

export function probleme(e) {
  etat.err = e.message;
  const z = $('#err');
  if (z) z.textContent = e.message;
}

function dessiner() {
  if (!etat.carte) return;
  const c = etat.course;
  const actif = c && c.statut !== 'annulee';
  const d = actif ? c.depart : etat.depart;
  const a = actif ? c.arrivee : etat.arrivee;
  etat.carte.epingle('d', ['en_route', 'terminee'].includes(c?.statut) ? null : d, 'depart');
  etat.carte.epingle('a', a, 'arrivee');
  etat.carte.trace(actif ? decoder(c.trace) : etat.ecran === 'choix' ? decoder(etat.est.trace) : null);
  if (!actif || ['recherche', 'sans_chauffeur'].includes(c.statut)) {
    etat.pos = null;
    etat.carte.voiture(null);
  }
}
export function viser(force = true) {
  if (!etat.carte) return;
  const c = etat.course;
  const p = etat.pos;
  let pts = [];
  let zoom = 15.5;
  if (c && c.statut !== 'annulee') {
    if (c.statut === 'acceptee' && p) pts = [p, [c.depart.lng, c.depart.lat]];
    else if (c.statut === 'en_route' && p) {
      pts = [p];
      zoom = 15.8;
    } else pts = decoder(c.trace);
  } else if (etat.ecran === 'choix') pts = decoder(etat.est.trace);
  else if (etat.depart) {
    pts = [[etat.depart.lng, etat.depart.lat]];
    zoom = 14.5;
  }
  etat.carte.cadrer(pts, { zoom, force });
}
export function distance() {
  const c = etat.course;
  const z = $('#loin');
  if (!z || !etat.pos) return;
  const but = c.statut === 'acceptee' ? c.depart : c.arrivee;
  z.textContent = `${z.dataset.titre}, ${c.statut === 'acceptee' ? 'à ' : 'encore '}${dist(metres(etat.pos, [but.lng, but.lat]))}`;
}
