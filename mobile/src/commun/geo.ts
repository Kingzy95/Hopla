// Distances, tracés et position du téléphone.
import * as Location from 'expo-location';
import type { Config, Coord, Lieu, Ville } from './types';

export const metres = (a: Coord, b: Coord) => Math.hypot((a[0] - b[0]) * 111_000, (a[1] - b[1]) * 111_000);
export const coord = (l: Lieu): Coord => [l.lng, l.lat];
export const capVers = (a: Coord, b: Coord) =>
  Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * (180 / Math.PI));

/** Lit un tracé compressé par le service d'itinéraires. */
export function decoder(s: string): Coord[] {
  const out: Coord[] = [];
  let i = 0;
  let x = 0;
  let y = 0;
  const lire = () => {
    let r = 0;
    let d = 0;
    let b;
    do {
      b = s.charCodeAt(i++) - 63;
      r |= (b & 31) << d;
      d += 5;
    } while (b >= 32);
    return r & 1 ? ~(r >> 1) : r >> 1;
  };
  while (i < s.length) {
    y += lire();
    x += lire();
    out.push([x / 1e5, y / 1e5]);
  }
  return out;
}
export type Bornes = [ouest: number, sud: number, est: number, nord: number];
export const bornes = (pts: Coord[]): Bornes | null =>
  pts.length
    ? [
        Math.min(...pts.map(p => p[0])),
        Math.min(...pts.map(p => p[1])),
        Math.max(...pts.map(p => p[0])),
        Math.max(...pts.map(p => p[1])),
      ]
    : null;

export const dansVille = (config: Config, ville: Ville, [lng, lat]: Coord) => {
  const [o, s, e, n] = config.villes[ville].cadre;
  return lng > o && lng < e && lat > s && lat < n;
};
/** Position actuelle, ou rien si elle est refusée ou introuvable. */
export async function maPosition(): Promise<Coord | null> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return null;
    const p =
      (await Location.getLastKnownPositionAsync({ maxAge: 60_000 })) ??
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<null>(r => setTimeout(() => r(null), 8000)),
      ]));
    return p ? [p.coords.longitude, p.coords.latitude] : null;
  } catch {
    return null;
  }
}
