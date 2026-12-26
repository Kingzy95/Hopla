// Course d'essai complète, commandée par un passager fictif.
import { api } from '../commun/js/api.js';
import { $ } from '../commun/js/dom.js';
import { flux } from '../commun/js/flux.js';
import { dire, effacer, suivre } from './lecture.js';

const pause = ms => new Promise(r => setTimeout(r, ms));
const LIEUX = [
  [15.2842, -4.2702],
  [15.2485, -4.2535],
  [15.2655, -4.25],
  [15.276, -4.26],
  [15.258, -4.268],
  [15.29, -4.256],
];
export async function lancerEssai() {
  const b = $('#essai');
  b.disabled = true;
  effacer();
  let lien;
  try {
    dire('Connexion d’un passager d’essai.');
    const telephone = `04${String((Math.random() * 1e7) | 0).padStart(7, '0')}`;
    const d = await api('/api/connexion/code', { telephone });
    const u = await api('/api/connexion', {
      defi: d.defi,
      code: d.codeDemo,
      role: 'passager',
      prenom: 'Passager',
      nom: 'Essai',
      naissance: '1990-01-01',
      ville: 'brazzaville',
    });
    const o = { jeton: u.jeton };
    suivre(u.utilisateur.id);
    let course;
    let finir;
    const fin = new Promise(r => {
      finir = r;
    });
    const recu = m => {
      if (m.type !== 'course') return;
      course = m.course;
      const n = course.chauffeur?.nom;
      dire(
        {
          recherche: 'On cherche un chauffeur.',
          acceptee: `${n} a accepté et arrive au départ.`,
          arrivee: `${n} est arrivé. Le passager monte.`,
          en_route: `En route avec ${n}.`,
          terminee: 'Course terminée.',
          sans_chauffeur: 'Aucun chauffeur libre. Relancez dans un instant.',
        }[course.statut] ?? '',
      );
      if (course.statut === 'arrivee')
        setTimeout(() => api(`/api/courses/${course.id}/a-bord`, {}, o).catch(() => {}), 1200);
      if (['terminee', 'sans_chauffeur'].includes(course.statut)) finir();
    };
    await new Promise(r => {
      lien = flux(
        [`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/flux`],
        u.jeton,
        recu,
        r,
      );
    });
    await pause(900);
    const i = (Math.random() * LIEUX.length) | 0;
    const P = k => ({
      lng: LIEUX[k % LIEUX.length][0],
      lat: LIEUX[k % LIEUX.length][1],
      nom: 'Point d’essai',
    });
    dire('Demande de prix, puis commande.');
    const e = await api('/api/estimations', { depart: P(i), arrivee: P(i + 2) }, o);
    await pause(900);
    await api(
      '/api/courses',
      { estimation: e.id, vehicule: 'hop', paiement: 'mtn', repere: 'Course d’essai' },
      o,
    );
    dire('Course créée. On cherche un chauffeur.');
    await Promise.race([fin, pause(300000)]);
  } catch (e) {
    dire(e.message);
  } finally {
    lien?.fermer();
    b.disabled = false;
  }
}
