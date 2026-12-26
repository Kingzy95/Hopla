// Dessin du schéma : boîtes, liens et liste des 18 étapes.
import { $ } from '../commun/js/dom.js';

const ETAPES = [
  'Le passager contacte la passerelle',
  'La passerelle ouvre sa connexion en direct',
  'Le service s’abonne à ses événements dans Kafka',
  'Demande de prix au service de courses',
  'Calcul du trajet par la cartographie',
  'Prix enregistré en base',
  'Le passager confirme sa commande',
  'Course créée en base',
  'Course déposée dans la file d’attribution',
  'Le service d’attribution la prend',
  'Recherche des chauffeurs proches',
  'Verrou posé sur un seul chauffeur',
  'Demande d’envoi de l’offre',
  'L’offre arrive sur le téléphone',
  'Le chauffeur répond',
  'Réponse transmise au service de courses',
  'Chauffeur enregistré en base',
  'Événement publié dans Kafka, puis poussé au passager',
];

// Boîtes : genre, x, y, nom (une ou deux lignes)
const BOITES = {
  passager: ['tel', 95, 130, 'Passager'],
  chauffeur: ['tel', 95, 490, 'Chauffeur'],
  passerelle: ['porte', 310, 310, 'Passerelle'],
  ws: ['service', 310, 100, 'WebSocket passager', '', [0, -66]],
  kafka: ['file', 610, 100, 'Kafka'],
  courses: ['service', 610, 310, 'Courses'],
  carte: ['service', 890, 170, 'Cartographie'],
  base: ['base', 890, 330, 'Base de données'],
  file: ['file', 610, 465, 'File', 'd’attribution', [-128, -4]],
  attribution: ['service', 610, 605, 'Attribution'],
  cache: ['memoire', 890, 480, 'Positions', 'des chauffeurs'],
  verrou: ['memoire', 890, 605, 'Verrous', 'distribués'],
  notif: ['service', 310, 605, 'Notifications'],
};
// Liens : étapes portées, tracé, position des pastilles
export const LIENS = [
  [[1], 'M130 140L262 270', [[196, 205]]],
  [[2], 'M310 260V152', [[310, 206]]],
  [[3], 'M372 100H538', [[455, 100]]],
  [
    [4, 7, 16],
    'M372 310H548',
    [
      [415, 310],
      [460, 310],
      [505, 310],
    ],
  ],
  [[5], 'M672 290L826 190', [[749, 240]]],
  [
    [6, 8, 17],
    'M672 322H828',
    [
      [705, 322],
      [750, 322],
      [795, 322],
    ],
  ],
  [[9], 'M610 362V432', [[610, 395]]],
  [[10], 'M610 498V555', [[610, 528]]],
  [[11], 'M672 590L826 495', [[749, 542]]],
  [[12], 'M672 612H826', [[749, 612]]],
  [[13], 'M548 605H372', [[460, 605]]],
  [[14], 'M248 600L136 520', [[192, 560]]],
  [[15], 'M132 465L262 350', [[197, 407]]],
  [[18], 'M610 260V134', [[610, 198]]],
];
/** Boîte qui s'allume à chaque étape. */
export const CIBLE = {
  1: 'passerelle',
  2: 'ws',
  3: 'kafka',
  4: 'courses',
  5: 'carte',
  6: 'base',
  7: 'courses',
  8: 'base',
  9: 'file',
  10: 'attribution',
  11: 'cache',
  12: 'verrou',
  13: 'notif',
  14: 'chauffeur',
  15: 'passerelle',
  16: 'courses',
  17: 'base',
  18: 'kafka',
};
const dessin = {
  tel: '<rect class="f" x="-26" y="-46" width="52" height="88" rx="12"/><circle cx="0" cy="30" r="4" fill="var(--route)"/><path d="M-12-14Q0-34 12-14" fill="none" stroke="var(--hot)" stroke-width="5" stroke-linecap="round"/>',
  porte:
    '<rect class="f" x="-60" y="-48" width="120" height="76" rx="22"/><path d="M-26-10H22M10-22L24-10L10 2" fill="none" stroke="var(--hot)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  service:
    '<rect class="f" x="-48" y="-52" width="112" height="72" rx="20"/><rect class="f" x="-60" y="-42" width="112" height="72" rx="20"/><rect x="-38" y="-20" width="68" height="9" rx="4" fill="#8a3a8f"/><rect x="-38" y="-2" width="42" height="9" rx="4" fill="#2c9ab8"/>',
  file: '<rect class="f" x="-70" y="-32" width="140" height="62" rx="31"/><rect x="-44" y="-13" width="24" height="24" rx="7" fill="#ff5f45"/><rect x="-12" y="-13" width="24" height="24" rx="7" fill="#8a3a8f"/><rect x="20" y="-13" width="24" height="24" rx="7" fill="#2c9ab8"/>',
  base: '<path class="f" d="M-48-30V18Q0 40 48 18V-30"/><ellipse class="f" cx="0" cy="-30" rx="48" ry="14"/><path d="M-30 4Q0 14 30 4" fill="none" stroke="#2c9ab8" stroke-width="6" stroke-linecap="round"/>',
  memoire:
    '<rect class="f" x="-62" y="-32" width="124" height="56" rx="16"/><path d="M-30-4H-30M-10-4H-10M10-4H10M30-4H30" stroke="#ff5f45" stroke-width="13" stroke-linecap="round"/>',
};
const BAS = { tel: 64, porte: 50, service: 50, file: 52, base: 54, memoire: 44 };
export function dessinerPlan() {
  $('#plan').innerHTML =
    LIENS.map(([, d], i) => `<path class="lien" id="l${i}" d="${d}"/>`).join('') +
    Object.entries(BOITES)
      .map(
        ([k, [g, x, y, a, b, o = [0, BAS[g]]]]) =>
          `<g class="boite" id="b-${k}" transform="translate(${x} ${y})">${dessin[g]}<text x="${o[0]}" y="${o[1]}" style="paint-order:stroke;stroke:var(--land);stroke-width:5px">${a}${b ? `<tspan x="${o[0]}" dy="17">${b}</tspan>` : ''}</text></g>`,
      )
      .join('') +
    LIENS.flatMap(([n, , p]) =>
      n.map(
        (e, i) =>
          `<g class="num" id="n${e}" transform="translate(${p[i]})"><circle r="17"/><text y="5">${e}</text></g>`,
      ),
    ).join('');
  $('#liste').innerHTML = ETAPES.map(
    (t, i) => `<li id="e${i + 1}"><b class="n">${i + 1}</b><span>${t}</span><time></time></li>`,
  ).join('');
}
