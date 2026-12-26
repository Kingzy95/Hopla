// Couleurs, tailles et polices : tout le style de l'app part d'ici.
import { useColorScheme } from 'react-native';

const JOUR = {
  fond: '#FFFFFF',
  champ: '#F1F0F4',
  encre: '#14121A',
  gris: '#5F5B6B',
  accent: '#6C3BFF', // textes et petits éléments violets
  violet: '#6C3BFF', // grands aplats
  bouton: '#14121A',
  surBouton: '#FFFFFF',
  alerte: '#C2261C',
  carte: '#E9E8ED',
};
const NUIT: typeof JOUR = {
  fond: '#14121A',
  champ: '#24212C',
  encre: '#F6F5F8',
  gris: '#A9A5B5',
  accent: '#A78BFF',
  violet: '#6C3BFF',
  bouton: '#F6F5F8',
  surBouton: '#14121A',
  alerte: '#FF7A70',
  carte: '#1D1B24',
};
export type Couleurs = typeof JOUR;
export const useSombre = () => useColorScheme() === 'dark';
export const useCouleurs = (): Couleurs => (useSombre() ? NUIT : JOUR);

export const POLICE = {
  normal: 'Inter_400Regular',
  moyen: 'Inter_500Medium',
  fort: 'Inter_600SemiBold',
  titre: 'Inter_700Bold',
};
export const MARGE = 20;
export const ARRONDI = { champ: 8, bouton: 10, panneau: 18 };
