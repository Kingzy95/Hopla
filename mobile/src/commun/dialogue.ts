// Questions, appels et partage, avec les fenêtres du téléphone.
import { Alert, Linking, Platform, Share } from 'react-native';

export function confirmer(titre: string, texte: string, bouton: string, action: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titre}\n${texte}`)) action();
    return;
  }
  Alert.alert(titre, texte, [
    { text: 'Retour', style: 'cancel' },
    { text: bouton, style: 'destructive', onPress: action },
  ]);
}
export const appelerNumero = (numero: string) => {
  Linking.openURL(`tel:${numero}`).catch(() => Alert.alert('Appel impossible', `Composez le ${numero}.`));
};
export const partager = (texte: string) => {
  Share.share({ message: texte }).catch(() => {});
};

/** À confirmer avec les autorités avant le lancement. */
const POLICE = '117';
const POMPIERS = '118';
export function urgence(trajet: string) {
  if (Platform.OS === 'web') {
    if (window.confirm(`Appeler la police, ${POLICE} ?`)) appelerNumero(POLICE);
    return;
  }
  Alert.alert('Urgence', 'Qui voulez-vous prévenir ?', [
    { text: `Police, ${POLICE}`, style: 'destructive', onPress: () => appelerNumero(POLICE) },
    { text: `Pompiers, ${POMPIERS}`, onPress: () => appelerNumero(POMPIERS) },
    { text: 'Prévenir un proche', onPress: () => partager(`J’ai besoin d’aide. ${trajet}`) },
    { text: 'Retour', style: 'cancel' },
  ]);
}
