// État du chauffeur : en ligne ou non, offre, course, solde, et position envoyée au serveur.
import * as Location from 'expo-location';
import { create } from 'zustand';
import { confirmer } from '../commun/dialogue';
import { ouvrirFlux } from '../commun/flux';
import { capVers, dansVille, decoder, maPosition, metres } from '../commun/geo';
import { chargerMessages, recevoirMessage, viderMessages } from '../commun/messages';
import { fluxChauffeur, message, Probleme } from '../commun/serveur';
import { appelDe, sortir, useSession } from '../commun/session';
import type { Coord, CourseChauffeur, Mouvement, Offre, Operateur, Piece } from '../commun/types';

type Position = { p: Coord; cap: number };
type Etat = {
  charge: boolean;
  statut: 'attente' | 'valide' | 'bloque';
  pieces: Piece[];
  enLigne: boolean;
  /** Voiture pilotée par l'app, pour essayer loin du Congo. */
  simulee: boolean;
  position: Position | null;
  offre: (Offre & { fin: number }) | null;
  course: CourseChauffeur | null;
  /** Course qui vient de se terminer, tant que l'écran de fin est affiché. */
  finie: CourseChauffeur | null;
  /** Trajet jusqu'au client. */
  approche: string;
  gains: { courses: number; net: number };
  note: number | null;
  solde: number;
  mouvements: Mouvement[];
  historique: CourseChauffeur[];
  erreur: string;
  recentrer: number;
};
const DEPART: Etat = {
  charge: false,
  statut: 'attente',
  pieces: [],
  enLigne: false,
  simulee: false,
  position: null,
  offre: null,
  course: null,
  finie: null,
  approche: '',
  gains: { courses: 0, net: 0 },
  note: null,
  solde: 0,
  mouvements: [],
  historique: [],
  erreur: '',
  recentrer: 0,
};
export const useChauffeur = create<Etat>(() => DEPART);
const lire = useChauffeur.getState;
const poser = useChauffeur.setState;
const appel = <T>(chemin: string, corps?: object, insister?: boolean) =>
  appelDe<T>('chauffeur', chemin, corps, insister);
export const recentrer = () => poser(s => ({ recentrer: s.recentrer + 1 }));

// ---------- Position
let envoiEnCours = false;
async function envoyer() {
  const { position, enLigne, course, finie } = lire();
  if (!position || envoiEnCours) return;
  envoiEnCours = true;
  const [lng, lat] = position.p;
  try {
    await appel('/api/chauffeur/position', {
      lng,
      lat,
      cap: position.cap,
      disponible: enLigne && !course && !finie,
      ...(course ? { course: course.id } : {}),
    });
  } catch (e) {
    // Réseau coupé : le prochain envoi suffit. Le reste concerne le chauffeur.
    if (e instanceof Probleme && e.code !== 'reseau' && lire().enLigne) {
      poser({ enLigne: !!course, erreur: e.message });
      if (e.code === 'attente' || e.code === 'bloque') void synchroniser();
    }
  } finally {
    envoiEnCours = false;
  }
}
/** Vrai GPS si le téléphone est dans la ville, sinon voiture d'essai au centre. */
async function localiser(): Promise<boolean> {
  const { config, comptes } = useSession.getState();
  const ville = comptes.chauffeur?.utilisateur.ville;
  if (!config || !ville) return false;
  const p = await maPosition();
  if (p && dansVille(config, ville, p)) {
    poser({ position: { p, cap: 0 }, simulee: false });
    return true;
  }
  if (!config.demo) {
    poser({
      erreur: p ? `Vous êtes hors de ${config.villes[ville].nom}.` : 'Activez la position pour rouler.',
    });
    return false;
  }
  if (!lire().simulee || !lire().position) {
    const [lng, lat] = config.villes[ville].centre;
    poser({ position: { p: [lng + 0.006, lat + 0.004], cap: 0 }, simulee: true });
  }
  return true;
}
let gps: Location.LocationSubscription | null = null;
async function suivreGps() {
  if (gps || lire().simulee) return;
  gps = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 2000 },
    l =>
      poser(s => {
        const p: Coord = [l.coords.longitude, l.coords.latitude];
        const bouge = s.position && metres(s.position.p, p) > 8;
        return { position: { p, cap: bouge ? capVers(s.position!.p, p) : (s.position?.cap ?? 0) } };
      }),
  ).catch(() => null);
}
function arreterGps() {
  gps?.remove();
  gps = null;
}

/** Voiture d'essai : avance seule le long du trajet, huit fois plus vite qu'en vrai. */
let conduite: { cle: string; points: Coord[]; i: number } | null = null;
const PAS = 500;
function conduire() {
  const { simulee, course, approche, position } = lire();
  const trace = course?.statut === 'acceptee' ? approche : course?.statut === 'en_route' ? course.trace : '';
  if (!simulee || !trace || !position) return;
  const cle = `${course!.id}${course!.statut}`;
  if (conduite?.cle !== cle) conduite = { cle, points: decoder(trace), i: 0 };
  let [x, y] = position.p;
  let { cap } = position;
  let reste = 8.5 * 8 * (PAS / 1000);
  while (reste > 0 && conduite.i < conduite.points.length) {
    const b = conduite.points[conduite.i]!;
    const d = metres([x, y], b);
    if (d > 1) cap = capVers([x, y], b);
    if (d <= reste) {
      [x, y] = b;
      conduite.i++;
      reste -= d;
    } else {
      x += ((b[0] - x) * reste) / d;
      y += ((b[1] - y) * reste) / d;
      reste = 0;
    }
  }
  if (x !== position.p[0] || y !== position.p[1]) poser({ position: { p: [x, y], cap } });
}

// ---------- Compte et solde
type Reponse = {
  course: CourseChauffeur | null;
  gains: Etat['gains'];
  note: number | null;
  statut: Etat['statut'];
  solde: number;
  historique: CourseChauffeur[];
};
export async function synchroniser() {
  try {
    const { course, ...e } = await appel<Reponse>('/api/chauffeur/etat');
    const avant = lire().course;
    poser({ ...e, charge: true, ...(avant && !course ? { course: null, approche: '' } : {}) });
    if (e.statut !== 'valide') {
      const { pieces } = await appel<{ pieces: Piece[] }>('/api/chauffeur/dossier');
      poser({ pieces, enLigne: false });
    }
    if (course) {
      if (!avant || avant.id !== course.id || course.version > avant.version) poser({ course, offre: null });
      void chargerMessages('chauffeur', course.id).catch(() => {});
      if (!lire().position && (await localiser())) void suivreGps();
      if (course.statut === 'acceptee' && !lire().approche) void calculerApproche();
    }
  } catch (e) {
    poser({ erreur: message(e) });
  }
}
export async function envoyerPiece(genre: string) {
  const { pieces } = await appel<{ pieces: Piece[] }>(`/api/chauffeur/pieces/${genre}`, {}, true);
  poser({ pieces });
}
export async function chargerSolde() {
  const { solde, mouvements } = await appel<{ solde: number; mouvements: Mouvement[] }>(
    '/api/chauffeur/solde',
  );
  poser({ solde, mouvements });
}
/** La clé évite de compter deux fois la même demande si le réseau coupe. */
export async function bougerArgent(
  sens: 'recharge' | 'retrait',
  montant: number,
  operateur: Operateur,
  cle: string,
) {
  const r = await appel<{ solde: number; mouvements: Mouvement[] }>(
    `/api/chauffeur/${sens}`,
    { montant, operateur, cle },
    true,
  );
  poser({ solde: r.solde, mouvements: r.mouvements });
}

// ---------- En ligne, offre et course
export async function commencer() {
  poser({ erreur: '' });
  if (!(await localiser())) return;
  poser(s => ({ enLigne: true, recentrer: s.recentrer + 1 }));
  void suivreGps();
  await envoyer();
}
export async function arreter() {
  poser({ enLigne: false, offre: null });
  arreterGps();
  await envoyer();
}
async function calculerApproche() {
  const { course, position } = lire();
  if (!course || !position) return;
  const { depart: d } = course;
  try {
    const r = await appel<{ trace: string }>(
      `/api/itineraire?de=${position.p[0]},${position.p[1]}&a=${d.lng},${d.lat}`,
    );
    if (lire().course?.id === course.id) poser(s => ({ approche: r.trace, recentrer: s.recentrer + 1 }));
  } catch {
    // Le trajet jusqu'au client est une aide : la course continue sans lui.
  }
}
export async function accepter() {
  const o = lire().offre;
  if (!o) return;
  try {
    const course = await appel<CourseChauffeur>(
      `/api/courses/${o.course}/accepter`,
      { offre: o.offre },
      true,
    );
    viderMessages();
    poser(s => ({ course, offre: null, approche: '', erreur: '', recentrer: s.recentrer + 1 }));
    await calculerApproche();
  } catch (e) {
    poser({ offre: null, erreur: message(e) });
  }
}
export async function refuser() {
  const o = lire().offre;
  poser({ offre: null });
  if (o) await appel(`/api/courses/${o.course}/refuser`, { offre: o.offre }).catch(() => {});
  await envoyer();
}
async function etape(action: 'arrivee' | 'depart' | 'fin', corps: object = {}) {
  const c = lire().course;
  if (!c) return;
  poser({ erreur: '' });
  try {
    const course = await appel<CourseChauffeur>(`/api/courses/${c.id}/${action}`, corps, true);
    poser(s =>
      course.statut === 'terminee'
        ? { course: null, finie: course, approche: '', recentrer: s.recentrer + 1 }
        : { course, recentrer: s.recentrer + 1 },
    );
    if (course.statut === 'terminee') {
      viderMessages();
      await synchroniser();
    }
  } catch (e) {
    poser({ erreur: message(e) });
    if (e instanceof Probleme && e.code === 'etat') await synchroniser();
  }
}
export const signalerArrivee = () => etape('arrivee');
export const demarrerCourse = (code: string) => etape('depart', { code });
export const finirCourse = () => etape('fin');
export function abandonner() {
  const c = lire().course;
  if (!c) return;
  confirmer(
    'Abandonner la course ?',
    `Nous chercherons un autre chauffeur pour ${c.passager.nom}.`,
    'Abandonner',
    async () => {
      try {
        await appel(`/api/courses/${c.id}/abandonner`, {}, true);
        fermerCourse('');
      } catch (e) {
        poser({ erreur: message(e) });
      }
    },
  );
}
function fermerCourse(erreur: string) {
  viderMessages();
  poser(s => ({ course: null, approche: '', erreur, recentrer: s.recentrer + 1 }));
  void envoyer();
}
export async function continuer(note: number) {
  const c = lire().finie;
  if (c && note) await appel(`/api/courses/${c.id}/noter-passager`, { note }, true).catch(() => {});
  poser(s => ({ finie: null, recentrer: s.recentrer + 1 }));
  if (lire().enLigne) await envoyer();
}

/** Branche l'app sur le compte chauffeur. Rend de quoi tout couper. */
export function suivre(jeton: string, ports: number[]): () => void {
  poser({ ...DEPART });
  void synchroniser();
  const couper = ouvrirFlux(fluxChauffeur(ports), jeton, {
    pret: () => {
      void synchroniser().then(() => (lire().enLigne ? envoyer() : undefined));
    },
    refuse: raison => {
      if (raison === 'session') return sortir('chauffeur');
      arreterGps();
      poser({ enLigne: false, offre: null, erreur: 'Votre compte est ouvert sur un autre téléphone.' });
    },
    recu: m => {
      const { course, offre, finie, enLigne } = lire();
      if (m.type === 'offre' && !course && !offre && !finie && enLigne)
        poser(s => ({ offre: { ...m, fin: Date.now() + m.duree }, erreur: '', recentrer: s.recentrer + 1 }));
      if (m.type === 'annulee') {
        if (m.course === course?.id) fermerCourse('Le passager a annulé la course.');
        if (m.course === offre?.course) poser({ offre: null });
      }
      if (m.type === 'a_bord' && m.course === course?.id) void synchroniser();
      if (m.type === 'message' && m.course === course?.id) recevoirMessage('chauffeur', m.course, m.message);
    },
  });
  let tours = 0;
  const boucle = setInterval(() => {
    const { offre, course, enLigne } = lire();
    if (offre && Date.now() > offre.fin)
      poser({ offre: null, erreur: 'Temps écoulé : la course est proposée à un autre chauffeur.' });
    conduire();
    // En course, le passager voit la voiture bouger : une position par seconde. Sinon toutes les 4 secondes.
    if (++tours % (course ? 2 : 8) === 0 && (enLigne || course)) void envoyer();
  }, PAS);
  return () => {
    clearInterval(boucle);
    arreterGps();
    couper();
    viderMessages();
    conduite = null;
  };
}
