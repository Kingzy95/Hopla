// Coupe des services pendant des courses. Lancer SANS robots, depuis la racine du projet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pause, api, ok, A, B, chauffeur, passager, commander, attendre, statut } from './aides.mjs';
import { execFileSync } from 'node:child_process';
const dc = (...a) => execFileSync('docker', ['compose', ...a], { stdio: 'pipe' }).toString();

test('une instance de courses et une d’attribution tuées net : les demandes aboutissent', async () => {
  const c = await chauffeur();
  const p = await passager();
  const b = setInterval(c.ping, 4000);
  execFileSync('docker', ['kill', 'hopla-courses-1', 'hopla-attribution-1']);
  try {
    const e = await attendre(
      async () => {
        const r = await api('/api/estimations', { depart: A, arrivee: B }, p.j);
        return r.s === 200 && r.j;
      },
      30000,
      'estimation',
    );
    const corps = { estimation: e.id, vehicule: 'hop', paiement: 'especes' };
    await attendre(async () => (await api('/api/courses', corps, p.j)).s === 200, 30000, 'commande');
    await attendre(
      async () => {
        const x = (await api('/api/passager/etat', undefined, p.j)).j.course;
        return x?.statut === 'acceptee';
      },
      40000,
      'acceptation',
    );
    assert.equal(c.offres.length, 1);
  } finally {
    clearInterval(b);
    dc('up', '-d', '--wait', '--no-recreate', 'courses', 'attribution');
    execFileSync('docker', ['start', 'hopla-courses-1', 'hopla-attribution-1']);
  }
});
test('attribution arrêtée : la demande attend dans la file puis part toute seule', async () => {
  const c = await chauffeur();
  const p = await passager();
  const b = setInterval(c.ping, 3000);
  dc('stop', '-t', '2', 'attribution');
  try {
    await commander(p);
    await pause(3000);
    assert.equal(c.offres.length, 0);
  } finally {
    dc('start', 'attribution');
  }
  await attendre(() => c.reponse?.s === 200, 45000, 'reprise');
  clearInterval(b);
});
test('Kafka coupé : l’acceptation est gardée en base et le passager la retrouve', async () => {
  const c = await chauffeur({ agir: null });
  const p = await passager();
  const k = await commander(p);
  await attendre(() => c.offres[0], 8000, 'offre');
  dc('stop', '-t', '5', 'kafka');
  try {
    const o = c.offres[0];
    void api(`/api/courses/${k.id}/accepter`, { offre: o.offre }, c.j);
    await attendre(
      async () => (await ok('/api/passager/etat', undefined, p.j)).course?.statut === 'acceptee',
      20000,
      'base',
    );
  } finally {
    dc('up', '-d', '--wait', 'kafka');
  }
  await attendre(async () => (await api('/api/chauffeur/etat', undefined, c.j)).s === 200, 30000);
  await pause(6000);
  await attendre(
    async () => {
      const r = await api(`/api/courses/${k.id}/arrivee`, {}, c.j);
      return r.s === 200 || r.s === 409;
    },
    30000,
    'arrivée',
  );
  const q = await passager();
  await ok('/api/passager/etat', undefined, q.j);
  await attendre(() => p.ev.some(e => e.course?.statut === 'arrivee'), 40000, 'événements revenus');
});

/** Coupe net toutes les copies d'un service, le temps de `f`. */
async function sans(service, f) {
  dc('kill', service);
  try {
    await f();
  } finally {
    dc('up', '-d', '--wait', '--no-recreate', service);
  }
}
async function jusquAuBout(p, c, k) {
  const { course } = await statut(p, 'acceptee');
  await attendre(() => c.reponse?.s === 200, 5000);
  await ok(`/api/courses/${k.id}/arrivee`, {}, c.j);
  await ok(`/api/courses/${k.id}/depart`, { code: course.code }, c.j);
  await ok(`/api/courses/${k.id}/fin`, {}, c.j);
  await statut(p, 'terminee');
}
test('comptes arrêtés : une course se commande et se termine quand même', async () => {
  const c = await chauffeur();
  const p = await passager();
  await sans('comptes', async () => {
    assert.equal((await api('/api/chauffeur/dossier', undefined, c.j)).s, 503);
    await jusquAuBout(p, c, await commander(p));
  });
});
test('messages arrêtés : une course se commande et se termine quand même', async () => {
  const c = await chauffeur();
  const p = await passager();
  await sans('messages', async () => {
    const k = await commander(p);
    assert.equal((await api(`/api/courses/${k.id}/messages`, undefined, p.j)).s, 503);
    await jusquAuBout(p, c, k);
  });
});
test('courses arrêtées : connexion, lieux et messages marchent, puis la course reprend', async () => {
  const c = await chauffeur();
  const p = await passager();
  const libre = await chauffeur({ agir: null, lieu: { lng: 15.25, lat: -4.25 } });
  const k = await commander(p);
  await statut(p, 'acceptee');
  await attendre(() => c.reponse?.s === 200, 5000);
  for (let i = 0; i < 6; i++) await ok('/api/chauffeur/position', { ...A, disponible: true }, libre.j);
  await sans('courses', async () => {
    await passager();
    assert.ok((await ok('/api/lieux?q=poto', undefined, p.j)).lieux.length);
    await ok(`/api/courses/${k.id}/messages`, { texte: 'Je suis là' }, p.j);
    await attendre(() => c.messages.find(m => m.type === 'message'), 5000, 'message au chauffeur');
    await pause(11000); // les droits gardés par les passerelles ont expiré
    await ok('/api/chauffeur/position', { ...A, disponible: true }, libre.j);
  });
  await attendre(
    async () => (await api(`/api/courses/${k.id}/arrivee`, {}, c.j)).s === 200,
    20000,
    'reprise',
  );
  await api(`/api/courses/${k.id}/annuler`, {}, p.j);
});
test('une passerelle tuée net : aucune demande perdue, la course se termine', async () => {
  const c = await chauffeur();
  const p = await passager();
  const refus = [];
  let n = 0;
  let encore = true;
  const demandes = Promise.all(
    Array.from({ length: 5 }, async () => {
      while (encore) {
        const r = await api('/api/passager/etat', undefined, p.j).catch(e => ({ s: e.message }));
        n++;
        if (r.s !== 200) refus.push(r.s);
        await pause(700);
      }
    }),
  );
  await pause(500);
  execFileSync('docker', ['kill', 'hopla-passerelle-1']);
  try {
    const q = await passager(); // sa connexion en direct passe par la passerelle restante
    await jusquAuBout(q, c, await commander(q));
    await pause(3000);
  } finally {
    encore = false;
    await demandes;
    dc('up', '-d', '--wait', '--no-recreate', 'passerelle');
  }
  assert.ok(n > 20);
  assert.deepEqual(refus, []);
});
