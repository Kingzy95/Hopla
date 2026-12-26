// Icônes au trait, toutes dessinées sur une grille de 24.
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const TRACES = {
  accueil: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  courses: 'M6 19V9a4 4 0 018 0v6a4 4 0 008 0V5M3.500 19h5',
  messages: 'M4 5h16v11H10l-5 4v-4H4z',
  profil: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500',
  retour: 'M15 5l-7 7 7 7',
  loupe: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
  cible: 'M12 18a6 6 0 100-12 6 6 0 000 12zM12 2v4M12 18v4M2 12h4M18 12h4',
  maison: 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
  travail: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  horloge: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.500 2',
  billet: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6z',
  mobile: 'M7 3h10v18H7zM11 18h2',
  tel: 'M5 4h4l1.500 5-2.500 1.500a12 12 0 005.500 5.500L15 13.500l5 1.500v4c0 1-1 1.500-2 1.500C10.500 20 4 13.500 3.500 6c0-1 .5-2 1.500-2z',
  partage: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  chevron: 'M9 5l7 7-7 7',
  conduire:
    'M12 21a9 9 0 100-18 9 9 0 000 18zM12 14a2 2 0 100-4 2 2 0 000 4zM3.500 11l6.500 1M20.500 11L14 12M12 14v7',
  solde: 'M3 7h16v13H3zM3 7l12-3v3M15 12h6v4h-6z',
  photo: 'M4 8h4l1.500-3h5L16 8h4v11H4zM12 16.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7z',
  envoyer: 'M4 12l16-7-6 15-3-6z',
  inverser: 'M7 4v15M3.500 15.500L7 19l3.500-3.500M17 20V5M13.500 8.500L17 5l3.500 3.500',
  croix: 'M6 6l12 12M18 6L6 18',
  etoile:
    'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z',
};
export type NomIcone = keyof typeof TRACES;

export function Icone({
  nom,
  couleur,
  taille = 24,
  plein,
}: {
  nom: NomIcone;
  couleur: string;
  taille?: number;
  plein?: boolean;
}) {
  return (
    <View aria-hidden>
      <Svg width={taille} height={taille} viewBox="0 0 24 24">
        <Path
          d={TRACES[nom]}
          fill={plein ? couleur : 'none'}
          stroke={couleur}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
