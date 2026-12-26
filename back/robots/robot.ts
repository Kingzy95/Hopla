// Un chauffeur robot : il se connecte, répond aux offres et conduit.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { WebSocket } from 'ws';
import { env } from '../commun/environnement.ts';
import { type IdVille, VILLES } from '../commun/villes.ts';
import { api } from './api.ts';
import { NOMS, PARC } from './parc.ts';
import { decoder } from './trajet.ts';

const FLUX = env('FLUX_CHAUFFEUR');
const VITESSE = Number(env('ROBOTS_VITESSE', '8'));
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function robot(ville: IdVille, n: number): Promise<void> {
  const [vehicule, modele] = PARC[n % PARC.length]!;
  const v = ville === 'brazzaville' ? 0 : 1;
  const telephone = `0400${v}${String(n).padStart(4, '0')}`;
  const { defi, codeDemo } = await api('/api/connexion/code', { telephone, role: 'chauffeur' });
  const { jeton } = await api('/api/connexion', {
    defi,
    code: codeDemo,
    role: 'chauffeur',
    prenom: NOMS[(n + v * 5) % NOMS.length],
    nom: 'Robot',
    naissance: '1990-01-01',
    ville,
    vehicule,
    modele,
    plaque: `DEMO ${v}${String(n).padStart(2, '0')}`,
    robot: true,
  });
  /** Comme un vrai chauffeur, il recharge quand son solde baisse. */
  const recharger = (solde: number) =>
    solde < 5000 &&
    api('/api/chauffeur/recharge', { montant: 10_000, operateur: 'mtn', cle: randomUUID() }, jeton).catch(
      () => {},
    );
  const lieux = (JSON.parse(readFileSync(`/donnees/villes/${ville}.lieux.json`, 'utf8')) as any[]).filter(
    l => Math.hypot(l.c[0] - VILLES[ville].centre[0], l.c[1] - VILLES[ville].centre[1]) < 0.035,
  );
  let [lng, lat] = lieux[(Math.random() * lieux.length) | 0].c as [number, number];
  let cap = 0;
  const etat = await api('/api/chauffeur/etat', undefined, jeton);
  let course: any = etat.course;
  await recharger(etat.solde);
  let stop = '';
  let reveil = () => {};
  const position = () =>
    api(
      '/api/chauffeur/position',
      { lng, lat, cap, disponible: !course, ...(course ? { course: course.id } : {}) },
      jeton,
    ).catch(() => {});
  const suivre = async (trace: string, continuer: () => boolean) => {
    const p = decoder(trace);
    let i = 0;
    let dernier = 0;
    while (i < p.length - 1 && continuer()) {
      let reste = 8.5 * VITESSE * 0.25; // mètres parcourus en 250 ms, à 30 km/h accélérés
      while (reste > 0 && i < p.length - 1) {
        const b = p[i + 1]!;
        const dx = (b[0] - lng) * 111_000;
        const dy = (b[1] - lat) * 111_000;
        const d = Math.hypot(dx, dy);
        if (d > 1) cap = Math.round(Math.atan2(dx, dy) * 57.3);
        if (d <= reste) {
          [lng, lat] = b;
          i++;
          reste -= d;
        } else {
          lng += ((b[0] - lng) * reste) / d;
          lat += ((b[1] - lat) * reste) / d;
          reste = 0;
        }
      }
      if (Date.now() - dernier > 700) {
        dernier = Date.now();
        void position();
      }
      await pause(250);
    }
    await position();
  };
  const rouler = async () => {
    try {
      while (course && !stop) {
        if (course.statut === 'acceptee') {
          const it = await api(
            `/api/itineraire?de=${lng},${lat}&a=${course.depart.lng},${course.depart.lat}`,
            undefined,
            jeton,
          );
          await suivre(it.trace, () => !stop);
          if (!stop) course = await api(`/api/courses/${course.id}/arrivee`, {}, jeton);
        } else if (course.statut === 'arrivee') {
          const limite = setTimeout(() => {
            stop = 'attente';
            reveil();
          }, 300_000);
          await new Promise<void>(r => {
            reveil = r;
            if (stop || course.statut !== 'arrivee') r();
          });
          clearTimeout(limite);
          if (stop === 'attente') await api(`/api/courses/${course.id}/abandonner`, {}, jeton);
        } else if (course.statut === 'en_route') {
          await suivre(course.trace, () => !stop);
          if (!stop) await api(`/api/courses/${course.id}/fin`, {}, jeton);
          break;
        } else break;
      }
    } catch (e: any) {
      console.log('robot', n, e.message);
    }
    const fin = await api('/api/chauffeur/etat', undefined, jeton).catch(() => ({}));
    course = fin.course ?? null;
    if (!course) await recharger(fin.solde);
    stop = '';
    if (course) {
      await pause(2000);
      void rouler();
    }
  };
  const brancher = () => {
    const ws = new WebSocket(FLUX);
    ws.on('open', () => ws.send(JSON.stringify({ jeton })));
    ws.on('error', () => {});
    ws.on('close', () => setTimeout(brancher, 2000));
    ws.on('message', async m => {
      const j = JSON.parse(m.toString());
      if (j.type === 'a_bord' && course?.id === j.course) {
        course.statut = 'en_route';
        reveil();
      }
      if (j.type === 'message' && course?.id === j.course)
        await api(`/api/courses/${j.course}/messages`, { texte: 'Bien reçu, j’arrive.' }, jeton).catch(
          () => {},
        );
      if (j.type === 'annulee' && course?.id === j.course) {
        stop = 'annulee';
        reveil();
      }
      if (j.type === 'offre' && !course) {
        await pause(1500 + Math.random() * 2500);
        if (course) return;
        const refuse = Math.random() < 0.12;
        try {
          const c = await api(
            `/api/courses/${j.course}/${refuse ? 'refuser' : 'accepter'}`,
            { offre: j.offre },
            jeton,
          );
          if (!refuse) {
            course = c;
            void rouler();
          }
        } catch (e: any) {
          console.log('robot', n, e.message);
        }
      }
    });
  };
  brancher();
  setInterval(() => {
    if (!course) void position();
  }, 4000);
  await position();
  if (course) void rouler();
}
