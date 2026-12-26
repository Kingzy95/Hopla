// Comptes, validation des chauffeurs, solde prépayé, prix et messages. Lancer SANS robots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { A, api, attendre, B, chauffeur, commander, flux, ok, passager, statut, tel } from './aides.mjs';

const comptes = (...a) => execFileSync('sh', ['outils/comptes.sh', ...a]).toString();
const PROFIL = { prenom: 'Prisca', nom: 'Mabiala', naissance: '1998-03-14', ville: 'brazzaville' };
const VEHICULE = () => ({ vehicule: 'hop', modele: 'Toyota Corolla', plaque: `T${tel()}` });
async function code(telephone, role) {
  const d = await ok('/api/connexion/code', { telephone });
  return api('/api/connexion', { defi: d.defi, code: d.codeDemo, role });
}

test('première connexion : identité demandée une fois, puis plus jamais', async () => {
  const t = tel();
  const r = await code(t, 'passager');
  assert.equal(r.j.nouveau, true);
  const c = await ok('/api/inscription', { inscription: r.j.inscription, ...PROFIL });
  assert.equal(c.utilisateur.prenom, 'Prisca');
  const r2 = await code(t, 'passager');
  assert.equal(r2.j.utilisateur.id, c.utilisateur.id);
});

test('code : 5 essais en tout et un seul usage, même avec deux passerelles', async () => {
  const entrer = (d, c) => api('/api/connexion', { defi: d.defi, code: c, role: 'passager' });
  const faux = await ok('/api/connexion/code', { telephone: tel() });
  for (let i = 0; i < 5; i++) assert.equal((await entrer(faux, '000000')).s, 422);
  assert.equal((await entrer(faux, faux.codeDemo)).s, 429);
  const bon = await ok('/api/connexion/code', { telephone: tel() });
  const r = await Promise.all([1, 2, 3, 4].map(() => entrer(bon, bon.codeDemo)));
  assert.deepEqual(r.map(x => x.s).sort(), [200, 429, 429, 429]);
});

test('moins de 18 ans, date fausse ou nom absent : refusés', async () => {
  const { inscription } = (await code(tel(), 'passager')).j;
  const jeune = new Date(Date.now() - 17.9 * 365.25 * 86_400_000).toISOString().slice(0, 10);
  const essai = plus => api('/api/inscription', { inscription, ...PROFIL, ...plus });
  assert.equal((await essai({ naissance: jeune })).s, 403);
  assert.equal((await essai({ naissance: '1998-02-31' })).s, 422);
  assert.equal((await essai({ nom: ' ' })).s, 422);
  assert.equal((await essai({ prenom: '<b>' })).s, 422);
  assert.equal((await api('/api/inscription', { inscription: 'faux', ...PROFIL })).s, 410);
});

test('chauffeur : bloqué tant que le dossier n’est pas validé, puis solde offert', async () => {
  const t = tel();
  const { inscription } = (await code(t, 'chauffeur')).j;
  const c = await ok('/api/inscription', { inscription, ...PROFIL, ...VEHICULE() });
  const ligne = () => api('/api/chauffeur/position', { ...A, disponible: true }, c.jeton);
  assert.equal((await ligne()).s, 403);
  const d = await ok('/api/chauffeur/dossier', undefined, c.jeton);
  assert.equal(d.pieces.length, 5);
  for (const p of d.pieces.slice(1)) await ok(`/api/chauffeur/pieces/${p.genre}`, {}, c.jeton);
  assert.match(comptes('valider', t), /Il manque : Pièce/);
  await ok(`/api/chauffeur/pieces/identite`, {}, c.jeton);
  assert.match(comptes('valider', t), /peut rouler/);
  const s = await ok('/api/chauffeur/solde', undefined, c.jeton);
  assert.equal(s.solde, 1000);
  await attendre(async () => (await ligne()).s === 200, 12000, 'mise en ligne');
  await api('/api/chauffeur/position', { ...A, disponible: false }, c.jeton);

  const double = (await code(tel(), 'chauffeur')).j;
  const meme = { ...PROFIL, ...VEHICULE(), plaque: c.utilisateur.plaque };
  assert.equal((await api('/api/inscription', { inscription: double.inscription, ...meme })).s, 409);

  comptes('bloquer', t);
  assert.equal((await code(t, 'chauffeur')).s, 403);
  comptes('debloquer', t);
  assert.equal((await code(t, 'chauffeur')).s, 200);
});

test('recharge et retrait : renvoyés deux fois, comptés une fois, jamais à découvert', async () => {
  const c = await chauffeur({ agir: null });
  const s0 = (await ok('/api/chauffeur/solde', undefined, c.j)).solde;
  const r = { montant: 2000, operateur: 'airtel', cle: randomUUID() };
  await Promise.all([1, 2, 3].map(() => ok('/api/chauffeur/recharge', r, c.j)));
  assert.equal((await ok('/api/chauffeur/solde', undefined, c.j)).solde, s0 + 2000);
  assert.equal((await api('/api/chauffeur/recharge', { ...r, montant: -500 }, c.j)).s, 422);
  const tout = () => ({ montant: s0 + 2000, operateur: 'mtn', cle: randomUUID() });
  const deux = await Promise.all([1, 2].map(() => api('/api/chauffeur/retrait', tout(), c.j)));
  assert.deepEqual(deux.map(x => x.s).sort(), [200, 422]);
  assert.equal((await ok('/api/chauffeur/solde', undefined, c.j)).solde, 0);
});

test('prix et commission : taxi + 500, + 1 000, + 1 500, commission retirée en fin de course', async () => {
  const c = await chauffeur();
  const p = await passager();
  const e = await ok('/api/estimations', { depart: A, arrivee: B }, p.j);
  assert.equal(e.prix.confort - e.prix.hop, 500);
  assert.equal(e.prix.tribu - e.prix.hop, 1000);
  assert.ok(e.prix.hop >= 1500 && e.prix.moto >= 500);
  const avant = (await ok('/api/chauffeur/solde', undefined, c.j)).solde;
  const k = await ok('/api/courses', { estimation: e.id, vehicule: 'hop', paiement: 'especes' }, p.j);
  const a = await statut(p, 'acceptee');
  const com = Math.round(k.prix * 0.15);
  assert.equal(c.offres[0].gain, k.prix - com);
  assert.equal(a.course.gain, undefined, 'le passager ne voit pas la commission');
  await attendre(() => c.reponse, 5000);
  await ok(`/api/courses/${k.id}/arrivee`, {}, c.j);
  await ok(`/api/courses/${k.id}/depart`, { code: a.course.code }, c.j);
  await ok(`/api/courses/${k.id}/fin`, {}, c.j);
  const s = await ok('/api/chauffeur/solde', undefined, c.j);
  assert.equal(s.solde, avant - com);
  assert.equal(s.mouvements[0].montant, -com);
  await ok(`/api/courses/${k.id}/noter-passager`, { note: 4 }, c.j);
  assert.equal((await api(`/api/courses/${k.id}/noter-passager`, { note: 9 }, c.j)).s, 400);
});

test('solde vide : pas de course en espèces, mais Mobile Money oui', async () => {
  const c = await chauffeur({ agir: null });
  const { solde } = await ok('/api/chauffeur/solde', undefined, c.j);
  await ok('/api/chauffeur/retrait', { montant: solde, operateur: 'mtn', cle: randomUUID() }, c.j);
  await c.ping();
  const p = await passager();
  const k = await commander(p);
  await new Promise(r => setTimeout(r, 1500));
  assert.equal(c.offres.length, 0);
  await ok(`/api/courses/${k.id}/annuler`, {}, p.j);
  await commander(p, A, B, { paiement: 'mtn' });
  await attendre(() => c.offres[0], 5000, 'offre Mobile Money');
});

test('messages : reçus des deux côtés, fermés aux autres', async () => {
  const c = await chauffeur();
  const p = await passager();
  const k = await commander(p);
  await statut(p, 'acceptee');
  await attendre(() => c.reponse?.s === 200, 5000);
  await ok(`/api/courses/${k.id}/messages`, { texte: 'Je suis au portail bleu' }, p.j);
  await attendre(() => c.messages.find(m => m.type === 'message'), 5000, 'message au chauffeur');
  await ok(`/api/courses/${k.id}/messages`, { texte: 'J’arrive' }, c.j);
  await attendre(() => p.ev.find(m => m.type === 'message'), 5000, 'message au passager');
  const q = await passager();
  assert.equal((await api(`/api/courses/${k.id}/messages`, undefined, q.j)).s, 404);
  assert.equal((await ok(`/api/courses/${k.id}/messages`, undefined, p.j)).messages.length, 2);
  const ws = await flux('ws://localhost:8080/api/flux', q.j, () => {});
  ws.close();
  await ok(`/api/courses/${k.id}/annuler`, {}, p.j);
  assert.equal((await api(`/api/courses/${k.id}/messages`, { texte: 'trop tard' }, p.j)).s, 404);
});
