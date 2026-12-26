// Connexion à PostgreSQL. Chaque service crée ses propres tables, et n'écrit que dans celles-là.
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { patienter } from './cycle-de-vie.ts';
import { env } from './environnement.ts';

export async function ouvrirBase(schema: URL, max: number): Promise<pg.Pool> {
  const bd = new pg.Pool({ connectionString: env('BASE'), max });
  bd.on('error', e => console.error('base', e.message));
  // Réessaie aussi tant que les tables d'un autre service, citées par celles-ci, n'existent pas encore.
  await patienter('Base', async () => {
    const c = await bd.connect();
    try {
      await c.query('SELECT pg_advisory_lock(7)');
      await c.query(readFileSync(schema, 'utf8'));
    } finally {
      await c.query('SELECT pg_advisory_unlock(7)').catch(() => {});
      c.release();
    }
  });
  return bd;
}

/** Plusieurs écritures qui réussissent ou échouent ensemble. */
export async function enTransaction<T>(bd: pg.Pool, f: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await bd.connect();
  try {
    await c.query('BEGIN');
    const r = await f(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
