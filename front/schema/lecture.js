// Lecture au ralenti des étapes réellement mesurées dans les services.
import { $ } from '../commun/js/dom.js';
import { CIBLE, LIENS } from './plan.js';

const pause = ms => new Promise(r => setTimeout(r, ms));
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
let suivi = null;
let t0 = 0;
let attente = [];
let joue = false;
let vues = new Set();
export const dire = t => {
  $('#etat').textContent = t;
};
export function effacer() {
  document.querySelectorAll('.vu,.vif').forEach(e => e.classList.remove('vu', 'vif'));
  document.querySelectorAll('li time').forEach(e => {
    e.textContent = '';
  });
  vues = new Set();
  t0 = 0;
  attente = [];
}
async function jouer() {
  if (joue) return;
  joue = true;
  while (attente.length) {
    attente.sort((a, b) => a.t - b.t);
    const x = attente.shift();
    const i = LIENS.findIndex(l => l[0].includes(x.etape));
    const z = [$(`#l${i}`), $(`#n${x.etape}`), $(`#e${x.etape}`), $(`#b-${CIBLE[x.etape]}`)];
    t0 ||= x.t;
    z.forEach(e => e.classList.add('vif'));
    if (!vues.has(x.etape))
      $(`#e${x.etape} time`).textContent = `${Math.round(x.t - t0).toLocaleString('fr-FR')} ms`;
    vues.add(x.etape);
    await pause(calme ? 120 : 480);
    z.forEach(e => e.classList.remove('vif'));
    z.slice(0, 3).forEach(e => e.classList.add('vu'));
  }
  joue = false;
}
/** Écoute les traces envoyées par les vrais services. */
export function ecouter() {
  new EventSource('/api/observation').onmessage = m => {
    const x = JSON.parse(m.data);
    if (x.passager !== suivi || (x.etape < 4 && vues.has(x.etape) && x.detail !== 'connexion')) return;
    attente.push(x);
    setTimeout(jouer, 120);
  };
}
/** Choisit le passager dont on affiche les étapes. */
export const suivre = id => {
  suivi = id;
};
