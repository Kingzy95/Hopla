// Connexion WebSocket en direct.
import { reseau } from './reseau.js';

/** Connexion permanente, rétablie toute seule. `pret` est rappelé à chaque retour pour se resynchroniser. */
export function flux(adresses, jeton, recu, pret) {
  let ws;
  let i = 0;
  let echecs = 0;
  let fini = false;
  let minuterie;
  const ouvrir = () => {
    if (fini) return;
    ws = new WebSocket(adresses[i++ % adresses.length]);
    ws.onopen = () => ws.send(JSON.stringify({ jeton }));
    ws.onmessage = m => {
      const j = JSON.parse(m.data);
      if (j.type === 'pret') {
        echecs = 0;
        reseau(true);
        pret();
      } else recu(j);
    };
    ws.onclose = e => {
      if (fini) return;
      if (e.code === 4401) return pret({ code: 'session' });
      if (e.code === 4409) return pret({ code: 'ailleurs' });
      if (++echecs > 1) reseau(false);
      clearTimeout(minuterie);
      minuterie = setTimeout(ouvrir, Math.min(8000, 500 * 2 ** echecs));
    };
  };
  ouvrir();
  const vite = () => {
    if (!fini && ws.readyState > 1) {
      clearTimeout(minuterie);
      ouvrir();
    }
  };
  addEventListener('online', vite);
  return {
    fermer() {
      fini = true;
      clearTimeout(minuterie);
      removeEventListener('online', vite);
      ws.close();
      reseau(true);
    },
    ouvert: () => ws.readyState === 1,
  };
}
