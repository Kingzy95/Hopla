// Tables des courses, des prix et des soldes.
import type { PoolClient } from 'pg';
import { enTransaction, ouvrirBase } from '../commun/base.ts';

export const bd = await ouvrirBase(new URL('./schema.sql', import.meta.url), 15);
export const transaction = <T>(f: (c: PoolClient) => Promise<T>) => enTransaction(bd, f);
