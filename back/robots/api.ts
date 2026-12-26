// Appels à la passerelle, comme un vrai téléphone.

import { env } from '../commun/environnement.ts';

const API = env('PASSERELLE_URL');

export async function api(chemin: string, corps?: object, jeton?: string): Promise<any> {
  const r = await fetch(API + chemin, {
    method: corps ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
    ...(corps ? { body: JSON.stringify(corps) } : {}),
    signal: AbortSignal.timeout(8000),
  });
  const j: any = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.message), { code: j.erreur });
  return j;
}
