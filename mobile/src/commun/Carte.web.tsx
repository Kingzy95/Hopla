// Même carte, pour l'essai dans un navigateur.
import { useEffect, useRef } from 'react';
import type { PropsCarte } from './carte.types';
import { API } from './serveur';

export function Carte({ vue, onTouche }: PropsCarte) {
  const cadre = useRef<HTMLIFrameElement>(null);
  const prete = useRef(false);
  const texte = JSON.stringify(vue);
  const dernier = useRef({ texte, onTouche });
  dernier.current = { texte, onTouche };
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== API || typeof e.data !== 'string') return;
      const m = JSON.parse(e.data);
      if (m.type === 'chargee') {
        prete.current = true;
        cadre.current?.contentWindow?.postMessage(dernier.current.texte, API);
      }
      if (m.type === 'touche') dernier.current.onTouche?.(m.p);
    };
    window.addEventListener('message', f);
    return () => window.removeEventListener('message', f);
  }, []);
  useEffect(() => {
    if (prete.current) cadre.current?.contentWindow?.postMessage(texte, API);
  }, [texte]);
  return (
    <iframe
      ref={cadre}
      title="Carte"
      src={`${API}/carte`}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
    />
  );
}
