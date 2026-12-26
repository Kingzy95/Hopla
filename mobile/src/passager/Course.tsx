// Écran principal du passager : la carte et son panneau.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BoutonIcone } from '../commun/composants';
import { urgence } from '../commun/dialogue';
import { EcranCarte, LogoCarte } from '../commun/EcranCarte';
import { bornes, coord, decoder } from '../commun/geo';
import { useMoi } from '../commun/session';
import { ARRONDI, POLICE } from '../commun/theme';
import type { Coord, Lieu } from '../commun/types';
import { aller, annulerTrajet, localiser, recentrer, toucher, usePassager } from './etat';
import { Accueil, Choix, ChoixPaiement, EnCours, Fin, Pointer, SansChauffeur } from './panneaux';
import { Recherche } from './Recherche';

export function Course() {
  const ville = useMoi()?.ville;
  const s = usePassager();
  const { course, ecran, voiture } = s;
  if (!ville) return null;

  const trajet = course ?? (ecran === 'choix' || ecran === 'paiement' ? s.estimation : null);
  const suivie = course && ['acceptee', 'arrivee', 'en_route'].includes(course.statut);
  const depart: Lieu | null =
    trajet?.depart ?? (ecran === 'pointer' ? null : s.depart && { ...s.depart, nom: '' });
  const arrivee: Lieu | null = trajet?.arrivee ?? s.pointe;
  const approche = course?.statut === 'acceptee' || course?.statut === 'arrivee';
  // On cadre sur ce qui compte : la voiture qui vient, ou le trajet entier.
  const points: Coord[] =
    course && approche
      ? [coord(course.depart), ...(voiture ? [voiture.p] : [])]
      : trajet
        ? decoder(trajet.trace)
        : s.depart && ecran !== 'pointer'
          ? [coord(s.depart)]
          : [];

  return (
    <View style={{ flex: 1 }}>
      <EcranCarte
        menu={!course && ecran === 'accueil'}
        vue={{
          ville,
          depart: course?.statut === 'en_route' ? null : depart,
          arrivee: approche ? null : arrivee,
          trace: approche ? '' : (trajet?.trace ?? ''),
          voiture: suivie && voiture ? { ...voiture, vehicule: course.vehicule } : null,
          bornes: bornes(points),
          zoom: trajet ? 16 : 14.5,
          recentrer: s.recentrer,
        }}
        onTouche={toucher}
        onRecentrer={course || ecran !== 'accueil' ? recentrer : localiser}
        coin={
          suivie ? (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                urgence(
                  `Je suis avec ${course.chauffeur?.nom}, plaque ${course.chauffeur?.plaque}, vers ${course.arrivee.nom}.`,
                )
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
          ) : course ? null : ecran === 'accueil' ? (
            <LogoCarte />
          ) : (
            <BoutonIcone
              nom="retour"
              label="Retour"
              onPress={() =>
                ecran === 'paiement'
                  ? aller('choix')
                  : ecran === 'pointer'
                    ? aller('recherche', { champ: s.champ })
                    : annulerTrajet()
              }
            />
          )
        }
      >
        {course?.statut === 'terminee' ? (
          <Fin key={course.id} course={course} />
        ) : course?.statut === 'sans_chauffeur' ? (
          <SansChauffeur />
        ) : course ? (
          <EnCours course={course} />
        ) : ecran === 'choix' ? (
          <Choix />
        ) : ecran === 'paiement' ? (
          <ChoixPaiement />
        ) : ecran === 'pointer' ? (
          <Pointer />
        ) : (
          <Accueil />
        )}
      </EcranCarte>
      {!course && ecran === 'recherche' && (
        <View style={StyleSheet.absoluteFill}>
          <Recherche />
        </View>
      )}
    </View>
  );
}
