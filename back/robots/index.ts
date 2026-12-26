// Chauffeurs robots pour tester seul. Ils passent par la même porte que les vrais téléphones.

import { patienter } from '../commun/cycle-de-vie.ts';
import { env } from '../commun/environnement.ts';
import { type IdVille, VILLES } from '../commun/villes.ts';
import { api } from './api.ts';
import { robot } from './robot.ts';

const PAR_VILLE = Number(env('ROBOTS_PAR_VILLE', '10'));

await patienter('Passerelle', () => api('/api/config'));
for (const v of Object.keys(VILLES) as IdVille[])
  for (let n = 0; n < PAR_VILLE; n++) await robot(v, n).catch(e => console.error('robot', n, e.message));
console.log('robots en ligne');
