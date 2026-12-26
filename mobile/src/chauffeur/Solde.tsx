// Solde prépayé : recharge, retrait et derniers mouvements.
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bouton, Champ, Choix, Discret, Erreur, Montant, Titre } from '../commun/composants';
import { heure, jour, nombre, signe } from '../commun/format';
import { message } from '../commun/serveur';
import { useConfig } from '../commun/session';
import { POLICE, useCouleurs } from '../commun/theme';
import type { Mouvement, Operateur } from '../commun/types';
import { bougerArgent, chargerSolde, useChauffeur } from './etat';

/** Identifiant de demande, pour qu'un renvoi ne compte pas deux fois. Ce n'est pas un secret. */
const nouvelleCle = () =>
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));

function decrire(m: Mouvement): [string, string] {
  const quand = `${jour(m.creeLe)}, ${heure(m.creeLe)}`;
  if (m.genre === 'offert') return ['Solde offert', quand];
  if (m.genre === 'recharge') return [`Recharge ${m.detail}`, quand];
  if (m.genre === 'retrait') return [`Retrait ${m.detail}`, quand];
  const [prix, moyen] = m.detail.split('|');
  return [
    `${m.montant < 0 ? 'Commission, course' : 'Course'} de ${nombre(Number(prix))}`,
    moyen ? `${quand}, ${moyen}` : quand,
  ];
}

export function Solde() {
  const c = useCouleurs();
  const haut = useSafeAreaInsets().top;
  const config = useConfig();
  const { solde, mouvements } = useChauffeur();
  const [sens, setSens] = useState<'recharge' | 'retrait' | null>(null);
  const [montant, setMontant] = useState('');
  const [operateur, setOperateur] = useState<Operateur>('mtn');
  const [erreur, setErreur] = useState('');
  const cle = useRef('');
  useFocusEffect(
    useCallback(() => {
      chargerSolde().catch(e => setErreur(message(e)));
    }, []),
  );
  const ouvrir = (s: 'recharge' | 'retrait') => {
    cle.current = nouvelleCle();
    setMontant('');
    setErreur('');
    setSens(s);
  };
  const valider = async () => {
    setErreur('');
    try {
      await bougerArgent(sens!, Number(montant), operateur, cle.current);
      setSens(null);
    } catch (e) {
      setErreur(message(e));
    }
  };
  const { rechargeMin, rechargeMax, retraitMin } = config.solde;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      style={{ flex: 1, backgroundColor: c.fond }}
    >
      <View style={{ backgroundColor: c.violet, paddingTop: haut + 20, padding: 24, gap: 4 }}>
        <Titre taille={22} style={{ color: '#FFFFFF' }}>
          Mon solde
        </Titre>
        <Montant taille={sens ? 40 : 60} couleur="#FFFFFF">
          {nombre(solde)}
        </Montant>
        {!sens && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Bouton
              style={{ flex: 1, backgroundColor: '#14121A' }}
              genre="clair"
              encre="#FFFFFF"
              onPress={() => ouvrir('recharge')}
            >
              Recharger
            </Bouton>
            <Bouton style={{ flex: 1 }} genre="clair" onPress={() => ouvrir('retrait')}>
              Retirer
            </Bouton>
          </View>
        )}
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 24, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {sens ? (
          <>
            <Titre taille={24}>{sens === 'recharge' ? 'Recharger' : 'Retirer'}</Titre>
            <Champ
              label="Montant en FCFA"
              keyboardType="number-pad"
              autoFocus
              placeholder={sens === 'recharge' ? '2000' : String(solde)}
              value={montant}
              onChangeText={t => setMontant(t.replace(/\D/g, '').slice(0, 7))}
            />
            <Choix
              label={sens === 'recharge' ? 'Depuis' : 'Vers'}
              options={(['mtn', 'airtel'] as Operateur[]).map(o => [o, config.paiements[o]])}
              valeur={operateur}
              onChange={setOperateur}
            />
            {erreur ? (
              <Erreur>{erreur}</Erreur>
            ) : (
              <Discret>
                {`${sens === 'recharge' ? `De ${nombre(rechargeMin)} à ${nombre(rechargeMax)}` : `À partir de ${nombre(retraitMin)}`} FCFA.${config.demo ? ' Essai : aucun argent réel ne bouge.' : ''}`}
              </Discret>
            )}
            <View style={{ gap: 4 }}>
              <Bouton inactif={!Number(montant)} onPress={valider}>
                {sens === 'recharge' ? 'Recharger' : 'Retirer'}
              </Bouton>
              <Bouton genre="texte" onPress={() => setSens(null)}>
                Annuler
              </Bouton>
            </View>
          </>
        ) : (
          <>
            <Titre taille={20}>Derniers mouvements</Titre>
            <Erreur>{erreur}</Erreur>
            {mouvements.length === 0 && <Discret>Rien pour l’instant.</Discret>}
            {mouvements.map(m => {
              const [titre, detail] = decrire(m);
              return (
                <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: POLICE.fort, fontSize: 16, color: c.encre }}>{titre}</Text>
                    <Discret style={{ fontSize: 14 }}>{detail}</Discret>
                  </View>
                  <Text
                    style={{
                      fontFamily: POLICE.fort,
                      fontSize: 17,
                      color: m.montant > 0 ? c.accent : c.encre,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {signe(m.montant)}
                  </Text>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
