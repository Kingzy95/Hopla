// État du passager : où il en est, sa course, et les ordres envoyés au serveur.
import { create } from 'zustand';
import { confirmer } from '../commun/dialogue';
import { FLUX_PASSAGER, message, Probleme } from '../commun/serveur';
import { ouvrirFlux } from '../commun/flux';
import { dansVille, maPosition } from '../commun/geo';
import { memoireSimple } from '../commun/memoire';
import { chargerMessages, recevoirMessage, viderMessages } from '../commun/messages';
import { appelDe, sortir, useSession } from '../commun/session';
import type { Coord, CoursePassager, Estimation, Lieu, Paiement, Vehicule } from '../commun/types';

export type Champ = 'depart' | 'arrivee' | 'maison' | 'travail';
type Adresses = { maison: Lieu | null; travail: Lieu | null; recents: Lieu[] };
type Etat = {
  ecran: 'accueil' | 'recherche' | 'pointer' | 'choix' | 'paiement';
  champ: Champ;
  depart: Lieu | null;
  arrivee: Lieu | null;
  /** Lieu touché sur la carte, pas encore confirmé. */
  pointe: Lieu | null;
  horsVille: boolean;
  estimation: Estimation | null;
  vehicule: Vehicule;
  paiement: Paiement;
  course: CoursePassager | null;
  historique: CoursePassager[];
  voiture: { p: Coord; cap: number } | null;
  adresses: Adresses;
  erreur: string;
  /** Le prix est en cours de calcul. */
  calcul: boolean;
  recentrer: number;
};
const DEPART: Etat = {
  ecran: 'accueil',
  champ: 'arrivee',
  depart: null,
  arrivee: null,
  pointe: null,
  horsVille: false,
  estimation: null,
  vehicule: 'hop',
  paiement: 'especes',
  course: null,
  historique: [],
  voiture: null,
  adresses: { maison: null, travail: null, recents: [] },
  erreur: '',
  calcul: false,
  recentrer: 0,
};
export const usePassager = create<Etat>(() => DEPART);
const lire = usePassager.getState;
const poser = usePassager.setState;
const appel = <T>(chemin: string, corps?: object, insister?: boolean) =>
  appelDe<T>('passager', chemin, corps, insister);

export const FINIS = ['terminee', 'annulee', 'sans_chauffeur'];
const memoirePaiement = memoireSimple<Paiement>('hopla.paiement');
/** Les adresses dépendent du compte et de la ville. */
const memoireAdresses = () => {
  const u = useSession.getState().comptes.passager?.utilisateur;
  return memoireSimple<Adresses>(`hopla.adresses.${u?.id}.${u?.ville}`);
};

export const recentrer = () => poser(s => ({ recentrer: s.recentrer + 1 }));
export const aller = (ecran: Etat['ecran'], plus: Partial<Etat> = {}) =>
  poser({ ecran, erreur: '', pointe: null, ...plus });
export const annulerTrajet = () =>
  poser({ ecran: 'accueil', arrivee: null, estimation: null, pointe: null, erreur: '' });

/** Place le départ sur la position du téléphone, ou au centre-ville quand elle est ailleurs. */
export async function localiser() {
  const { config, comptes } = useSession.getState();
  const ville = comptes.passager?.utilisateur.ville;
  if (!config || !ville) return;
  const p = await maPosition();
  if (useSession.getState().comptes.passager?.utilisateur.ville !== ville) return;
  const ici = !!p && dansVille(config, ville, p);
  const [lng, lat] = ici ? p : config.villes[ville].centre;
  try {
    const depart = await appel<Lieu>(`/api/lieux/proche?p=${lng},${lat}`);
    poser(s => ({ depart, horsVille: !ici, recentrer: s.recentrer + 1 }));
  } catch (e) {
    poser({ erreur: message(e) });
  }
}

export const chercher = (q: string) =>
  appel<{ lieux: (Lieu & { genre: string; quartier: string })[] }>(`/api/lieux?q=${encodeURIComponent(q)}`);
export async function toucher([lng, lat]: Coord) {
  if (lire().ecran !== 'pointer') return;
  try {
    poser({ pointe: await appel<Lieu>(`/api/lieux/proche?p=${lng},${lat}`), erreur: '' });
  } catch (e) {
    poser({ erreur: message(e) });
  }
}
/** Enregistre le lieu pour le champ en cours, puis passe à la suite. */
export async function choisirLieu(l: Lieu) {
  const lieu = { nom: l.nom, lng: l.lng, lat: l.lat };
  const { champ, adresses } = lire();
  if (champ === 'maison' || champ === 'travail') {
    const n = { ...adresses, [champ]: lieu };
    poser({ adresses: n, ecran: 'accueil', champ: 'arrivee', pointe: null, erreur: '' });
    void memoireAdresses().ecrire(n);
    return;
  }
  poser({ [champ]: lieu, pointe: null, erreur: '' } as Partial<Etat>);
  const s = lire();
  if (!s.depart) return poser({ ecran: 'recherche', champ: 'depart' });
  if (!s.arrivee) return poser({ ecran: 'recherche', champ: 'arrivee' });
  await estimer();
}
async function estimer() {
  const { depart, arrivee, adresses } = lire();
  poser({ calcul: true });
  try {
    const estimation = await appel<Estimation>('/api/estimations', { depart, arrivee }, true);
    const connu = (l: Lieu) =>
      [adresses.maison?.nom, adresses.travail?.nom, arrivee!.nom].includes(l.nom) ? [] : [l];
    const n = { ...adresses, recents: [arrivee!, ...adresses.recents.flatMap(connu)].slice(0, 5) };
    poser(s => ({ estimation, ecran: 'choix', adresses: n, erreur: '', recentrer: s.recentrer + 1 }));
    void memoireAdresses().ecrire(n);
  } catch (e) {
    poser({ estimation: null, ecran: 'recherche', champ: 'arrivee', erreur: message(e) });
  } finally {
    poser({ calcul: false });
  }
}
export function choisirPaiement(paiement: Paiement) {
  poser({ paiement, ecran: 'choix' });
  void memoirePaiement.ecrire(paiement);
}

/** Ignore tout ce qui est plus vieux que ce qu'on affiche déjà. */
function maj(c: CoursePassager) {
  const a = lire().course;
  if (a?.id === c.id && c.version <= a.version) return;
  if (a?.id !== c.id && (c.statut === 'annulee' || (a && FINIS.includes(c.statut)))) return;
  if (a?.id !== c.id) viderMessages();
  if (c.statut === 'annulee') {
    viderMessages();
    const { estimation, arrivee } = lire();
    poser(s => ({
      course: null,
      voiture: null,
      estimation: null,
      ecran: 'accueil',
      recentrer: s.recentrer + 1,
    }));
    // Un prix ne sert qu'à une course : il en faut un nouveau pour commander encore.
    if (estimation && arrivee) void estimer();
    return;
  }
  poser(s => ({
    course: c,
    voiture: ['acceptee', 'arrivee', 'en_route'].includes(c.statut) ? s.voiture : null,
    recentrer: s.recentrer + (a?.statut === c.statut ? 0 : 1),
  }));
}
export async function synchroniser() {
  try {
    const e = await appel<{ course: CoursePassager | null; historique: CoursePassager[] }>(
      '/api/passager/etat',
    );
    poser({ historique: e.historique });
    const a = lire().course;
    if (e.course) {
      maj(e.course);
      if (e.course.chauffeur) void chargerMessages('passager', e.course.id).catch(() => {});
    } else if (a && !FINIS.includes(a.statut)) {
      const finie = e.historique.find(h => h.id === a.id);
      if (finie) maj(finie);
      else poser({ course: null, voiture: null, ecran: 'accueil' });
    }
  } catch (e) {
    poser({ erreur: message(e) });
  }
}
export async function commander() {
  const { estimation, vehicule, paiement } = lire();
  if (!estimation) return;
  poser({ erreur: '' });
  try {
    maj(await appel<CoursePassager>('/api/courses', { estimation: estimation.id, vehicule, paiement }, true));
  } catch (e) {
    if (e instanceof Probleme && e.code === 'prix_expire') await estimer();
    else if (e instanceof Probleme && e.code === 'deja_en_course') await synchroniser();
    poser({ erreur: message(e) });
  }
}
async function ordre(action: 'annuler' | 'a-bord') {
  const c = lire().course;
  if (!c) return;
  poser({ erreur: '' });
  try {
    maj(await appel<CoursePassager>(`/api/courses/${c.id}/${action}`, {}, true));
  } catch (e) {
    if (e instanceof Probleme && e.code === 'etat') await synchroniser();
    else poser({ erreur: message(e) });
  }
}
export const monterABord = () => ordre('a-bord');
export function annulerCourse() {
  const c = lire().course;
  if (!c || c.statut === 'recherche') return ordre('annuler');
  confirmer(
    'Annuler la course ?',
    `${c.chauffeur?.nom ?? 'Le chauffeur'} est déjà en chemin.`,
    'Annuler la course',
    () => {
      void ordre('annuler');
    },
  );
}
/** Ferme l'écran de fin, et enregistre la note si elle est donnée. */
export async function terminer(note: number) {
  const c = lire().course;
  if (!c) return;
  if (note) {
    try {
      await appel(`/api/courses/${c.id}/note`, { note }, true);
    } catch (e) {
      return poser({ erreur: message(e) });
    }
  }
  viderMessages();
  poser({ course: null, voiture: null });
  annulerTrajet();
  void synchroniser();
  void localiser();
}
/** Après une recherche sans résultat, revient au choix du véhicule avec un prix à jour. */
export async function reessayer() {
  const c = lire().course;
  if (!c) return;
  poser({ course: null, depart: c.depart, arrivee: c.arrivee });
  await estimer();
}
export function fermerCourse() {
  poser({ course: null, voiture: null });
  annulerTrajet();
}

/** Branche l'app sur le compte passager. Rend de quoi tout couper. */
export function suivre(jeton: string): () => void {
  poser({ ...DEPART });
  void memoirePaiement.lire().then(p => p && poser({ paiement: p }));
  void memoireAdresses()
    .lire()
    .then(a => a && poser({ adresses: a }));
  void localiser();
  const couper = ouvrirFlux(FLUX_PASSAGER, jeton, {
    pret: synchroniser,
    refuse: () => sortir('passager'),
    recu: m => {
      if (m.type === 'course') maj(m.course);
      if (m.type === 'position' && m.course === lire().course?.id)
        poser({ voiture: { p: [m.lng, m.lat], cap: m.cap } });
      if (m.type === 'message') recevoirMessage('passager', m.course, m.message);
    },
  });
  return () => {
    couper();
    viderMessages();
  };
}
