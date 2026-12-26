// Identité, rôle et limite de débit.

import { Erreur } from '../commun/erreur.ts';
import { type Session, verifier } from '../commun/jetons.ts';
import type { Requete } from '../commun/serveur.ts';

/* Limite de débit, par personne ou par adresse */
const seaux = new Map<string, { n: number; t: number }>();
export function limiter(cle: string, max: number, parSeconde: number): void {
  const t = Date.now();
  const s = seaux.get(cle) ?? { n: max, t };
  s.n = Math.min(max, s.n + ((t - s.t) / 1000) * parSeconde);
  s.t = t;
  seaux.set(cle, s);
  if (s.n < 1) throw new Erreur(429, 'trop_vite', 'Trop de demandes. Patientez un instant.');
  s.n--;
}
setInterval(() => {
  const t = Date.now();
  for (const [k, s] of seaux) if (t - s.t > 600_000) seaux.delete(k);
}, 60_000).unref();
export function session(r: Requete, role?: Session['role']): Session {
  const s = verifier<Session>('session', r.brut.headers.authorization?.replace(/^Bearer /, ''));
  if (!s) throw new Erreur(401, 'session', 'Reconnectez-vous.');
  if (role && s.role !== role) throw new Erreur(403, 'role', 'Action réservée.');
  limiter(s.id, 60, 10);
  return s;
}
