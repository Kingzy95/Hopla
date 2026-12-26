// Petite mémoire du navigateur, tolérante à la navigation privée.
export function memoire(cle) {
  return {
    lire() {
      try {
        return JSON.parse(localStorage.getItem(cle));
      } catch {
        return null;
      }
    },
    ecrire(v) {
      try {
        v == null ? localStorage.removeItem(cle) : localStorage.setItem(cle, JSON.stringify(v));
      } catch {
        /* navigation privée */
      }
    },
  };
}
