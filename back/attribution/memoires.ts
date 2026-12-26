// Cache des positions et verrous distribués (deux Redis séparés).
import { Redis } from 'ioredis';
import { env } from '../commun/environnement.ts';

export const positions = new Redis(env('CACHE_POSITIONS'));
export const verrous = new Redis(env('VERROUS'));
for (const r of [positions, verrous]) r.on('error', e => console.error('redis', e.message));
export const cleGeo = (ville: string, vehicule: string) => `chauffeurs:${ville}:${vehicule}`;
// Ne libère que son propre verrou, jamais celui d'une autre course.
const LIBERER = `if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) end return 0`;

export const liberer = (chauffeur: string, course: string) =>
  verrous.eval(LIBERER, 1, `verrou:${chauffeur}`, course);
