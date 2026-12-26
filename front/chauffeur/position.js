// Position du chauffeur : envoi au serveur, GPS réel ou voiture simulée, itinéraire à suivre.
import { decoder, metres } from '../commun/js/geo.js';
import { guider, probleme, viser, voir } from './affichage.js';
import { etat } from './etat.js';
import { appel } from './session.js';

export async function tracer() {
  const c = etat.course;
  etat.route = null;
  if (!c || !['acceptee', 'en_route'].includes(c.statut)) return;
  const b = c.statut === 'acceptee' ? c.depart : c.arrivee;
  try {
    const r = await appel(`/api/itineraire?de=${etat.pos}&a=${b.lng},${b.lat}`);
    if (etat.course?.id !== c.id || etat.course.statut !== c.statut) return;
    etat.route = { pts: decoder(r.trace), etapes: r.etapes, k: 1, i: 0, roule: false };
  } catch (e) {
    probleme(e);
  }
}

export async function position() {
  if (!etat.pos || (!etat.enLigne && !etat.course)) return;
  try {
    await appel('/api/chauffeur/position', {
      lng: etat.pos[0],
      lat: etat.pos[1],
      cap: etat.cap,
      disponible: etat.enLigne && !etat.course && !etat.fin,
      ...(etat.course ? { course: etat.course.id } : {}),
    });
  } catch (e) {
    if (e.code === 'hors_zone') {
      etat.enLigne = false;
      voir();
    }
    if (e.code !== 'reseau') probleme(e);
  }
}

// Voiture simulée : avance huit fois plus vite qu'en vrai le long de l'itinéraire.
let dernierEnvoi = 0;
export function avancerVoiture() {
  const r = etat.route;
  if (!r?.roule) return;
  let reste = 8.5 * 8 * 0.2;
  while (reste > 0 && r.i < r.pts.length - 1) {
    const b = r.pts[r.i + 1];
    const dx = (b[0] - etat.pos[0]) * 111000;
    const dy = (b[1] - etat.pos[1]) * 111000;
    const d = Math.hypot(dx, dy);
    if (d > 1) etat.cap = Math.round(Math.atan2(dx, dy) * 57.3);
    if (d <= reste) {
      etat.pos = b;
      r.i++;
      reste -= d;
    } else {
      etat.pos = [
        etat.pos[0] + ((b[0] - etat.pos[0]) * reste) / d,
        etat.pos[1] + ((b[1] - etat.pos[1]) * reste) / d,
      ];
      reste = 0;
    }
  }
  etat.carte.voiture(etat.pos, etat.moi.utilisateur.vehicule, etat.cap);
  viser(false);
  guider();
  const fini = r.i >= r.pts.length - 1;
  if (fini) {
    r.roule = false;
    voir(true);
  }
  if (fini || Date.now() - dernierEnvoi > 900) {
    dernierEnvoi = Date.now();
    position();
  }
}

let gps;
export function suivreGps() {
  navigator.geolocation?.clearWatch(gps);
  if (etat.simule) return;
  if (!navigator.geolocation) return probleme(new Error('GPS indisponible sur cet appareil.'));
  gps = navigator.geolocation.watchPosition(
    p => {
      const n = [p.coords.longitude, p.coords.latitude];
      if (etat.pos && metres(etat.pos, n) > 8)
        etat.cap = p.coords.heading ?? Math.round(Math.atan2(n[0] - etat.pos[0], n[1] - etat.pos[1]) * 57.3);
      etat.pos = n;
      etat.carte.voiture(etat.pos, etat.moi.utilisateur.vehicule, etat.cap);
      viser(false);
      guider();
    },
    () => {
      etat.simule = true;
      voir(true);
      probleme(new Error('GPS refusé. Position simulée à la place.'));
    },
    { enableHighAccuracy: true, maximumAge: 3000 },
  );
}
