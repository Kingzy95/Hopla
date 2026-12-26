// Transforme les extraits OpenStreetMap en fonds de carte légers et en index de lieux.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { lisible } from './noms.mjs';
import { assemblerRues } from './rues.mjs';
const VILLES = {
  brazzaville: { nom: 'Brazzaville', centre: [15.2663, -4.2634], cadre: [15.12, -4.36, 15.36, -4.12] },
  'pointe-noire': { nom: 'Pointe-Noire', centre: [11.8635, -4.7889], cadre: [11.78, -4.9, 12.0, -4.66] },
};
const lire = f =>
  readFileSync(f, 'utf8')
    .trim()
    .split('\n')
    .map(l => JSON.parse(l));
const r5 = c => (typeof c[0] === 'number' ? [+c[0].toFixed(5), +c[1].toFixed(5)] : c.map(r5));
const RANG = {
  trunk: 4,
  primary: 4,
  trunk_link: 3,
  primary_link: 3,
  secondary: 3,
  secondary_link: 3,
  tertiary: 2,
  tertiary_link: 2,
  residential: 1,
  unclassified: 1,
  living_street: 1,
  service: 0,
  pedestrian: 0,
  track: 0,
};
const GENRE = {
  marketplace: 'Marché',
  hospital: 'Hôpital',
  clinic: 'Clinique',
  pharmacy: 'Pharmacie',
  school: 'École',
  university: 'Université',
  college: 'Collège ou lycée',
  bank: 'Banque',
  fuel: 'Station-service',
  place_of_worship: 'Lieu de culte',
  restaurant: 'Restaurant',
  bar: 'Bar',
  cafe: 'Café',
  fast_food: 'Restauration rapide',
  nightclub: 'Boîte de nuit',
  police: 'Police',
  townhall: 'Mairie',
  bus_station: 'Arrêt de bus',
  hotel: 'Hôtel',
  guest_house: 'Maison d’hôtes',
  suburb: 'Quartier',
  neighbourhood: 'Quartier',
  quarter: 'Quartier',
  stadium: 'Stade',
  aerodrome: 'Aéroport',
  terminal: 'Aéroport',
  station: 'Gare',
  museum: 'Musée',
  supermarket: 'Supermarché',
  embassy: 'Ambassade',
  courthouse: 'Tribunal',
  bus_stop: 'Arrêt de bus',
  doctors: 'Centre de santé',
  healthcare: 'Centre de santé',
  education: 'École',
  kindergarten: 'École',
  pub: 'Bar',
  library: 'Bibliothèque',
  sports_centre: 'Salle de sport',
  cemetery: 'Cimetière',
  park: 'Parc',
  monument: 'Monument',
  money_transfer: 'Transfert d’argent',
  bureau_de_change: 'Transfert d’argent',
  carrefour: 'Carrefour',
};
// Nommés dans OpenStreetMap, mais personne n'y va en voiture.
const IGNORES = ['waterway', 'boundary', 'natural', 'power', 'route'];
const OUVRAGES = ['tower', 'mast', 'survey_point', 'communications_tower', 'water_tower', 'pipeline'];
const POIDS = {
  aerodrome: 9,
  marketplace: 8,
  hospital: 8,
  university: 7,
  station: 7,
  stadium: 7,
  suburb: 7,
  townhall: 6,
  neighbourhood: 5,
  quarter: 5,
  hotel: 4,
  supermarket: 4,
  museum: 4,
  bus_station: 4,
  courthouse: 4,
  embassy: 3,
  clinic: 3,
  carrefour: 5,
  fuel: 3,
  police: 3,
  pharmacy: 2,
  school: 2,
  college: 2,
  bank: 2,
  place_of_worship: 2,
  bus_stop: 2,
  doctors: 2,
  healthcare: 2,
  education: 2,
  cemetery: 2,
  park: 2,
  monument: 2,
};
const centre = g => {
  const p =
    g.type === 'Point'
      ? [g.coordinates]
      : g.coordinates.flat(g.type === 'LineString' ? 0 : g.type === 'Polygon' ? 1 : 2);
  const X = p.map(c => c[0]);
  const Y = p.map(c => c[1]);
  return [
    +((Math.min(...X) + Math.max(...X)) / 2).toFixed(5),
    +((Math.min(...Y) + Math.max(...Y)) / 2).toFixed(5),
  ];
};
// Découpe d'un polygone par le cadre élargi (Sutherland-Hodgman).
const decouper = (anneau, [o, s, e, n]) => {
  let p = anneau;
  for (const [k, lim, sens] of [
    [0, o, 1],
    [0, e, -1],
    [1, s, 1],
    [1, n, -1],
  ]) {
    const dedans = c => (c[k] - lim) * sens >= 0;
    const r = [];
    p.forEach((b, i) => {
      const a = p.at(i - 1);
      if (dedans(a) !== dedans(b)) {
        const t = (lim - a[k]) / (b[k] - a[k]);
        r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      if (dedans(b)) r.push(b);
    });
    p = r;
  }
  return p.length > 2 ? [...p, p[0]] : null;
};
for (const [id, v] of Object.entries(VILLES)) {
  const fond = lire(`donnees/villes/${id}.fond.seq`);
  const noms = lire(`donnees/villes/${id}.noms.seq`);
  const [o, s, e, n] = v.cadre;
  const dans = c => c[0] > o && c[0] < e && c[1] > s && c[1] < n;
  const F = (properties, geometry) => ({
    type: 'Feature',
    properties,
    geometry: { type: geometry.type, coordinates: r5(geometry.coordinates) },
  });
  const rues = [];
  const nommees = [];
  const eau = [];
  const vert = [];
  const cotes = [];
  for (const f of fond) {
    const p = f.properties;
    const g = f.geometry;
    const poly = g.type.includes('Polygon');
    if (p.highway in RANG && g.type === 'LineString') {
      rues.push(F({ r: RANG[p.highway] }, g));
      if (p.name) nommees.push({ nom: p.name, rang: RANG[p.highway], ligne: g.coordinates });
    } else if (poly && (p.natural === 'water' || p.waterway === 'riverbank')) eau.push(F({}, g));
    else if (p.waterway === 'river' && g.type === 'LineString') eau.push(F({ l: 1 }, g));
    else if (
      poly &&
      (p.natural === 'wood' || p.landuse === 'forest' || p.landuse === 'cemetery' || p.leisure === 'park')
    )
      vert.push(F({}, g));
    else if (p.natural === 'coastline' && g.type === 'LineString') cotes.push(g.coordinates);
  }
  if (cotes.length) {
    // l'océan : on recoud le trait de côte puis on ferme le polygone au large
    const cle = c => c.map(x => x.toFixed(7)).join();
    const restes = [...cotes].sort((a, b) => b.length - a.length);
    let fil = restes.shift();
    let bouge = true;
    while (bouge) {
      bouge = false;
      for (const [i, x] of restes.entries()) {
        if (cle(x[0]) === cle(fil.at(-1))) fil = [...fil, ...x.slice(1)];
        else if (cle(x.at(-1)) === cle(fil[0])) fil = [...x, ...fil.slice(1)];
        else continue;
        restes.splice(i, 1);
        bouge = true;
        break;
      }
    }
    const a = fil[0];
    const b = fil.at(-1);
    eau.push(
      F(
        {},
        {
          type: 'Polygon',
          coordinates: [
            [
              ...fil,
              [b[0] - 1, b[1]],
              [Math.min(a[0], b[0]) - 1, Math.min(a[1], b[1])],
              [Math.min(a[0], b[0]) - 1, Math.max(a[1], b[1])],
              [a[0] - 1, a[1]],
              a,
            ],
          ],
        },
      ),
    );
  }
  if (id === 'brazzaville' && existsSync('donnees/fleuve.seq'))
    for (const f of lire('donnees/fleuve.seq').filter(f => f.properties.natural === 'water'))
      for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
        const a = poly.map(x => decouper(x, [o - 0.2, s - 0.2, e + 0.3, n + 0.2])).filter(Boolean);
        if (a.length) eau.push(F({}, { type: 'Polygon', coordinates: a }));
      }
  const vus = new Set();
  const lieux = [];
  for (const f of noms) {
    const p = f.properties;
    if (!p.name || (p.highway && p.highway !== 'bus_stop')) continue;
    if (IGNORES.some(x => p[x]) || OUVRAGES.includes(p.man_made) || /^\d+$/.test(p.name)) continue;
    const k =
      (/^ron[dt][- ]?point\b/i.test(p.name) && 'carrefour') ||
      p.amenity ||
      p.tourism ||
      p.place ||
      (p.leisure === 'stadium' && 'stadium') ||
      p.aeroway ||
      (p.railway === 'station' && 'station') ||
      p.shop ||
      p.office ||
      p.highway ||
      (p.healthcare && 'healthcare') ||
      (p.education && 'education') ||
      [p.leisure, p.landuse, p.historic].find(x => x in GENRE) ||
      p.building ||
      '';
    if (
      [
        'city',
        'state',
        'country',
        'region',
        'islet',
        'runway',
        'taxiway',
        'apron',
        'gate',
        'rail',
        'parking_position',
      ].includes(k) ||
      (p.railway && k !== 'station')
    )
      continue;
    const c = centre(f.geometry);
    if (!dans(c)) continue;
    const nom = lisible(p.name.trim().slice(0, 70));
    const cle = nom.toLowerCase() + c.map(x => x.toFixed(3));
    if (nom.length < 2 || vus.has(cle)) continue;
    vus.add(cle);
    lieux.push({
      nom,
      genre: GENRE[k] || (p.shop ? 'Commerce' : p.office ? 'Bureau' : 'Lieu'),
      p: POIDS[k] || 1,
      c,
    });
  }
  lieux.sort((a, b) => b.p - a.p || a.nom.localeCompare(b.nom, 'fr'));
  const { lignes, index } = assemblerRues(nommees);
  const voies = index.filter(l => dans(l.c));
  for (const l of [...lieux, ...voies].filter(l => l.genre !== 'Quartier')) {
    // quartier le plus proche, utile comme adresse
    let m = null;
    let d = 4e-4;
    for (const q of lieux)
      if (q.genre === 'Quartier') {
        const x = (q.c[0] - l.c[0]) ** 2 + (q.c[1] - l.c[1]) ** 2;
        if (x < d) {
          d = x;
          m = q;
        }
      }
    if (m) l.q = m.nom;
  }
  const FC = features => ({ type: 'FeatureCollection', features });
  writeFileSync(
    `donnees/villes/${id}.json`,
    JSON.stringify({
      id,
      ...v,
      rues: FC(rues),
      eau: FC(eau),
      vert: FC(vert),
      noms: FC(lignes.map(l => F({ n: l.nom, r: l.rang }, { type: 'LineString', coordinates: l.ligne }))),
      reperes: lieux.map(({ nom, genre, p, c }) => ({ nom, genre, p, c })),
    }),
  );
  writeFileSync(`donnees/villes/${id}.lieux.json`, JSON.stringify(lieux));
  writeFileSync(`donnees/villes/${id}.rues.json`, JSON.stringify(voies));
  console.log(
    id,
    'rues',
    rues.length,
    'eau',
    eau.length,
    'lieux',
    lieux.length,
    'rues nommées',
    voies.length,
    '|',
    lieux
      .slice(0, 14)
      .map(l => l.nom)
      .join(' ; '),
  );
}
