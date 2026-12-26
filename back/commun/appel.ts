// Appel d'un service à un autre.
import { Erreur } from './erreur.ts';

export async function appel<T = any>(url: string, corps?: unknown, delai = 5000): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      signal: AbortSignal.timeout(delai),
      ...(corps === undefined
        ? {}
        : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) }),
    });
  } catch {
    throw new Erreur(503, 'indisponible', 'Service momentanément indisponible. Réessayez.');
  }
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok)
    throw new Erreur(r.status, j.erreur ?? 'amont', j.message ?? 'Service momentanément indisponible.');
  return j as T;
}
