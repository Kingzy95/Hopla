// Messages échangés pendant une course.
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoutonIcone, Discret, Erreur, Saisie, Titre } from './composants';
import { heure } from './format';
import { chargerMessages, envoyerMessage, ouvrirMessages, useMessages } from './messages';
import { message } from './serveur';
import { ARRONDI, MARGE, POLICE, useCouleurs } from './theme';
import type { Message, Role } from './types';

const AUCUN: Message[] = [];

export function Conversation({
  role,
  course,
  avec,
  retour,
}: {
  role: Role;
  course: string | null;
  avec: string;
  retour?: () => void;
}) {
  const c = useCouleurs();
  const haut = useSafeAreaInsets().top;
  const liste = useMessages(s => (s.course === course ? s.liste : AUCUN));
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState('');
  const defile = useRef<ScrollViewInstance>(null);

  useFocusEffect(
    useCallback(() => {
      ouvrirMessages(true);
      if (course) chargerMessages(role, course).catch(e => setErreur(message(e)));
      return () => ouvrirMessages(false);
    }, [role, course]),
  );
  const envoyer = async () => {
    const t = texte.trim();
    if (!t || !course) return;
    setTexte('');
    setErreur('');
    try {
      await envoyerMessage(role, course, t);
    } catch (e) {
      setTexte(t);
      setErreur(message(e));
    }
  };
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      style={{ flex: 1, backgroundColor: c.fond, paddingTop: haut + 20, paddingHorizontal: MARGE }}
    >
      {retour && (
        <BoutonIcone
          nom="retour"
          label="Retour"
          onPress={retour}
          style={{ marginLeft: -12, marginTop: -8 }}
        />
      )}
      <Titre>{course ? avec : 'Messages'}</Titre>
      {course ? (
        <>
          <ScrollView
            ref={defile}
            style={{ flex: 1 }}
            contentContainerStyle={{ gap: 10, paddingVertical: 20, flexGrow: 1, justifyContent: 'flex-end' }}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => defile.current?.scrollToEnd({ animated: true })}
          >
            {liste.length === 0 && <Discret>Précisez un repère, une couleur de portail, un retard.</Discret>}
            {liste.map(m => {
              const moi = m.de === role;
              return (
                <View
                  key={m.id}
                  style={{ alignSelf: moi ? 'flex-end' : 'flex-start', maxWidth: '82%', gap: 3 }}
                >
                  <View
                    style={{
                      backgroundColor: moi ? c.violet : c.champ,
                      borderRadius: ARRONDI.bouton,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: POLICE.normal,
                        fontSize: 16,
                        lineHeight: 22,
                        color: moi ? '#FFFFFF' : c.encre,
                      }}
                    >
                      {m.texte}
                    </Text>
                  </View>
                  <Discret style={{ fontSize: 13, textAlign: moi ? 'right' : 'left' }}>
                    {heure(m.creeLe)}
                  </Discret>
                </View>
              );
            })}
          </ScrollView>
          <Erreur>{erreur}</Erreur>
          <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 10 }}>
            <Saisie
              accessibilityLabel="Votre message"
              placeholder="Votre message"
              value={texte}
              onChangeText={setTexte}
              onSubmitEditing={envoyer}
              submitBehavior="submit"
              returnKeyType="send"
              maxLength={500}
              style={{ flex: 1 }}
            />
            <BoutonIcone
              nom="envoyer"
              label="Envoyer"
              onPress={envoyer}
              style={{ height: 54, width: 54, backgroundColor: c.champ }}
            />
          </View>
        </>
      ) : (
        <Discret style={{ marginTop: 12 }}>
          Vous pourrez écrire à {role === 'passager' ? 'votre chauffeur' : 'votre passager'} dès qu’une course
          est acceptée.
        </Discret>
      )}
    </KeyboardAvoidingView>
  );
}
