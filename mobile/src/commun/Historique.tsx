// Liste des courses terminées.
import { ScrollView } from 'react-native';
import { Discret, Ligne, Page } from './composants';
import { DessinVehicule } from './dessins';
import { heure, jour, nombre } from './format';
import type { CourseChauffeur, CoursePassager } from './types';

export function Historique({
  courses,
  net,
}: {
  courses: (CoursePassager | CourseChauffeur)[];
  net?: boolean;
}) {
  return (
    <Page titre="Vos courses">
      <ScrollView contentContainerStyle={{ paddingBottom: 24, gap: 4 }} showsVerticalScrollIndicator={false}>
        {courses.length === 0 && <Discret>Vos courses terminées apparaîtront ici.</Discret>}
        {courses.map(c => (
          <Ligne
            key={c.id}
            icone={<DessinVehicule genre={c.vehicule} largeur={64} />}
            titre={c.arrivee.nom}
            detail={`${jour(c.termineeLe ?? c.creeLe)}, ${heure(c.termineeLe ?? c.creeLe)}`}
            fin={nombre(net && 'gain' in c ? c.gain : c.prix)}
          />
        ))}
      </ScrollView>
    </Page>
  );
}
