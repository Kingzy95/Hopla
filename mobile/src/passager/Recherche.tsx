// Recherche d'un lieu par son nom.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoutonIcone, Champ, Discret, Erreur, Ligne, Titre } from '../commun/composants';
import { Icone } from '../commun/icones';
import { message } from '../commun/serveur';
import { MARGE, useCouleurs } from '../commun/theme';
import type { LieuTrouve } from '../commun/types';
import { aller, annulerTrajet, chercher, choisirLieu, usePassager } from './etat';

const TITRES = {
  depart: 'D’où partez-vous ?',
  arrivee: 'Où allez-vous ?',
  maison: 'Votre maison',
  travail: 'Votre travail',
};

export function Recherche() {
  const c = useCouleurs();
  const bords = useSafeAreaInsets();
  const { champ, depart, arrivee, erreur, calcul } = usePassager();
  const trajet = champ === 'depart' || champ === 'arrivee';
  const [q, setQ] = useState('');
  const [lieux, setLieux] = useState<LieuTrouve[] | null>(null);
  const [souci, setSouci] = useState('');

  useEffect(() => setQ(''), [champ]);
  useEffect(() => {
    let vieux = false;
    const t = setTimeout(
      () =>
        chercher(q).then(
          r => {
            if (vieux) return;
            setLieux(r.lieux);
            setSouci('');
          },
          e => !vieux && setSouci(message(e)),
        ),
      q ? 220 : 0,
    );
    return () => {
      vieux = true;
      clearTimeout(t);
    };
  }, [q]);

  const saisie = (k: 'depart' | 'arrivee', label: string, nom?: string) => (
    <Champ
      label={label}
      value={champ === k && !calcul ? q : (nom ?? '')}
      placeholder={champ === k ? (nom ?? 'Rue, marché, quartier') : ''}
      autoFocus={champ === k}
      autoCorrect={false}
      onFocus={() => champ !== k && usePassager.setState({ champ: k })}
      onChangeText={setQ}
      returnKeyType="search"
    />
  );
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      style={{
        flex: 1,
        backgroundColor: c.fond,
        paddingTop: bords.top + 8,
        paddingHorizontal: MARGE,
        gap: 14,
      }}
    >
      <BoutonIcone nom="retour" label="Retour" onPress={annulerTrajet} style={{ marginLeft: -12 }} />
      <Titre>{TITRES[champ]}</Titre>
      {trajet ? (
        <View style={{ gap: 12 }}>
          {saisie('depart', 'Départ', depart?.nom)}
          {saisie('arrivee', 'Destination', arrivee?.nom)}
        </View>
      ) : (
        <Champ
          label="Adresse"
          value={q}
          onChangeText={setQ}
          placeholder="Rue, marché, quartier"
          autoFocus
          autoCorrect={false}
        />
      )}
      <Erreur>{souci || erreur}</Erreur>
      {calcul ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <ActivityIndicator color={c.accent} />
          <Discret>Calcul du prix</Discret>
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: bords.bottom + 20 }}
        >
          <Ligne
            icone={<Icone nom="cible" couleur={c.accent} />}
            titre="Choisir sur la carte"
            onPress={() => aller('pointer', { champ })}
          />
          {lieux?.map(l => (
            <Ligne
              key={`${l.nom}${l.lng}`}
              icone={<Icone nom="loupe" couleur={c.gris} />}
              titre={l.nom}
              detail={[l.genre, l.quartier].filter(Boolean).join(', ')}
              onPress={() => {
                Keyboard.dismiss();
                void choisirLieu(l);
              }}
            />
          ))}
          {lieux?.length === 0 && (
            <Discret style={{ marginTop: 8 }}>
              Aucun lieu trouvé. Touchez plutôt l’endroit sur la carte.
            </Discret>
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}
