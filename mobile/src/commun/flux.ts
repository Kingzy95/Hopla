// Connexion en direct avec le serveur, rétablie toute seule.
import { AppState } from 'react-native';
import { create } from 'zustand';

/** Faux quand la connexion en direct est coupée : affiche le bandeau. */
export const useReseau = create<{ ouvert: boolean }>(() => ({ ouvert: true }));

type Ecouteurs = {
  recu: (m: any) => void;
  /** Rappelé à chaque retour de la connexion, pour se remettre à jour. */
  pret: () => void;
  refuse: (raison: 'session' | 'ailleurs') => void;
};
export function ouvrirFlux(adresses: string[], jeton: string, e: Ecouteurs): () => void {
  let ws: WebSocket | undefined;
  let tour = 0;
  let echecs = 0;
  let fini = false;
  let minuterie: ReturnType<typeof setTimeout> | undefined;

  const ouvrir = () => {
    clearTimeout(minuterie);
    if (fini) return;
    const n = new WebSocket(adresses[tour++ % adresses.length]!);
    ws = n;
    n.onopen = () => n.send(JSON.stringify({ jeton }));
    n.onmessage = m => {
      const j = JSON.parse(String(m.data));
      if (j.type !== 'pret') return e.recu(j);
      echecs = 0;
      useReseau.setState({ ouvert: true });
      e.pret();
    };
    n.onclose = c => {
      if (fini || ws !== n) return;
      if (c.code === 4401) return e.refuse('session');
      if (c.code === 4409) return e.refuse('ailleurs');
      if (++echecs > 1) useReseau.setState({ ouvert: false });
      minuterie = setTimeout(ouvrir, Math.min(8000, 500 * 2 ** echecs));
    };
  };
  ouvrir();
  // Le téléphone coupe la connexion en veille : on la rouvre dès le retour dans l'app.
  const veille = AppState.addEventListener('change', etat => {
    if (etat === 'active' && ws && ws.readyState > 1) ouvrir();
  });
  return () => {
    fini = true;
    clearTimeout(minuterie);
    veille.remove();
    ws?.close();
    useReseau.setState({ ouvert: true });
  };
}
