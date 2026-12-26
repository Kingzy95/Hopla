// Compte en attente : documents à envoyer, et leur vérification.
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bouton, Discret, Erreur, Titre } from '../commun/composants';
import { DessinVehicule, Logo } from '../commun/dessins';
import { fcfa } from '../commun/format';
import { message } from '../commun/serveur';
import { useConfig, useMoi } from '../commun/session';
import { POLICE, useCouleurs } from '../commun/theme';
import type { Piece } from '../commun/types';
import { envoyerPiece, synchroniser, useChauffeur } from './etat';

const ETATS = {
  manquante: 'À envoyer',
  verification: 'Vérification en cours',
  validee: 'Validé',
  a_refaire: 'À refaire',
};
const aFaire = (p: Piece) => p.statut === 'manquante' || p.statut === 'a_refaire';

/** Appareil photo, ou galerie quand il n'y en a pas (simulateur, navigateur). */
async function photographier(genre: string): Promise<boolean> {
  const options = {
    quality: 0.6,
    cameraType: genre === 'photo' ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
  };
  if (Platform.OS !== 'web') {
    try {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (granted) return !(await ImagePicker.launchCameraAsync(options)).canceled;
    } catch {
      // Pas d'appareil photo : on passe à la galerie.
    }
  }
  return !(await ImagePicker.launchImageLibraryAsync(options)).canceled;
}

export function Dossier() {
  const c = useCouleurs();
  const bords = useSafeAreaInsets();
  const moi = useMoi();
  const { offert } = useConfig().solde;
  const { pieces, statut, erreur } = useChauffeur();
  const [souci, setSouci] = useState('');
  const reste = pieces.filter(aFaire);
  const suivante = reste[0];

  // Se met à jour tout seul quand l'équipe valide.
  useEffect(() => {
    const t = setInterval(synchroniser, 8000);
    return () => clearInterval(t);
  }, []);
  const envoyer = async (genre: string) => {
    setSouci('');
    try {
      if (await photographier(genre)) await envoyerPiece(genre);
    } catch (e) {
      setSouci(message(e));
    }
  };
  const titre =
    statut === 'bloque'
      ? 'Votre compte est bloqué'
      : reste.length === 0
        ? 'Nous vérifions votre dossier'
        : reste.length === 1
          ? 'Encore un document'
          : `Encore ${reste.length} documents`;
  return (
    <View style={{ flex: 1, backgroundColor: c.fond }}>
      <View
        style={{
          backgroundColor: '#14121A',
          paddingTop: bords.top + 16,
          paddingLeft: 24,
          overflow: 'hidden',
        }}
      >
        <Logo arc="#8F6BFF" encre="#FFFFFF" />
        <View style={{ alignItems: 'flex-end', paddingRight: 16, marginBottom: -11, marginTop: -8 }}>
          <DessinVehicule genre={moi?.vehicule ?? 'hop'} largeur={200} />
        </View>
      </View>
      <View style={{ height: 6, backgroundColor: c.violet }} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: 24, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <Titre>{titre}</Titre>
        <Discret>
          {statut === 'bloque'
            ? 'Contactez notre équipe pour en connaître la raison.'
            : `Vous pourrez rouler dès que tout sera validé, avec ${fcfa(offert)} offerts sur votre solde.`}
        </Discret>
        {statut !== 'bloque' && (
          <View>
            {pieces.map(p => (
              <Pressable
                key={p.genre}
                accessibilityRole="button"
                disabled={!aFaire(p)}
                onPress={() => envoyer(p.genre)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  minHeight: 54,
                }}
              >
                <View style={{ flexShrink: 1 }}>
                  <Text style={{ fontFamily: POLICE.moyen, fontSize: 17, color: c.encre }}>{p.nom}</Text>
                  {!!p.motif && <Discret>{p.motif}</Discret>}
                </View>
                <Text
                  style={{
                    fontFamily: POLICE.fort,
                    fontSize: 16,
                    color:
                      p.statut === 'a_refaire'
                        ? c.alerte
                        : p.statut === 'verification'
                          ? c.accent
                          : p.statut === 'validee'
                            ? c.gris
                            : c.encre,
                  }}
                >
                  {ETATS[p.statut]}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        <Erreur>{souci || erreur}</Erreur>
        {suivante && statut !== 'bloque' && (
          <Bouton style={{ marginTop: 'auto' }} onPress={() => envoyer(suivante.genre)}>
            {suivante.statut === 'a_refaire'
              ? `Reprendre : ${suivante.nom}`
              : `Photographier : ${suivante.nom}`}
          </Bouton>
        )}
      </ScrollView>
    </View>
  );
}
