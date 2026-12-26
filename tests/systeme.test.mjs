// Tests du système complet, par la porte d'entrée publique. Lancer SANS robots.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  API,
  pause,
  api,
  ok,
  A,
  B,
  P,
  Q,
  chauffeur,
  passager,
  commander,
  attendre,
  statut,
} from './aides.mjs';

test('les 18 étapes passent, puis la course va jusqu’au bout', async t => {
  const coupe = new AbortController();
  t.after(() => coupe.abort()); // même en cas d'échec, sinon la suite reste bloquée
  const obs = await fetch(`${API}/api/observation`, { signal: coupe.signal });
  const vues = [];
  (async () => {
    let reste = '';
    for await (const m of obs.body) {
      reste += Buffer.from(m);
      const l = reste.split('\n\n');
      reste = l.pop();
      for (const x of l) if (x.startsWith('data: ')) vues.push(JSON.parse(x.slice(6)));
    }
  })().catch(() => {});
  const c = await chauffeur();
  const p = await passager();
  const k = await commander(p, A, B, { paiement: 'mtn', repere: 'Portail bleu' });
  const ac = await statut(p, 'acceptee');
  assert.equal(ac.course.id, k.id);
  assert.match(ac.course.code, /^\d{4}$/);
  await attendre(() => c.reponse, 5000, 'réponse du chauffeur'); // peut arriver après l'événement du passager
  assert.equal(c.reponse.j.code, undefined, 'le chauffeur ne voit pas le code');
  assert.equal(c.offres[0].repere, 'Portail bleu');
  await attendre(
    () => new Set(vues.filter(v => v.passager === p.id).map(v => v.etape)).size === 18,
    5000,
    JSON.stringify(vues.filter(v => v.passager === p.id).map(v => v.etape)),
  );
  const heures = Object.fromEntries(
    Array.from({ length: 18 }, (_, i) => [
      i + 1,
      vues.filter(v => v.passager === p.id && v.etape === i + 1).map(v => v.t),
    ]),
  );
  for (let i = 4; i < 18; i++)
    assert.ok(Math.min(...heures[i]) <= Math.max(...heures[i + 1]) + 5, `étape ${i} avant ${i + 1}`);
  await ok('/api/chauffeur/position', { ...A, cap: 10, course: k.id }, c.j);
  await attendre(() => p.ev.find(e => e.type === 'position'), 5000, 'position');
  await ok(`/api/courses/${k.id}/arrivee`, {}, c.j);
  await statut(p, 'arrivee');
  assert.equal((await api(`/api/courses/${k.id}/depart`, { code: '0000' }, c.j)).s, 422);
  await ok(`/api/courses/${k.id}/depart`, { code: ac.course.code }, c.j);
  await statut(p, 'en_route');
  await ok(`/api/courses/${k.id}/fin`, {}, c.j);
  assert.match((await statut(p, 'terminee')).course.recu, /^SIMULE-/);
  await ok(`/api/courses/${k.id}/note`, { note: 5 }, p.j);
  const g = await ok('/api/chauffeur/etat', undefined, c.j);
  assert.equal(g.gains.courses, 1);
  assert.equal(g.gains.total, k.prix);
  assert.equal(g.note, 5);
});
test('40 demandes en même temps, 15 chauffeurs : aucun chauffeur pris deux fois', async () => {
  const cs = await Promise.all(Array.from({ length: 15 }, (_, i) => chauffeur({ port: 8091 + (i % 2) })));
  const ps = await Promise.all(Array.from({ length: 40 }, () => passager()));
  const ks = await Promise.all(ps.map(p => commander(p)));
  const prises = () => ps.filter(p => p.ev.some(e => e.course?.statut === 'acceptee')).length;
  await attendre(
    async () => {
      if (prises() < 15) await Promise.all(cs.filter(c => !(c.reponse?.s === 200)).map(c => c.ping()));
      return prises() >= 15;
    },
    60000,
    'acceptations',
  );
  await pause(1500);
  assert.equal(prises(), 15);
  const etats = await Promise.all(cs.map(c => ok('/api/chauffeur/etat', undefined, c.j)));
  const idc = etats.map(e => e.course?.id);
  assert.equal(new Set(idc).size, 15);
  assert.ok(idc.every(Boolean));
  await Promise.all(ps.map((p, i) => api(`/api/courses/${ks[i].id}/annuler`, {}, p.j)));
});
test('refus : le chauffeur suivant reçoit l’offre tout de suite', async () => {
  const proche = await chauffeur({ agir: 'refuser' });
  const loin = await chauffeur({ lieu: { lng: 15.275, lat: -4.268 } });
  const p = await passager();
  const t = Date.now();
  await commander(p);
  await statut(p, 'acceptee');
  assert.equal(proche.offres.length, 1);
  await attendre(() => loin.reponse, 5000, 'réponse du chauffeur');
  assert.equal(loin.reponse.s, 200);
  assert.ok(Date.now() - t < 5000);
});
test('silence : l’offre expire puis part ailleurs, et l’ancienne est rejetée', async t => {
  const muet = await chauffeur({ agir: null });
  const p = await passager();
  await commander(p);
  await attendre(() => muet.offres[0], 5000, 'offre');
  const autre = await chauffeur({ lieu: { lng: 15.275, lat: -4.268 } });
  const b = setInterval(autre.ping, 4000);
  t.after(() => clearInterval(b));
  await attendre(() => p.ev.find(e => e.course?.statut === 'acceptee'), 22000, 'relance');
  const m = muet.offres[0];
  assert.equal((await api(`/api/courses/${m.course}/accepter`, { offre: m.offre }, muet.j)).s, 410);
});
test('demande renvoyée trois fois (réseau coupé) : une seule course', async () => {
  const p = await passager();
  const e = await ok('/api/estimations', { depart: A, arrivee: B }, p.j);
  const c = { estimation: e.id, vehicule: 'hop', paiement: 'airtel' };
  const r = await Promise.all([1, 2, 3].map(() => ok('/api/courses', c, p.j)));
  assert.equal(new Set(r.map(x => x.id)).size, 1);
  const e2 = await ok('/api/estimations', { depart: B, arrivee: A }, p.j);
  assert.equal((await api('/api/courses', { ...c, estimation: e2.id }, p.j)).s, 409);
  await ok(`/api/courses/${r[0].id}/annuler`, {}, p.j);
});
test('annulation : le chauffeur est prévenu et redevient libre', async () => {
  const c = await chauffeur();
  const p = await passager();
  const k = await commander(p);
  await statut(p, 'acceptee');
  await ok(`/api/courses/${k.id}/annuler`, {}, p.j);
  await attendre(() => c.messages.find(m => m.type === 'annulee'), 5000, 'message');
  await c.ping();
  const p2 = await passager();
  await commander(p2);
  await statut(p2, 'acceptee');
  assert.equal(c.offres.length, 2);
});
test('droits et limites : rôles, zones, jetons', async () => {
  const p = await passager();
  const q = await passager();
  const k = await commander(p);
  assert.equal((await api(`/api/courses/${k.id}/annuler`, {}, q.j)).s, 409);
  assert.equal((await api('/api/chauffeur/etat', undefined, p.j)).s, 403);
  assert.equal((await api('/api/passager/etat')).s, 401);
  assert.equal((await api('/api/passager/etat', undefined, p.j.slice(0, -2) + 'xx')).s, 401);
  assert.equal(
    (await api('/api/estimations', { depart: A, arrivee: P }, q.j)).s,
    422,
    'pas de course entre les deux villes',
  );
  assert.equal(
    (await api('/api/connexion/code', { telephone: '+243812345678' })).s,
    422,
    'numéro de RDC refusé',
  );
  await ok(`/api/courses/${k.id}/annuler`, {}, p.j);
});
test('Pointe-Noire fonctionne et reste séparée de Brazzaville', async () => {
  const bz = await chauffeur();
  const pn = await chauffeur({ ville: 'pointe-noire', lieu: P });
  const p = await passager('pointe-noire');
  await commander(p, P, Q);
  await statut(p, 'acceptee');
  await attendre(() => pn.reponse, 5000, 'réponse du chauffeur');
  assert.equal(pn.reponse.s, 200);
  assert.equal(bz.offres.length, 0);
  const l = await ok('/api/lieux?q=grand%20marche', undefined, p.j);
  assert.ok(l.lieux.length);
});
test('recherche : les rues sont trouvées, accents et majuscules ignorés', async () => {
  const p = await passager();
  const r = await ok('/api/lieux?q=avenue%20independance', undefined, p.j);
  assert.equal(r.lieux[0].nom, "Avenue de l'Indépendance");
  assert.equal(r.lieux[0].genre, 'Rue');
  const b = await ok('/api/lieux?q=bd%20sassou', undefined, p.j);
  assert.match(b.lieux[0].nom, /^Boulevard/);
  const m = await ok('/api/lieux?q=marche%20moungali', undefined, p.j);
  assert.equal(m.lieux[0].genre, 'Marché');
});
