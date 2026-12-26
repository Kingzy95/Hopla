import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Choix, Discret, Erreur, Ligne, Page } from '@/commun/composants';
import { telephone } from '@/commun/format';
import { Icone } from '@/commun/icones';
import { ActionsCompte } from '@/commun/Profil';
import { message } from '@/commun/serveur';
import { changerVille, useConfig, useMoi } from '@/commun/session';
import { useCouleurs } from '@/commun/theme';
import type { Ville } from '@/commun/types';
import { aller, usePassager } from '@/passager/etat';

export default function Profil() {
  const moi = useMoi();
  const config = useConfig();
  const c = useCouleurs();
  const router = useRouter();
  const { adresses, course } = usePassager();
  const [erreur, setErreur] = useState('');
  if (!moi) return null;
  const modifier = (champ: 'maison' | 'travail') => () => {
    if (course) return setErreur('Terminez votre course avant de changer vos adresses.');
    aller('recherche', { champ });
    router.navigate('/passager');
  };
  const ville = (v: Ville) => {
    if (course) return setErreur('Terminez votre course avant de changer de ville.');
    if (v !== moi.ville) changerVille(v).catch(e => setErreur(message(e)));
  };
  return (
    <Page titre={`${moi.prenom} ${moi.nom.replace(`${moi.prenom} `, '')}`}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, gap: 20 }} showsVerticalScrollIndicator={false}>
        <Discret>{`+242 ${telephone(moi.telephone)}`}</Discret>
        <Choix
          label="Votre ville"
          options={(Object.keys(config.villes) as Ville[]).map(v => [v, config.villes[v].nom])}
          valeur={moi.ville}
          onChange={ville}
        />
        <View>
          <Ligne
            icone={<Icone nom="maison" couleur={c.gris} />}
            titre="Maison"
            detail={adresses.maison?.nom ?? 'Ajouter une adresse'}
            onPress={modifier('maison')}
          />
          <Ligne
            icone={<Icone nom="travail" couleur={c.gris} />}
            titre="Travail"
            detail={adresses.travail?.nom ?? 'Ajouter une adresse'}
            onPress={modifier('travail')}
          />
        </View>
        <Erreur>{erreur}</Erreur>
        <ActionsCompte />
      </ScrollView>
    </Page>
  );
}
