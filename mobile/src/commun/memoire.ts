// Ce que le téléphone retient. La session va dans le coffre du système, le reste dans la mémoire simple.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Coffre from 'expo-secure-store';
import { Platform } from 'react-native';

const coffre = {
  lire: (k: string) =>
    Platform.OS === 'web' ? Promise.resolve(sessionStorage.getItem(k)) : Coffre.getItemAsync(k),
  async ecrire(k: string, v: string | null) {
    if (Platform.OS === 'web')
      return v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v);
    return v === null ? Coffre.deleteItemAsync(k) : Coffre.setItemAsync(k, v);
  },
};
const simple = {
  lire: (k: string) => AsyncStorage.getItem(k),
  ecrire: (k: string, v: string | null) =>
    v === null ? AsyncStorage.removeItem(k) : AsyncStorage.setItem(k, v),
};
function memoire<T>(cle: string, ou: typeof simple) {
  return {
    async lire(): Promise<T | null> {
      try {
        const v = await ou.lire(cle);
        return v ? (JSON.parse(v) as T) : null;
      } catch {
        return null;
      }
    },
    ecrire: (v: T | null) => ou.ecrire(cle, v === null ? null : JSON.stringify(v)).catch(() => {}),
  };
}
export const memoireSure = <T>(cle: string) => memoire<T>(cle, coffre);
export const memoireSimple = <T>(cle: string) => memoire<T>(cle, simple);
