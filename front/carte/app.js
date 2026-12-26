// Carte de l'app mobile. L'app envoie ce qu'il faut montrer, la page dessine et renvoie les touches.
import * as ml from '../commun/lib/maplibre/maplibre-gl.mjs';
import { CALME, styleCarte } from '../commun/js/carte/style.js';
import { decoder } from '../commun/js/geo.js';

ml.setWorkerUrl('/commun/lib/maplibre/maplibre-gl-worker.mjs');

const vide = { type: 'FeatureCollection', features: [] };
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const dire = m => {
  const t = JSON.stringify(m);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(t);
  else window.parent.postMessage(t, '*');
};

let map;
let donnees;
let vue = {};
let suivi = true;
const marques = new Map();

const ligne = code => {
  const pts = code ? decoder(code) : [];
  return pts.length > 1
    ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } }
    : vide;
};
const style = () => {
  const s = styleCarte(donnees, ligne(vue.trace), vue.sombre, CALME);
  // Trajet jusqu'au client, en gris, sous le trajet de la course.
  const i = s.layers.findIndex(l => l.id === 'trace');
  s.sources.approche = { type: 'geojson', data: ligne(vue.approche) };
  s.layers.splice(i, 0, {
    ...s.layers[i],
    id: 'approche',
    source: 'approche',
    paint: { ...s.layers[i].paint, 'line-color': '#8a8694' },
  });
  return s;
};

function creer() {
  map = new ml.Map({
    container: 'carte',
    style: style(),
    center: donnees.centre,
    zoom: 13.5,
    minZoom: 10.5,
    maxZoom: 18,
    maxBounds: [
      [donnees.cadre[0] - 0.12, donnees.cadre[1] - 0.16],
      [donnees.cadre[2] + 0.12, donnees.cadre[3] + 0.12],
    ],
    dragRotate: false,
    pitchWithRotate: false,
    attributionControl: false,
  });
  map.touchZoomRotate.disableRotation();
  map.on('click', e => dire({ type: 'touche', p: [+e.lngLat.lng.toFixed(6), +e.lngLat.lat.toFixed(6)] }));
  map.on('dragstart', () => {
    suivi = false;
  });
  map.once('idle', () => dire({ type: 'prete' }));
}

const FORMES = {
  depart: () =>
    '<svg width="24" height="24" viewBox="-12 -12 24 24"><circle r="9" fill="#6c3bff" stroke="#fff" stroke-width="3.5"/></svg>',
  arrivee: () =>
    '<svg width="24" height="24" viewBox="-12 -12 24 24"><rect x="-9" y="-9" width="18" height="18" rx="3" fill="#14121a" stroke="#fff" stroke-width="3.5"/></svg>',
};
function repere(id, lieu) {
  const cle = lieu ? `${lieu.lng},${lieu.lat},${lieu.nom}` : '';
  const m = marques.get(id);
  if ((m?.cle ?? '') === cle) return;
  m?.remove();
  marques.delete(id);
  if (!lieu) return;
  const d = document.createElement('div');
  d.className = 'repere';
  d.innerHTML = FORMES[id]();
  if (lieu.nom) d.append(Object.assign(document.createElement('b'), { textContent: lieu.nom }));
  const n = new ml.Marker({ element: d }).setLngLat([lieu.lng, lieu.lat]).addTo(map);
  n.cle = cle;
  marques.set(id, n);
}

const dessin = (vehicule, couleur) => {
  const l = vehicule === 'moto' ? 8 : 17;
  const h = vehicule === 'tribu' ? 36 : 32;
  return `<svg width="44" height="44" viewBox="-22 -22 44 44"><rect x="${-l / 2}" y="${-h / 2}" width="${l}" height="${h}" rx="${Math.min(5, l / 2)}" fill="${couleur}" stroke="#fff" stroke-width="2.5"/>${vehicule === 'moto' ? '' : `<rect x="${-l / 2 + 3}" y="${-h / 4}" width="${l - 6}" height="6" rx="1.5" fill="#dce6ee"/><rect x="${-l / 2 + 3}" y="${h / 4}" width="${l - 6}" height="3" rx="1" fill="#dce6ee"/>`}</svg>`;
};
function voiture(v) {
  let m = marques.get('voiture');
  if (!v || (m && m.vehicule !== v.vehicule)) {
    m?.remove();
    marques.delete('voiture');
    m = null;
  }
  if (!v) return;
  if (!m) {
    const d = document.createElement('div');
    d.innerHTML = dessin(v.vehicule, '#6c3bff');
    d.style.zIndex = 2;
    m = new ml.Marker({ element: d, rotationAlignment: 'map' }).setLngLat(v.p).setRotation(v.cap).addTo(map);
    m.vehicule = v.vehicule;
    marques.set('voiture', m);
    return;
  }
  const a = m.getLngLat();
  if (a.lng === v.p[0] && a.lat === v.p[1]) return;
  const r0 = m.getRotation();
  const dr = ((v.cap - r0 + 540) % 360) - 180;
  const t0 = performance.now();
  const jeton = (m.jeton = {}); // glisse jusqu'à la nouvelle position
  const pas = t => {
    if (m.jeton !== jeton) return;
    const k = calme ? 1 : Math.min(1, (t - t0) / 800);
    m.setLngLat([a.lng + (v.p[0] - a.lng) * k, a.lat + (v.p[1] - a.lat) * k]);
    m.setRotation(r0 + dr * Math.min(1, k * 2));
    if (k < 1) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}

function cadrer() {
  if (!suivi || !vue.bornes) return;
  const [o, s, e, n] = vue.bornes;
  const H = map.getContainer().clientHeight;
  const m = { top: 60, bottom: 60, left: 88, right: 88, ...vue.marges };
  m.bottom = Math.min(m.bottom, Math.max(0, H - m.top - 80)); // garde toujours un peu de carte visible
  map.fitBounds(
    [
      [o, s],
      [e, n],
    ],
    { padding: m, maxZoom: vue.zoom ?? 15.5, duration: calme ? 0 : 600 },
  );
}

let tour = 0;
async function montrer(n) {
  const avant = vue;
  vue = n;
  document.documentElement.classList.toggle('sombre', !!n.sombre);
  if (n.ville !== avant.ville) {
    const t = ++tour;
    const d = await (await fetch(`/villes/${n.ville}.json`)).json();
    if (t !== tour) return;
    donnees = d;
    for (const m of marques.values()) m.remove();
    marques.clear();
    map?.remove();
    suivi = true;
    creer();
  } else if (!map)
    return; // la ville se charge encore : tout sera dessiné à la fin
  else if (n.sombre !== avant.sombre) map.setStyle(style(), { diff: true });
  const tracer = () => {
    map.getSource('trace')?.setData(ligne(vue.trace));
    map.getSource('approche')?.setData(ligne(vue.approche));
  };
  if (vue.trace !== avant.trace || vue.approche !== avant.approche)
    map.isStyleLoaded() ? tracer() : map.once('idle', tracer);
  repere('depart', vue.depart);
  repere('arrivee', vue.arrivee);
  voiture(vue.voiture);
  if (vue.recentrer !== avant.recentrer) suivi = true;
  cadrer();
}

window.recevoir = montrer;
addEventListener('message', e => {
  if (e.source === window.parent && typeof e.data === 'string' && e.data.startsWith('{"ville"'))
    montrer(JSON.parse(e.data));
});
addEventListener('resize', () => map && cadrer());
dire({ type: 'chargee' });
