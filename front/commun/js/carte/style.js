// Couleurs et couches de la carte, en clair et en sombre.
import { famille } from '../icones.js';

const JOUR = {
  fond: '#f7e9ec',
  eau: '#8ad3e6',
  vert: '#bfe3ae',
  rue: '#ffffff',
  grande: '#ffffff',
  bord: '#e2c5cf',
  texte: '#2d1032',
  halo: '#fdf6f7',
  trace: '#4a1650',
  nomRue: '#6a4a70',
  familles: { sante: '#c8322b', ecole: '#2f6fb0', marche: '#b3541e', table: '#8a3ea8', bus: '#1f7a6b' },
  lieu: '#6a4a70',
};
const NUIT = {
  fond: '#2b1731',
  eau: '#12384f',
  vert: '#234a3b',
  rue: '#4a3053',
  grande: '#6b4b76',
  bord: '#1f0f25',
  texte: '#fdeff3',
  halo: '#2b1731',
  trace: '#ffd9cf',
  nomRue: '#d3b9d6',
  familles: { sante: '#ff8d80', ecole: '#8ec5ff', marche: '#ffb27a', table: '#dfa6f5', bus: '#7fd9c6' },
  lieu: '#c9afcd',
};

/** Carte de l'app mobile : gris calmes, seul le trajet est coloré. */
const famillesGrises = c => ({ sante: c, ecole: c, marche: c, table: c, bus: c });
export const CALME = {
  jour: {
    fond: '#e9e8ed',
    eau: '#cbd6e2',
    vert: '#dde3da',
    rue: '#ffffff',
    grande: '#ffffff',
    bord: '#d6d4dc',
    texte: '#3a3744',
    halo: '#f4f3f6',
    trace: '#6c3bff',
    nomRue: '#6b6776',
    familles: famillesGrises('#8a8694'),
    lieu: '#8a8694',
  },
  nuit: {
    fond: '#1d1b24',
    eau: '#14212e',
    vert: '#1f2a24',
    rue: '#34313d',
    grande: '#45414f',
    bord: '#14121a',
    texte: '#d8d5df',
    halo: '#1d1b24',
    trace: '#8f6bff',
    nomRue: '#9a96a6',
    familles: famillesGrises('#7c7888'),
    lieu: '#7c7888',
  },
};

// Niveaux de détail : zoom à partir duquel un nom apparaît. Baisser le nombre le montre plus tôt.
const ZOOM = { grandesRues: 13, petitesRues: 15, lieuxUtiles: 14.5, autresLieux: 16 };

/** Décrit la carte pour MapLibre : fond, eau, espaces verts, rues, trajet et noms. */
export function styleCarte(donnees, trace, sombre, palette = { jour: JOUR, nuit: NUIT }) {
  const large = (...v) => ['interpolate', ['exponential', 1.6], ['zoom'], 11, v[0], 14, v[1], 18, v[2]];
  const c = sombre ? palette.nuit : palette.jour;
  const route = (id, r, w, coul, plus = 0) => ({
    id,
    type: 'line',
    source: 'rues',
    filter: r,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': coul, 'line-width': large(w[0] + plus, w[1] + plus, w[2] + plus) },
  });
  const halo = { 'text-color': c.texte, 'text-halo-color': c.halo, 'text-halo-width': 1.6 };
  const nomsRues = (id, filter, minzoom, taille) => ({
    id,
    type: 'symbol',
    source: 'noms',
    filter,
    minzoom,
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 200,
      'text-field': ['get', 'n'],
      'text-font': ['Rethink Sans'],
      'text-size': ['interpolate', ['linear'], ['zoom'], minzoom, taille, 18, taille + 4],
      'text-max-angle': 35,
      'text-padding': 6,
    },
    paint: { ...halo, 'text-color': c.nomRue },
  });
  // Point de couleur posé sur le lieu, nom juste en dessous.
  const lieux = (id, filter, minzoom) => ({
    id,
    type: 'symbol',
    source: 'reperes',
    filter,
    minzoom,
    layout: {
      'text-field': ['format', '●', { 'text-color': ['get', 'c'] }, '\n', {}, ['get', 'n'], {}],
      'text-font': ['Rethink Sans'],
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, -0.6],
      'text-max-width': 8,
      'text-line-height': 1.1,
      'text-padding': 8,
      'symbol-sort-key': ['get', 'p'],
    },
    paint: halo,
  });
  return {
    version: 8,
    sources: {
      rues: { type: 'geojson', data: donnees.rues, attribution: '© contributeurs OpenStreetMap' },
      eau: { type: 'geojson', data: donnees.eau },
      vert: { type: 'geojson', data: donnees.vert },
      noms: { type: 'geojson', data: donnees.noms },
      reperes: {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: donnees.reperes.map(l => ({
            type: 'Feature',
            properties: {
              n: l.nom,
              p: -l.p,
              q: l.genre === 'Quartier' ? 1 : 0,
              c: c.familles[famille(l.genre)] ?? c.lieu,
            },
            geometry: { type: 'Point', coordinates: l.c },
          })),
        },
      },
      trace: { type: 'geojson', data: trace },
    },
    layers: [
      { id: 'fond', type: 'background', paint: { 'background-color': c.fond } },
      { id: 'vert', type: 'fill', source: 'vert', paint: { 'fill-color': c.vert } },
      {
        id: 'eau',
        type: 'fill',
        source: 'eau',
        filter: ['!', ['has', 'l']],
        paint: { 'fill-color': c.eau },
      },
      {
        id: 'eaul',
        type: 'line',
        source: 'eau',
        filter: ['has', 'l'],
        paint: { 'line-color': c.eau, 'line-width': large(1, 3, 12) },
      },
      { ...route('petites', ['==', ['get', 'r'], 0], [0.2, 1, 8], c.rue), minzoom: 14 },
      route('rues', ['==', ['get', 'r'], 1], [0.35, 2, 18], c.rue),
      route('b2', ['>=', ['get', 'r'], 2], [1.2, 4, 26], c.bord, 1.5),
      route('moyennes', ['==', ['get', 'r'], 2], [1, 4, 26], c.grande),
      route('grandes', ['>=', ['get', 'r'], 3], [1.8, 6, 32], c.grande),
      {
        id: 'trace',
        type: 'line',
        source: 'trace',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.trace, 'line-width': large(4, 6, 12) },
      },
      // Quand la place manque, les dernières couches gagnent : du détail vers l'important.
      lieux('lieux-autres', ['==', ['get', 'p'], -1], ZOOM.autresLieux),
      nomsRues('noms-petites-rues', ['<', ['get', 'r'], 3], ZOOM.petitesRues, 11),
      lieux('lieux-utiles', ['all', ['<', ['get', 'p'], -1], ['>', ['get', 'p'], -5]], ZOOM.lieuxUtiles),
      nomsRues('noms-grandes-rues', ['>=', ['get', 'r'], 3], ZOOM.grandesRues, 11.5),
      {
        id: 'noms',
        type: 'symbol',
        source: 'reperes',
        filter: ['<=', ['get', 'p'], -5],
        layout: {
          'text-field': ['get', 'n'],
          'text-font': ['Rethink Sans'],
          'text-size': ['case', ['==', ['get', 'q'], 1], 14, 12.5],
          'text-max-width': 9,
          'text-padding': 14,
          'symbol-sort-key': ['get', 'p'],
        },
        paint: {
          ...halo,
          'text-opacity': 0.85,
        },
      },
    ],
  };
}
