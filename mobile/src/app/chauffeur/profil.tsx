import { ScrollView, View } from 'react-native';
import { useChauffeur } from '@/chauffeur/etat';
import { Discret, Fort, Page } from '@/commun/composants';
import { DessinVehicule } from '@/commun/dessins';
import { note, telephone } from '@/commun/format';
import { ActionsCompte } from '@/commun/Profil';
import { useConfig, useMoi } from '@/commun/session';

export default function Profil() {
  const moi = useMoi();
  const config = useConfig();
  const etat = useChauffeur();
  if (!moi) return null;
  const vehicule = moi.vehicule ?? 'hop';
  return (
    <Page titre={`${moi.prenom} ${moi.nom.replace(`${moi.prenom} `, '')}`}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, gap: 20 }} showsVerticalScrollIndicator={false}>
        <View>
          <Discret>{`+242 ${telephone(moi.telephone)}`}</Discret>
          <Discret>{config.villes[moi.ville].nom}</Discret>
          <Discret>{etat.note ? `Note ${note(etat.note)} sur 5` : 'Pas encore de note'}</Discret>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <DessinVehicule genre={vehicule} largeur={104} />
          <View style={{ flex: 1 }}>
            <Fort>{moi.plaque ?? ''}</Fort>
            <Discret>{`${config.vehicules[vehicule].nom}, ${moi.modele}`}</Discret>
          </View>
        </View>
        {(etat.enLigne || etat.course) && <Discret>Arrêtez de rouler avant de changer de côté.</Discret>}
        <ActionsCompte bloque={etat.enLigne || !!etat.course} />
      </ScrollView>
    </Page>
  );
}
