// Mémoire commune à toutes les passerelles : sans elle, chacune aurait ses propres limites de connexion.
import { Redis } from 'ioredis';
import { env } from '../commun/environnement.ts';
import { Erreur } from '../commun/erreur.ts';
import type { Requete } from '../commun/serveur.ts';

export const partage = new Redis(env('VERROUS'), { maxRetriesPerRequest: 1, commandTimeout: 2000 });
partage.on('error', e => console.error('redis', e.message));

/** Sans mémoire commune, les essais ne sont plus comptés : on refuse plutôt que de laisser passer. */
const ouRefuser = <T>(p: Promise<T>): Promise<T> =>
  p.catch(e => {
    console.error('partage', e.message);
    throw new Erreur(503, 'indisponible', 'Service momentanément indisponible. Réessayez.');
  });

// Une réserve de demandes qui se remplit avec le temps.
const RESERVE = `
local max, vitesse, t = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local s = redis.call('hmget', KEYS[1], 'n', 't')
local n = math.min(max, (tonumber(s[1]) or max) + math.max(0, t - (tonumber(s[2]) or t)) / 1000 * vitesse)
local permis = n >= 1 and 1 or 0
redis.call('hset', KEYS[1], 'n', tostring(n - permis), 't', t)
redis.call('pexpire', KEYS[1], math.ceil(max / vitesse * 1000))
return permis`;
export async function limiterPartout(cle: string, max: number, parSeconde: number): Promise<void> {
  if (!(await ouRefuser(partage.eval(RESERVE, 1, `limite:${cle}`, max, parSeconde, Date.now()))))
    throw new Erreur(429, 'trop_vite', 'Trop de demandes. Patientez un instant.');
}

/** Nombre d'essais déjà faits avec ce code, celui-ci compris. */
export async function compterEssai(code: string, expire: number): Promise<number> {
  const r = await ouRefuser(
    partage.multi().incr(`essais:${code}`).pexpireat(`essais:${code}`, expire).exec() as Promise<any[]>,
  );
  return r[0][1];
}
/** Vrai une seule fois par code : il ne ressert jamais, même sur une autre passerelle. */
export const utiliserCode = async (code: string, expire: number): Promise<boolean> =>
  (await ouRefuser(partage.set(`utilise:${code}`, 1, 'PXAT', expire, 'NX'))) === 'OK';

/** Adresse du client : la passerelle n'est joignable que par l'entrée, qui l'indique. */
export const adresse = (r: Requete): string =>
  String(r.brut.headers['x-forwarded-for'] ?? r.brut.socket.remoteAddress)
    .split(',')
    .at(-1)!
    .trim();
