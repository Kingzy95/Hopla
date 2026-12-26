// Connexion par numéro, puis création du compte la première fois.
import { type ReactNode, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bouton,
  BoutonIcone,
  Champ,
  Choix,
  Discret,
  Erreur,
  Ligne,
  Saisie,
  SaisieCode,
  Titre,
} from './composants';
import { DessinVehicule, Logo } from './dessins';
import { telephone } from './format';
import { appeler, message, Probleme } from './serveur';
import { choisirRole, entrer, useConfig, useSession } from './session';
import { ARRONDI, MARGE, POLICE, useCouleurs } from './theme';
import type { Moi, Vehicule, Ville } from './types';

type Etape = 'numero' | 'code' | 'profil' | 'vehicule';
const chiffres = (t: string, n: number) => t.replace(/\D/g, '').slice(0, n);
const dateSaisie = (n: string) => [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');

export function Connexion() {
  const c = useCouleurs();
  const bords = useSafeAreaInsets();
  const config = useConfig();
  const role = useSession(s => s.role);
  const autre = role === 'passager' ? 'chauffeur' : 'passager';
  const connu = useSession(s => s.comptes[autre]?.utilisateur);
  const [etape, setEtape] = useState<Etape>('numero');
  const [erreur, setErreur] = useState('');
  const [tel, setTel] = useState(connu?.telephone ?? '');
  const [code, setCode] = useState('');
  const [envoi, setEnvoi] = useState<{ defi: string; codeDemo?: string } | null>(null);
  const [inscription, setInscription] = useState('');
  const [profil, setProfil] = useState({
    prenom: connu?.prenom ?? '',
    nom: connu?.nom.replace(`${connu.prenom} `, '') ?? '',
    naissance: '', // huit chiffres : jour, mois, année
    ville: (connu?.ville ?? 'brazzaville') as Ville,
    vehicule: 'hop' as Vehicule,
    modele: '',
    plaque: '',
    gilet: '',
  });
  const changer = (k: keyof typeof profil) => (v: string) => setProfil(p => ({ ...p, [k]: v }));
  const tenter = (f: () => Promise<void>) => async () => {
    setErreur('');
    try {
      await f();
    } catch (e) {
      setErreur(message(e));
      if (e instanceof Probleme && ['code_expire', 'trop_essais'].includes(e.code)) setEtape('numero');
      if (e instanceof Probleme && ['prenom', 'nom', 'naissance', 'age'].includes(e.code)) setEtape('profil');
    }
  };
  const demanderCode = tenter(async () => {
    setEnvoi(await appeler('/api/connexion/code', { telephone: tel, role }));
    setCode('');
    setEtape('code');
  });
  const verifier = tenter(async () => {
    const r = await appeler<Moi | { nouveau: true; inscription: string }>('/api/connexion', {
      defi: envoi!.defi,
      code,
      role,
    });
    if ('jeton' in r) return entrer(role, r);
    setInscription(r.inscription);
    setEtape('profil');
  });
  const creer = tenter(async () => {
    const { naissance: n, ...p } = profil;
    entrer(
      role,
      await appeler<Moi>('/api/inscription', {
        inscription,
        ...p,
        naissance: `${n.slice(4)}-${n.slice(2, 4)}-${n.slice(0, 2)}`,
      }),
    );
  });
  const suite = async () => {
    if (!profil.prenom.trim() || !profil.nom.trim()) return setErreur('Indiquez votre prénom et votre nom.');
    if (profil.naissance.length !== 8) return setErreur('Indiquez votre date de naissance.');
    if (role === 'passager') return creer();
    setErreur('');
    setEtape('vehicule');
  };

  if (etape === 'numero')
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        style={{ flex: 1, backgroundColor: c.fond }}
      >
        <View
          style={{
            flex: 1,
            minHeight: 190,
            backgroundColor: c.violet,
            paddingTop: bords.top + 16,
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          <View style={{ paddingHorizontal: 24 }}>
            <Logo arc="#FFFFFF" encre="#FFFFFF" />
          </View>
          <View style={{ alignItems: 'center' }}>
            <View style={{ marginBottom: -9, zIndex: 1 }}>
              <DessinVehicule genre={role === 'passager' ? 'blanche' : 'confort'} largeur={300} />
            </View>
            <Svg width="100%" height={60} preserveAspectRatio="none" viewBox="0 0 390 60">
              <Path d="M0 0H390V60H0Z" fill="#14121A" />
              <Path d="M14 32H74M114 32H174M214 32H274M314 32H374" stroke="#FFFFFF" strokeWidth={4} />
            </Svg>
          </View>
        </View>
        <View style={{ padding: 24, paddingBottom: Math.max(bords.bottom, 16) + 4, gap: 16 }}>
          <Titre>{role === 'passager' ? 'Votre numéro de téléphone' : 'Conduire avec Hopla'}</Titre>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View
              style={{
                width: 84,
                height: 56,
                borderRadius: ARRONDI.champ,
                backgroundColor: c.champ,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: POLICE.moyen, fontSize: 18, color: c.encre }}>+242</Text>
            </View>
            <Saisie
              accessibilityLabel="Numéro de téléphone"
              placeholder="06 555 01 23"
              keyboardType="number-pad"
              textContentType="telephoneNumber"
              autoComplete="tel-national"
              value={telephone(tel)}
              onChangeText={t => setTel(chiffres(t, 9))}
              onSubmitEditing={demanderCode}
              style={{ flex: 1, height: 56, fontSize: 20 }}
            />
          </View>
          {erreur ? <Erreur>{erreur}</Erreur> : <Discret>Nous vous envoyons un code par SMS.</Discret>}
          <View style={{ gap: 4 }}>
            <Bouton inactif={tel.length < 9} onPress={demanderCode}>
              Recevoir le code
            </Bouton>
            <Bouton genre="texte" onPress={() => choisirRole(autre)}>
              {role === 'passager' ? 'Conduire avec Hopla' : 'Je suis passager'}
            </Bouton>
          </View>
        </View>
      </KeyboardAvoidingView>
    );

  const page = (
    titre: string,
    retour: () => void,
    contenu: ReactNode,
    bouton: string,
    action: () => unknown,
    aide?: string,
    pret = true,
  ) => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      style={{ flex: 1, backgroundColor: c.fond, paddingTop: bords.top + 8 }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          gap: 20,
          paddingHorizontal: MARGE + 4,
          paddingBottom: Math.max(bords.bottom, 16) + 8,
        }}
      >
        <BoutonIcone nom="retour" label="Retour" onPress={retour} style={{ marginLeft: -12 }} />
        <Titre>{titre}</Titre>
        {contenu}
        <View style={{ marginTop: 'auto', gap: 14 }}>
          {erreur ? <Erreur>{erreur}</Erreur> : aide ? <Discret>{aide}</Discret> : null}
          <Bouton inactif={!pret} onPress={action}>
            {bouton}
          </Bouton>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
  const revenir = (e: Etape) => () => {
    setErreur('');
    setEtape(e);
  };

  if (etape === 'code')
    return page(
      'Votre code',
      revenir('numero'),
      <>
        <Discret>{`Envoyé au +242 ${telephone(tel)}`}</Discret>
        <SaisieCode longueur={6} valeur={code} onChange={setCode} autoFocus />
        {envoi?.codeDemo && <Discret>{`Essai sans SMS : votre code est ${envoi.codeDemo}`}</Discret>}
      </>,
      'Continuer',
      verifier,
      undefined,
      code.length === 6,
    );

  if (etape === 'profil') {
    return page(
      'Créez votre compte',
      revenir('numero'),
      <>
        <Champ
          label="Prénom"
          autoComplete="given-name"
          textContentType="givenName"
          maxLength={40}
          value={profil.prenom}
          onChangeText={changer('prenom')}
        />
        <Champ
          label="Nom"
          autoComplete="family-name"
          textContentType="familyName"
          maxLength={40}
          value={profil.nom}
          onChangeText={changer('nom')}
        />
        <Champ
          label="Date de naissance"
          placeholder="JJ/MM/AAAA"
          keyboardType="number-pad"
          value={dateSaisie(profil.naissance)}
          onChangeText={t => {
            const n = chiffres(t, 8);
            changer('naissance')(n);
            // Ce clavier n'a pas de touche « OK » : on le ferme quand la date est complète.
            if (n.length === 8 && profil.naissance.length < 8) Keyboard.dismiss();
          }}
        />
        <Choix
          label="Votre ville"
          options={(Object.keys(config.villes) as Ville[]).map(v => [v, config.villes[v].nom])}
          valeur={profil.ville}
          onChange={changer('ville')}
        />
      </>,
      role === 'passager' ? 'Créer mon compte' : 'Continuer',
      suite,
      role === 'passager'
        ? 'Les chauffeurs verront seulement votre prénom.'
        : 'Les passagers verront seulement votre prénom.',
    );
  }
  return page(
    'Votre véhicule',
    revenir('profil'),
    <>
      <View style={{ gap: 2 }}>
        {(['moto', 'hop', 'confort', 'tribu'] as Vehicule[]).map(v => (
          <Ligne
            key={v}
            choisie={v === profil.vehicule}
            icone={<DessinVehicule genre={v} largeur={72} />}
            titre={config.vehicules[v].nom}
            detail={config.vehicules[v].detail}
            onPress={() => changer('vehicule')(v)}
          />
        ))}
      </View>
      <Champ
        label="Modèle et couleur"
        placeholder="Toyota Corolla grise"
        maxLength={40}
        value={profil.modele}
        onChangeText={changer('modele')}
      />
      <Champ
        label="Plaque"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={14}
        value={profil.plaque}
        onChangeText={changer('plaque')}
      />
      {profil.vehicule === 'moto' && (
        <Champ
          label="Numéro de gilet"
          maxLength={12}
          autoCorrect={false}
          value={profil.gilet}
          onChangeText={changer('gilet')}
        />
      )}
    </>,
    'Créer mon compte',
    creer,
    undefined,
    !!profil.modele.trim() && !!profil.plaque.trim(),
  );
}
