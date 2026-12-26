// Écran principal du chauffeur : la carte et son panneau.
import { Pressable, Text, View } from 'react-native';
import { urgence } from '../commun/dialogue';
import { EcranCarte, LogoCarte } from '../commun/EcranCarte';
import { bornes, coord, decoder } from '../commun/geo';
import { useConfig, useMoi } from '../commun/session';
import { ARRONDI, POLICE, useCouleurs } from '../commun/theme';
import type { Coord } from '../commun/types';
import { Dossier } from './Dossier';
import { recentrer, useChauffeur } from './etat';
import { Attente, EnCourse, Fin, Proposition } from './panneaux';

export function Conduire() {
  const c = useCouleurs();
  const moi = useMoi();
  const config = useConfig();
  const s = useChauffeur();
  if (!moi) return null;
  if (!s.charge) return <View style={{ flex: 1, backgroundColor: c.fond }} />;
  if (s.statut !== 'valide') return <Dossier />;

  const { course, offre, position } = s;
  const trajet = course ?? offre;
  const enRoute = course?.statut === 'en_route';
  const points: Coord[] = [
    ...(position ? [position.p] : []),
    ...(enRoute
      ? decoder(course.trace)
      : course
        ? [coord(course.depart)]
        : offre
          ? [coord(offre.depart), coord(offre.arrivee)]
          : []),
  ];
  return (
    <EcranCarte
      menu={!trajet && !s.finie}
      onRecentrer={recentrer}
      vue={{
        ville: moi.ville,
        depart: enRoute ? null : trajet?.depart,
        arrivee: course && !enRoute ? null : trajet?.arrivee,
        trace: enRoute ? course.trace : '',
        approche: course?.statut === 'acceptee' ? s.approche : '',
        voiture: position ? { ...position, vehicule: moi.vehicule ?? 'hop' } : null,
        bornes: bornes(points.length ? points : [config.villes[moi.ville].centre]),
        zoom: trajet ? 16 : 14.5,
        recentrer: s.recentrer,
      }}
      coin={
        course ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              urgence(`Je conduis une course Hopla vers ${course.arrivee.nom}, plaque ${moi.plaque}.`)
            }
            style={{
              height: 48,
              paddingHorizontal: 16,
              borderRadius: ARRONDI.bouton,
              backgroundColor: '#C2261C',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontFamily: POLICE.fort, fontSize: 16, color: '#FFFFFF' }}>Urgence</Text>
          </Pressable>
        ) : (
          <LogoCarte />
        )
      }
    >
      {course ? (
        <EnCourse key={course.id} course={course} />
      ) : s.finie ? (
        <Fin key={s.finie.id} course={s.finie} />
      ) : offre ? (
        <Proposition offre={offre} />
      ) : (
        <Attente />
      )}
    </EcranCarte>
  );
}
