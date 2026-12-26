// Carte plein écran, boutons posés dessus et panneau blanc.
import { type ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Carte } from './Carte';
import type { Vue } from './carte.types';
import { BoutonIcone, Panneau } from './composants';
import { Logo } from './dessins';
import { ARRONDI, POLICE, useCouleurs, useSombre } from './theme';
import type { Coord } from './types';

type Props = {
  vue: Omit<Vue, 'marges' | 'sombre'>;
  onTouche?: (p: Coord) => void;
  onRecentrer: () => void;
  /** Bouton en haut à gauche. */
  coin?: ReactNode;
  menu?: boolean;
  children: ReactNode;
};
export function EcranCarte({ vue, onTouche, onRecentrer, coin, menu, children }: Props) {
  const haut = useSafeAreaInsets().top;
  const sombre = useSombre();
  const c = useCouleurs();
  const [h, setH] = useState(320);
  return (
    <View style={{ flex: 1 }}>
      <Carte
        vue={{ ...vue, sombre, marges: { top: haut + 108, bottom: Math.round(h) + 36 } }}
        onTouche={onTouche}
      />
      {coin && <View style={{ position: 'absolute', left: 20, top: haut + 8 }}>{coin}</View>}
      <BoutonIcone
        nom="cible"
        label="Recentrer la carte"
        onPress={onRecentrer}
        style={{ position: 'absolute', right: 20, top: haut + 8 }}
      />
      <Text
        style={{
          position: 'absolute',
          left: 20,
          bottom: h + 8,
          fontFamily: POLICE.normal,
          fontSize: 11,
          color: c.gris,
        }}
      >
        © OpenStreetMap
      </Text>
      {/* Le panneau monte au-dessus du clavier. */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}
      >
        <Panneau onHauteur={setH} menu={menu}>
          {children}
        </Panneau>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Logo posé sur la carte, sur fond plein pour rester lisible. */
export function LogoCarte() {
  const c = useCouleurs();
  return (
    <View
      style={{
        height: 48,
        paddingHorizontal: 12,
        borderRadius: ARRONDI.bouton,
        backgroundColor: c.fond,
        justifyContent: 'center',
      }}
    >
      <Logo arc={c.accent} encre={c.encre} />
    </View>
  );
}
