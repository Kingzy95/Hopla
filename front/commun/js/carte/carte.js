// Carte vectorielle dessinée depuis nos propres extraits OpenStreetMap : aucun service externe.
import * as ml from '../../lib/maplibre/maplibre-gl.mjs';
import { esc } from '../dom.js';
import { dessus } from '../vehicules.js';
import { styleCarte } from './style.js';

ml.setWorkerUrl('/commun/lib/maplibre/maplibre-gl-worker.mjs');

const sombre = matchMedia('(prefers-color-scheme:dark)');
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const vide = { type: 'FeatureCollection', features: [] };
export async function creerCarte(el, ville, touche) {
  const donnees = await (await fetch(`/villes/${ville}.json`)).json();
  let traceActuelle = vide;
  const style = () => styleCarte(donnees, traceActuelle, sombre.matches);
  const map = new ml.Map({
    container: el,
    style: style(),
    center: donnees.centre,
    zoom: 13,
    minZoom: 10.5,
    maxZoom: 18,
    maxBounds: [
      [donnees.cadre[0] - 0.12, donnees.cadre[1] - 0.16],
      [donnees.cadre[2] + 0.12, donnees.cadre[3] + 0.12],
    ],
    dragRotate: false,
    pitchWithRotate: false,
    attributionControl: { compact: true },
  });
  map.touchZoomRotate.disableRotation();
  const changer = () => map.setStyle(style(), { diff: true });
  sombre.addEventListener('change', changer);
  map.on('click', e => touche?.([+e.lngLat.lng.toFixed(6), +e.lngLat.lat.toFixed(6)]));
  const marques = new Map();
  let suivi = true;
  let dernier = null;
  map.on('resize', () => {
    if (suivi && dernier) obj.cadrer(...dernier);
  });
  map.on('dragstart', () => {
    suivi = false;
  });
  const marges = () => {
    const b = document.querySelector('#panel').getBoundingClientRect();
    const W = el.clientWidth;
    const H = el.clientHeight;
    return W >= 660
      ? { left: b.right + 60, right: 80, top: 80, bottom: 60 }
      : { left: 50, right: 70, top: 85, bottom: Math.min(H - b.top + 35, H - 190) };
  };
  const obj = {
    map,
    donnees,
    trace(pts) {
      traceActuelle =
        pts?.length > 1
          ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } }
          : vide;
      const f = () => map.getSource('trace')?.setData(traceActuelle);
      map.isStyleLoaded() ? f() : map.once('idle', f);
      f();
    },
    epingle(id, l, genre) {
      marques.get(id)?.remove();
      marques.delete(id);
      if (!l) return;
      const d = document.createElement('div');
      d.className = 'epingle';
      d.innerHTML =
        (genre === 'arrivee'
          ? '<svg width="40" height="46" viewBox="-20 -44 40 46"><path d="M0 0L-13-15Q-19-40 0-40T13-15Z" fill="#ff5f45" stroke="#fff" stroke-width="3"/><rect x="-5" y="-30" width="10" height="10" rx="2" fill="#fff"/></svg>'
          : '<svg width="28" height="28" viewBox="-14 -14 28 28"><circle r="10" fill="#4a1650" stroke="#fff" stroke-width="4"/></svg>') +
        `<b>${esc(l.nom)}</b>`;
      marques.set(
        id,
        new ml.Marker({ element: d, anchor: 'top', offset: [0, genre === 'arrivee' ? -44 : -14] })
          .setLngLat([l.lng, l.lat])
          .addTo(map),
      );
    },
    voiture(p, vehicule, cap = 0) {
      let m = marques.get('voiture');
      if (!p) {
        m?.remove();
        marques.delete('voiture');
        return;
      }
      if (!m) {
        const d = document.createElement('div');
        d.innerHTML = dessus(vehicule);
        d.style.zIndex = 2;
        m = new ml.Marker({ element: d, rotationAlignment: 'map' }).setLngLat(p).setRotation(cap).addTo(map);
        marques.set('voiture', m);
        return;
      }
      const a = m.getLngLat();
      const r0 = m.getRotation();
      const dr = ((cap - r0 + 540) % 360) - 180;
      const t0 = performance.now();
      const jeton = (m.jeton = {}); // glisse jusqu'à la nouvelle position
      const pas = t => {
        if (m.jeton !== jeton) return;
        const k = calme ? 1 : Math.min(1, (t - t0) / 800);
        m.setLngLat([a.lng + (p[0] - a.lng) * k, a.lat + (p[1] - a.lat) * k]);
        m.setRotation(r0 + dr * Math.min(1, k * 2));
        if (k < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    },
    cadrer(pts, { zoom = 16, force = true } = {}) {
      if (force) suivi = true;
      if (!suivi || !pts.length) return;
      dernier = [pts, { zoom, force: false }];
      const b = new ml.LngLatBounds();
      pts.forEach(p => b.extend(p));
      map.fitBounds(b, { padding: marges(), maxZoom: zoom, duration: calme ? 0 : 700 });
    },
    detruire() {
      sombre.removeEventListener('change', changer);
      map.remove();
    },
  };
  return obj;
}
