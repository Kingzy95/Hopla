// Faux passagers et faux chauffeurs partagés par les tests.
import { afterEach } from 'node:test';
import assert from 'node:assert/strict';

export const API = 'http://localhost:8080';
export const pause = ms => new Promise(r => setTimeout(r, ms));
let n = Date.now() % 900000;
export const tel = () => `05${String((n++ * 7) % 10000000).padStart(7, '0')}`;
export async function api(c, corps, j, methode) {
  const r = await fetch(API + c, {
    method: methode ?? (corps ? 'POST' : 'GET'),
    headers: { 'content-type': 'application/json', ...(j ? { authorization: `Bearer ${j}` } : {}) },
    ...(corps ? { body: JSON.stringify(corps) } : {}),
  });
  return { s: r.status, j: await r.json() };
}
export const ok = async (...a) => {
  const r = await api(...a);
  assert.equal(r.s, 200, JSON.stringify([a[0], r]));
  return r.j;
};
export async function entrer(role, ville = 'brazzaville', plus = {}) {
  const telephone = tel();
  const d = await ok('/api/connexion/code', { telephone });
  const r = await ok('/api/connexion', {
    defi: d.defi,
    code: d.codeDemo,
    role,
    ville,
    prenom: 'Essai',
    nom: role,
    naissance: '1990-01-01',
    robot: true,
    vehicule: 'hop',
    modele: 'Essai',
    plaque: 'TEST',
    ...plus,
  });
  return { j: r.jeton, id: r.utilisateur.id };
}
export function flux(url, j, recu) {
  const ws = new WebSocket(url);
  return new Promise((ok, non) => {
    ws.onopen = () => ws.send(JSON.stringify({ jeton: j }));
    ws.onerror = non;
    ws.onmessage = m => {
      const x = JSON.parse(m.data);
      if (x.type === 'pret') ok(ws);
      else recu(x);
    };
  });
}
export const A = { lng: 15.2663, lat: -4.2634, nom: 'A' };
export const B = { lng: 15.2485, lat: -4.2535, nom: 'B' };
export const P = { lng: 11.8635, lat: -4.7889, nom: 'A' };
export const Q = { lng: 11.88, lat: -4.8, nom: 'B' };
export const ouverts = [];
export async function chauffeur({ ville, agir = 'accepter', lieu = A, port = 8091 } = {}) {
  const c = await entrer('chauffeur', ville);
  c.offres = [];
  c.messages = [];
  c.ws = await flux(`ws://localhost:${port}`, c.j, async m => {
    c.messages.push(m);
    if (m.type !== 'offre') return;
    c.offres.push(m);
    if (agir) c.reponse = await api(`/api/courses/${m.course}/${agir}`, { offre: m.offre }, c.j);
  });
  c.ping = () => api('/api/chauffeur/position', { lng: lieu.lng, lat: lieu.lat, disponible: true }, c.j);
  await c.ping();
  c.fin = () => {
    c.ws.close();
    return api('/api/chauffeur/position', { lng: lieu.lng, lat: lieu.lat, disponible: false }, c.j);
  };
  ouverts.push(c);
  return c;
}
export async function passager(ville) {
  const p = await entrer('passager', ville);
  p.ev = [];
  p.ws = await flux('ws://localhost:8080/api/flux', p.j, m => p.ev.push(m));
  ouverts.push({
    fin: async () => {
      p.ws.close();
      // Une recherche oubliée serait relancée et prendrait le chauffeur d'un autre test.
      const { course } = (await api('/api/passager/etat', undefined, p.j)).j;
      if (course?.statut === 'recherche') await api(`/api/courses/${course.id}/annuler`, {}, p.j);
    },
  });
  return p;
}
export const commander = async (p, a = A, b = B, plus = {}) => {
  const e = await ok('/api/estimations', { depart: a, arrivee: b }, p.j);
  return ok('/api/courses', { estimation: e.id, vehicule: 'hop', paiement: 'especes', ...plus }, p.j);
};
export const attendre = async (f, ms = 10000, quoi = '') => {
  const t = Date.now();
  for (;;) {
    const x = await f();
    if (x) return x;
    if (Date.now() - t > ms) assert.fail(`délai dépassé ${quoi}`);
    await pause(40);
  }
};
export const statut = (p, s) => attendre(() => p.ev.find(e => e.course?.statut === s), 12000, s);
afterEach(async () => {
  await Promise.all(ouverts.splice(0).map(c => c.fin()));
});
