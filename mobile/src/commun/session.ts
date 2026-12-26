// Qui est connecté. Un même numéro peut avoir un compte passager et un compte chauffeur.
import { create } from 'zustand';
import { memoireSimple, memoireSure } from './memoire';
import { appeler, Probleme } from './serveur';
import type { Config, Moi, Role, Ville } from './types';

const SOUVENIR = {
  passager: memoireSure<Moi>('hopla.passager'),
  chauffeur: memoireSure<Moi>('hopla.chauffeur'),
};
const souvenirRole = memoireSimple<Role>('hopla.role');

type Session = {
  pret: boolean;
  config: Config | null;
  role: Role;
  comptes: Record<Role, Moi | null>;
};
export const useSession = create<Session>(() => ({
  pret: false,
  config: null,
  role: 'passager',
  comptes: { passager: null, chauffeur: null },
}));
const lire = useSession.getState;

/** Compte ouvert. À utiliser dans les écrans qui exigent d'être connecté. */
export const useMoi = () => useSession(s => s.comptes[s.role]?.utilisateur);
export const useConfig = () => useSession(s => s.config)!;

export async function demarrer() {
  if (!lire().pret) {
    const [role, passager, chauffeur] = await Promise.all([
      souvenirRole.lire(),
      SOUVENIR.passager.lire(),
      SOUVENIR.chauffeur.lire(),
    ]);
    useSession.setState({ pret: true, role: role ?? 'passager', comptes: { passager, chauffeur } });
  }
  useSession.setState({ config: await appeler<Config>('/api/config') });
}
export function choisirRole(role: Role) {
  useSession.setState({ role });
  void souvenirRole.ecrire(role);
}
export function entrer(role: Role, moi: Moi) {
  useSession.setState(s => ({ comptes: { ...s.comptes, [role]: moi } }));
  void SOUVENIR[role].ecrire(moi);
  choisirRole(role);
}
export function sortir(role: Role = lire().role) {
  useSession.setState(s => ({ comptes: { ...s.comptes, [role]: null } }));
  void SOUVENIR[role].ecrire(null);
}
/** Appel signé avec le compte donné. Une session refusée déconnecte. */
export async function appelDe<T>(role: Role, chemin: string, corps?: object, insister?: boolean): Promise<T> {
  const jeton = lire().comptes[role]?.jeton;
  try {
    return await appeler<T>(chemin, corps, { jeton, ...(insister === undefined ? {} : { insister }) });
  } catch (e) {
    if (e instanceof Probleme && e.code === 'session' && lire().comptes[role]?.jeton === jeton) sortir(role);
    throw e;
  }
}
export async function changerVille(ville: Ville) {
  const moi = lire().comptes.passager;
  if (!moi) return;
  const { jeton } = await appelDe<{ jeton: string }>('passager', '/api/ville', { ville });
  entrer('passager', { jeton, utilisateur: { ...moi.utilisateur, ville } });
}
