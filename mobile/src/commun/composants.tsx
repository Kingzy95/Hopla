// Briques communes à tous les écrans : textes, boutons, champs, panneau.
import { type ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icone, type NomIcone } from './icones';
import { ARRONDI, MARGE, POLICE, useCouleurs } from './theme';

type PropsTexte = { children: ReactNode; style?: StyleProp<TextStyle>; lignes?: number };
export function Titre({ children, style, taille = 28 }: PropsTexte & { taille?: number }) {
  const c = useCouleurs();
  return (
    <Text
      accessibilityRole="header"
      style={[
        { fontFamily: POLICE.titre, fontSize: taille, lineHeight: taille * 1.2, color: c.encre },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
const texte = (police: string, taille: number, grise: boolean) =>
  function Texte({ children, style, lignes }: PropsTexte) {
    const c = useCouleurs();
    return (
      <Text
        numberOfLines={lignes}
        style={[
          {
            fontFamily: police,
            fontSize: taille,
            lineHeight: taille * 1.4,
            color: grise ? c.gris : c.encre,
          },
          style,
        ]}
      >
        {children}
      </Text>
    );
  };
export const Texte = texte(POLICE.normal, 16, false);
export const Fort = texte(POLICE.fort, 17, false);
export const Discret = texte(POLICE.normal, 15, true);
export function Erreur({ children }: { children?: string }) {
  const c = useCouleurs();
  return children ? (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ fontFamily: POLICE.moyen, fontSize: 15, lineHeight: 21, color: c.alerte }}
    >
      {children}
    </Text>
  ) : null;
}

type PropsBouton = {
  children: string;
  onPress: () => unknown;
  genre?: 'principal' | 'second' | 'clair' | 'texte';
  inactif?: boolean;
  /** Couleur du texte, si le fond est remplacé par `style`. */
  encre?: string;
  style?: StyleProp<ViewStyle>;
};
/** Montre l'attente tout seul quand l'action prend du temps, et ignore les doubles touches. */
export function Bouton({
  children,
  onPress,
  genre = 'principal',
  inactif,
  encre: voulue,
  style,
}: PropsBouton) {
  const c = useCouleurs();
  const [attente, setAttente] = useState(false);
  const [apparu] = useState(() => Date.now());
  const [fond, parDefaut] = {
    principal: [c.bouton, c.surBouton],
    second: [c.champ, c.encre],
    clair: ['#FFFFFF', '#14121A'],
    texte: ['transparent', c.gris],
  }[genre] as [string, string];
  const encre = voulue ?? parDefaut;
  const appuyer = async () => {
    // L'écran vient de changer sous le doigt : l'appui visait l'ancien bouton.
    if (attente || Date.now() - apparu < 700) return;
    const r = onPress();
    if (!(r instanceof Promise)) return;
    setAttente(true);
    try {
      await r;
    } finally {
      setAttente(false);
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={children}
      accessibilityState={{ disabled: inactif, busy: attente }}
      disabled={inactif}
      onPress={appuyer}
      style={({ pressed }) => [
        styles.bouton,
        { backgroundColor: fond, opacity: inactif ? 0.4 : pressed ? 0.8 : 1 },
        genre === 'texte' && { minHeight: 48 },
        style,
      ]}
    >
      {attente ? (
        <ActivityIndicator color={encre} />
      ) : (
        <Text style={{ fontFamily: POLICE.fort, fontSize: genre === 'texte' ? 16 : 17, color: encre }}>
          {children}
        </Text>
      )}
    </Pressable>
  );
}
export function BoutonIcone({
  nom,
  label,
  onPress,
  style,
}: {
  nom: NomIcone;
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useCouleurs();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.icone, { backgroundColor: c.fond, opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Icone nom={nom} couleur={c.encre} />
    </Pressable>
  );
}
export function Action({ nom, children, onPress }: { nom: NomIcone; children: string; onPress: () => void }) {
  const c = useCouleurs();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, { backgroundColor: c.champ, opacity: pressed ? 0.7 : 1 }]}
    >
      <Icone nom={nom} couleur={c.encre} />
      <Text style={{ fontFamily: POLICE.moyen, fontSize: 15, color: c.encre }}>{children}</Text>
    </Pressable>
  );
}

export function Saisie({ style, ...p }: TextInputProps) {
  const c = useCouleurs();
  const [actif, setActif] = useState(false);
  return (
    <TextInput
      placeholderTextColor={c.gris}
      selectionColor={c.accent}
      {...p}
      onFocus={e => {
        setActif(true);
        p.onFocus?.(e);
      }}
      onBlur={e => {
        setActif(false);
        p.onBlur?.(e);
      }}
      style={[
        styles.saisie,
        {
          color: c.encre,
          backgroundColor: actif ? c.fond : c.champ,
          borderColor: actif ? c.accent : c.champ,
        },
        style,
      ]}
    />
  );
}
/** Code reçu par SMS ou donné par le passager. */
export function SaisieCode({
  longueur,
  valeur,
  onChange,
  autoFocus,
}: {
  longueur: number;
  valeur: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <Saisie
      accessibilityLabel={`Code à ${longueur} chiffres`}
      autoFocus={autoFocus}
      keyboardType="number-pad"
      textContentType="oneTimeCode"
      autoComplete="one-time-code"
      value={valeur}
      onChangeText={t => onChange(t.replace(/\D/g, '').slice(0, longueur))}
      style={{ height: 72, textAlign: 'center', fontFamily: POLICE.fort, fontSize: 34, letterSpacing: 8 }}
    />
  );
}
export function Champ({ label, ...p }: TextInputProps & { label: string }) {
  const c = useCouleurs();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: POLICE.moyen, fontSize: 15, color: c.encre }}>{label}</Text>
      <Saisie accessibilityLabel={label} {...p} />
    </View>
  );
}
export function Choix<T extends string>({
  label,
  options,
  valeur,
  onChange,
}: {
  label: string;
  options: [T, string][];
  valeur: T;
  onChange: (v: T) => void;
}) {
  const c = useCouleurs();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={{ fontFamily: POLICE.moyen, fontSize: 15, color: c.encre }}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 }}>
        {options.map(([k, nom]) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ checked: k === valeur }}
            onPress={() => onChange(k)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                borderWidth: k === valeur ? 7 : 2,
                borderColor: k === valeur ? c.accent : c.gris,
              }}
            />
            <Texte>{nom}</Texte>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Ligne qu'on touche, avec icône, texte et valeur à droite. */
export function Ligne({
  icone,
  titre,
  detail,
  fin,
  choisie,
  onPress,
}: {
  icone?: ReactNode;
  titre: string;
  detail?: string;
  fin?: ReactNode;
  choisie?: boolean;
  onPress?: () => void;
}) {
  const c = useCouleurs();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={choisie === undefined ? undefined : { selected: choisie }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.ligne,
        { backgroundColor: choisie || pressed ? c.champ : 'transparent' },
      ]}
    >
      {icone}
      <View style={{ flex: 1, gap: 1 }}>
        <Text
          numberOfLines={1}
          style={{ fontFamily: POLICE.fort, fontSize: 17, color: choisie ? c.accent : c.encre }}
        >
          {titre}
        </Text>
        {!!detail && (
          <Text
            numberOfLines={2}
            style={{ fontFamily: POLICE.normal, fontSize: 14, lineHeight: 19, color: c.gris }}
          >
            {detail}
          </Text>
        )}
      </View>
      {typeof fin === 'string' ? (
        <Text
          style={{
            fontFamily: POLICE.fort,
            fontSize: 17,
            color: choisie ? c.accent : c.encre,
            fontVariant: ['tabular-nums'],
          }}
        >
          {fin}
        </Text>
      ) : (
        fin
      )}
    </Pressable>
  );
}
/** Départ en rond violet, arrivée en carré noir, comme sur la carte. */
export function Etape({ arrivee, titre, detail }: { arrivee?: boolean; titre: string; detail?: string }) {
  const c = useCouleurs();
  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      <View
        style={{
          width: 14,
          height: 14,
          marginTop: 5,
          borderRadius: arrivee ? 3 : 7,
          backgroundColor: arrivee ? c.encre : c.accent,
        }}
      />
      <View style={{ flex: 1 }}>
        <Fort lignes={2}>{titre}</Fort>
        {!!detail && <Discret>{detail}</Discret>}
      </View>
    </View>
  );
}
export function Montant({
  children,
  unite = 'FCFA',
  taille = 56,
  couleur,
}: {
  children: string;
  unite?: string;
  taille?: number;
  couleur?: string;
}) {
  const c = useCouleurs();
  const color = couleur ?? c.encre;
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: 9, flexWrap: 'wrap' }}>
      <Text style={{ fontFamily: POLICE.titre, fontSize: taille, color, fontVariant: ['tabular-nums'] }}>
        {children}
      </Text>
      <Text style={{ fontFamily: POLICE.fort, fontSize: taille * 0.4, color }}>{unite}</Text>
    </View>
  );
}
export function Etoiles({ valeur, onChange }: { valeur: number; onChange: (n: number) => void }) {
  const c = useCouleurs();
  return (
    <View style={{ flexDirection: 'row', marginLeft: -8 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <Pressable
          key={n}
          accessibilityRole="button"
          accessibilityLabel={`${n} sur 5`}
          accessibilityState={{ selected: n === valeur }}
          onPress={() => onChange(n)}
          style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icone nom="etoile" taille={34} couleur={n <= valeur ? c.accent : c.gris} plein={n <= valeur} />
        </Pressable>
      ))}
    </View>
  );
}

/** Panneau blanc posé sur la carte. `onHauteur` sert à cadrer la carte au-dessus de lui. */
/** Vrai quand le clavier est ouvert. */
export function useClavier() {
  const [ouvert, setOuvert] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const ecoutes = [
      Keyboard.addListener('keyboardDidShow', () => setOuvert(true)),
      Keyboard.addListener('keyboardDidHide', () => setOuvert(false)),
    ];
    return () => ecoutes.forEach(e => e.remove());
  }, []);
  return ouvert;
}
export function Panneau({
  children,
  onHauteur,
  menu,
}: {
  children: ReactNode;
  onHauteur: (h: number) => void;
  menu?: boolean;
}) {
  const c = useCouleurs();
  const bas = useSafeAreaInsets().bottom;
  const clavier = useClavier();
  return (
    <View
      onLayout={(e: LayoutChangeEvent) => onHauteur(e.nativeEvent.layout.height)}
      style={[
        styles.panneau,
        { backgroundColor: c.fond, paddingBottom: menu || clavier ? 8 : Math.max(bas, 12) + 8 },
      ]}
    >
      {children}
    </View>
  );
}
/** Écran simple qui remplit tout, avec son titre. */
export function Page({ titre, children }: { titre: string; children: ReactNode }) {
  const c = useCouleurs();
  const haut = useSafeAreaInsets().top;
  return (
    <View
      style={{ flex: 1, backgroundColor: c.fond, paddingTop: haut + 20, paddingHorizontal: MARGE, gap: 20 }}
    >
      <Titre>{titre}</Titre>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bouton: {
    minHeight: 56,
    borderRadius: ARRONDI.bouton,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icone: {
    width: 48,
    height: 48,
    borderRadius: ARRONDI.bouton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    flex: 1,
    minHeight: 64,
    borderRadius: ARRONDI.bouton,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saisie: {
    outlineStyle: 'solid', // retire le cadre orange du navigateur
    outlineWidth: 0,
    minWidth: 0,
    height: 54,
    borderWidth: 2,
    borderRadius: ARRONDI.champ,
    paddingHorizontal: 14,
    fontFamily: POLICE.normal,
    fontSize: 17,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 60,
    paddingVertical: 6,
    marginHorizontal: -12,
    paddingHorizontal: 12,
    borderRadius: ARRONDI.bouton,
  },
  panneau: {
    borderTopLeftRadius: ARRONDI.panneau,
    borderTopRightRadius: ARRONDI.panneau,
    paddingTop: 24,
    paddingHorizontal: MARGE,
    gap: 16,
  },
});
