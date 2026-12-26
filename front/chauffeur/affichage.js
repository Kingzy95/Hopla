// Affichage : change d'écran, place les repères, cadre la carte et donne la prochaine consigne.
import { $ } from '../commun/js/dom.js';
import { dist } from '../commun/js/format.js';
import { decoder, metres } from '../commun/js/geo.js';
import { avancer } from './course.js';
import { ecran, ECRANS } from './ecrans.js';
import { etat } from './etat.js';

const panel = $('#panel');

export const probleme = e => {
  etat.err = e.message;
  const z = $('#err');
  if (z) z.textContent = e.message;
};

export function voir(garder) {
  if (!garder) {
    etat.sur = false;
    etat.err = '';
  }
  panel.innerHTML = ECRANS[ecran()](etat.course);
  if (!garder) {
    panel.scrollTop = 0;
    panel.querySelector('h1')?.focus({ preventScroll: true });
    dessiner();
    viser();
  }
  guider();
  const f = $('#fc');
  if (f) {
    $('#pin').focus();
    $('#pin').oninput = e => {
      etat.code = e.target.value;
    };
    f.onsubmit = e => {
      e.preventDefault();
      avancer('depart', { code: etat.code.trim() });
    };
  }
}
export function dessiner() {
  if (!etat.carte) return;
  const x = etat.course ?? etat.offre;
  etat.carte.epingle('d', x && etat.course?.statut !== 'en_route' ? x.depart : null, 'depart');
  etat.carte.epingle('a', x && etat.course?.statut !== 'acceptee' ? x.arrivee : null, 'arrivee');
  etat.carte.trace(
    etat.route ? etat.route.pts : etat.course?.statut === 'arrivee' ? decoder(etat.course.trace) : null,
  );
  if (etat.pos) etat.carte.voiture(etat.pos, etat.moi.utilisateur.vehicule, etat.cap);
}
export function viser(force = true) {
  if (!etat.carte || !etat.pos) return;
  const x = etat.course ?? etat.offre;
  const but = x && (etat.course?.statut === 'en_route' ? null : [x.depart.lng, x.depart.lat]);
  etat.carte.cadrer(
    etat.offre && !etat.course
      ? [etat.pos, but, [x.arrivee.lng, x.arrivee.lat]]
      : etat.course?.statut === 'arrivee'
        ? decoder(etat.course.trace)
        : etat.route?.roule
          ? [etat.pos]
          : etat.route
            ? etat.route.pts
            : [etat.pos],
    { zoom: 15.8, force },
  );
}
export function guider() {
  // prochaine consigne : la première étape pas encore atteinte
  const z = $('#cons');
  if (!z || !etat.route) return;
  const e = etat.route.etapes;
  while (etat.route.k < e.length - 1 && metres(etat.pos, [e[etat.route.k].lng, e[etat.route.k].lat]) < 35)
    etat.route.k++;
  const n = e[etat.route.k];
  z.textContent =
    n.texte === 'Arrivée'
      ? `Tout droit, arrivée dans ${dist(metres(etat.pos, [n.lng, n.lat]))}`
      : `Dans ${dist(metres(etat.pos, [n.lng, n.lat]))} : ${n.texte}${n.rue ? `, ${n.rue}` : ''}`;
}
