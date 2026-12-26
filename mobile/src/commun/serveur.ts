// Adresse de la passerelle et appels.
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** En essai, le serveur tourne sur le même ordinateur qu'Expo : on reprend son adresse. */
const hote =
  Platform.OS === 'web'
    ? window.location.hostname
    : (Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost');
export const API = process.env.EXPO_PUBLIC_SERVEUR ?? `http://${hote}:8080`;
export const FLUX_PASSAGER = [`${API.replace(/^http/, 'ws')}/api/flux`];
export const fluxChauffeur = (ports: number[]) =>
  ports.map(p => `${API.replace(/^http/, 'ws').replace(/:\d+$/, '')}:${p}`);

export class Probleme extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}
export const message = (e: unknown) =>
  e instanceof Probleme ? e.message : 'Problème de notre côté. Réessayez.';

const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
type Options = { jeton?: string; insister?: boolean };

/** `insister` : seulement pour les demandes qu'on peut renvoyer sans risque. */
export async function appeler<T>(chemin: string, corps?: object, options: Options = {}): Promise<T> {
  const { jeton, insister = corps === undefined } = options;
  for (let i = 0; ; i++) {
    const coupe = new AbortController();
    const minuterie = setTimeout(() => coupe.abort(), 12_000);
    let r: Response | null;
    try {
      r = await fetch(API + chemin, {
        method: corps === undefined ? 'GET' : 'POST',
        headers: {
          'content-type': 'application/json',
          ...(jeton ? { authorization: `Bearer ${jeton}` } : {}),
        },
        body: corps === undefined ? undefined : JSON.stringify(corps),
        signal: coupe.signal,
      });
    } catch {
      r = null;
    } finally {
      clearTimeout(minuterie);
    }
    if (r && r.status !== 503) {
      const j = await r.json().catch(() => ({}));
      if (r.ok) return j as T;
      throw new Probleme(j.erreur ?? 'interne', j.message ?? 'Problème de notre côté. Réessayez.');
    }
    if (!insister || i >= 3) throw new Probleme('reseau', 'Pas de réseau. Vérifiez votre connexion.');
    await pause(600 * 2 ** i);
  }
}
