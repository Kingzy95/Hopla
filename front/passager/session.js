// Session : appels signés et déconnexion.
import { api } from '../commun/js/api.js';
import { etat, souvenir } from './etat.js';

export const appel = async (c, corps, o) => {
  try {
    return await api(c, corps, { jeton: etat.moi?.jeton, ...o });
  } catch (e) {
    if (e.code === 'session') sortir();
    throw e;
  }
};

export function sortir() {
  souvenir.ecrire(null);
  etat.lien?.fermer();
  clearInterval(etat.rafraichir);
  location.reload();
}
