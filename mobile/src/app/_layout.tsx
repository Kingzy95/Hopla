// Racine : polices, session et bandeau réseau.
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bouton, Discret, Titre } from '@/commun/composants';
import { useReseau } from '@/commun/flux';
import { message } from '@/commun/serveur';
import { demarrer, useSession } from '@/commun/session';
import { POLICE, useCouleurs } from '@/commun/theme';

void SplashScreen.preventAutoHideAsync();

function Bandeau() {
  const ouvert = useReseau(s => s.ouvert);
  const haut = useSafeAreaInsets().top;
  if (ouvert) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingTop: haut,
        backgroundColor: '#14121A',
      }}
    >
      <Text
        style={{ fontFamily: POLICE.moyen, fontSize: 14, color: '#FFFFFF', textAlign: 'center', padding: 8 }}
      >
        Connexion perdue, nouvel essai en cours
      </Text>
    </View>
  );
}

export default function Racine() {
  const c = useCouleurs();
  const [polices] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const config = useSession(s => s.config);
  const [erreur, setErreur] = useState('');
  const charger = useCallback(async () => {
    setErreur('');
    await demarrer().catch(e => setErreur(message(e)));
  }, []);
  useEffect(() => void charger(), [charger]);
  const pret = polices && (!!config || !!erreur);
  useEffect(() => {
    if (pret) SplashScreen.hide();
  }, [pret]);
  if (!pret) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {config ? (
        <Stack
          screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: c.fond } }}
        />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: c.fond }}>
          <Titre>Hopla ne répond pas</Titre>
          <Discret>{erreur}</Discret>
          <Bouton onPress={charger}>Réessayer</Bouton>
        </View>
      )}
      <Bandeau />
    </SafeAreaProvider>
  );
}
