// Traces des 18 étapes, affichées par la page du schéma.
import { hostname } from 'node:os';
const url = process.env.TRACE_URL;
/** Observation seulement : jamais bloquant, jamais nécessaire au fonctionnement. */
export function tracer(etape: number, passager: string, detail = '', service = process.env.SERVICE): void {
  if (!url) return;
  void fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      etape,
      passager,
      detail,
      service,
      instance: hostname().slice(0, 6),
      t: performance.timeOrigin + performance.now(),
    }),
    signal: AbortSignal.timeout(1500),
  }).catch(() => {});
}
