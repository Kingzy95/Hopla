// Jetons signés : sessions, codes de connexion et offres.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './environnement.ts';
import type { IdVehicule } from './tarifs.ts';
import type { IdVille } from './villes.ts';

type Usage = 'session' | 'defi' | 'inscription' | 'offre';
const secret = env('SECRET');
const signature = (usage: string, corps: string) =>
  createHmac('sha256', secret).update(`${usage}.${corps}`).digest('base64url');
/** Chaque jeton est lié à un usage : une offre ne peut pas servir de session. */
export function signer(usage: Usage, charge: object, dureeMs: number): string {
  const corps = Buffer.from(JSON.stringify({ ...charge, exp: Date.now() + dureeMs })).toString('base64url');
  return `${corps}.${signature(usage, corps)}`;
}
export function verifier<T>(usage: Usage, jeton: unknown): (T & { exp: number }) | null {
  if (typeof jeton !== 'string') return null;
  const [corps, sig, reste] = jeton.split('.');
  if (!corps || !sig || reste !== undefined) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(signature(usage, corps));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const c = JSON.parse(Buffer.from(corps, 'base64url').toString());
  return c.exp > Date.now() ? c : null;
}
export type Session = { id: string; role: 'passager' | 'chauffeur'; ville: IdVille; vehicule?: IdVehicule };
export type Offre = { course: string; passager: string; chauffeur: string };
