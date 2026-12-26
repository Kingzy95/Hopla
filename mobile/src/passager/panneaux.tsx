// Ce que montre le panneau blanc à chaque moment, côté passager.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import {
  Action,
  Bouton,
  Discret,
  Erreur,
  Etape,
  Etoiles,
  Fort,
  Ligne,
  Montant,
  Texte,
  Titre,
} from '../commun/composants';
import { DessinVehicule } from '../commun/dessins';
import { appelerNumero, partager } from '../commun/dialogue';
import { distance, fcfa, minutes, nombre, note } from '../commun/format';
import { coord, metres } from '../commun/geo';
import { Icone } from '../commun/icones';
import { useConfig } from '../commun/session';
import { ARRONDI, POLICE, useCouleurs } from '../commun/theme';
import type { CoursePassager, Lieu, Paiement, Vehicule } from '../commun/types';
import {
  aller,
  annulerCourse,
  type Champ,
  choisirLieu,
  choisirPaiement,
  commander,
  fermerCourse,
  monterABord,
  reessayer,
  terminer,
  usePassager,
} from './etat';

export function Accueil() {
  const c = useCouleurs();
  const ville = useConfig();
  const { adresses, horsVille, depart, erreur, calcul } = usePassager();
  const adresse = (champ: Champ, nom: string, icone: 'maison' | 'travail', lieu: Lieu | null) => (
    <Ligne
      icone={<Icone nom={icone} couleur={c.gris} />}
      titre={nom}
      detail={lieu?.nom ?? 'Ajouter une adresse'}
      onPress={() => (lieu ? choisir(lieu) : aller('recherche', { champ }))}
    />
  );
  const choisir = (l: Lieu) => {
    usePassager.setState({ champ: 'arrivee' });
    return choisirLieu(l);
  };
  return (
    <>
      <Titre>Où allez-vous ?</Titre>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Chercher une destination"
        onPress={() => aller('recherche', { champ: 'arrivee' })}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          height: 56,
          paddingHorizontal: 16,
          borderRadius: ARRONDI.bouton,
          backgroundColor: c.champ,
        }}
      >
        <Icone nom="loupe" couleur={c.encre} />
        <Text style={{ fontFamily: POLICE.normal, fontSize: 17, color: c.gris }}>Rue, marché, quartier</Text>
      </Pressable>
      <Erreur>{erreur}</Erreur>
      {calcul && <Discret>Calcul du prix</Discret>}
      {!calcul && horsVille && depart && ville && (
        <Discret>Nous ne vous trouvons pas en ville. Le départ est placé au centre.</Discret>
      )}
      <View>
        {adresse('maison', 'Maison', 'maison', adresses.maison)}
        {adresse('travail', 'Travail', 'travail', adresses.travail)}
        {adresses.recents.slice(0, 1).map(l => (
          <Ligne
            key={l.nom}
            icone={<Icone nom="horloge" couleur={c.gris} />}
            titre={l.nom}
            detail="Dernière destination"
            onPress={() => choisir(l)}
          />
        ))}
      </View>
    </>
  );
}

export function Pointer() {
  const { pointe, champ, erreur } = usePassager();
  return (
    <>
      <Titre taille={24}>{pointe ? pointe.nom : 'Touchez l’endroit sur la carte'}</Titre>
      <Erreur>{erreur}</Erreur>
      <Bouton inactif={!pointe} onPress={() => choisirLieu(pointe!)}>
        {champ === 'depart' ? 'Partir d’ici' : champ === 'arrivee' ? 'Aller ici' : 'Enregistrer'}
      </Bouton>
    </>
  );
}

const ORDRE: Vehicule[] = ['moto', 'hop', 'confort', 'tribu'];
const ICONE_PAIEMENT = { especes: 'billet', mtn: 'mobile', airtel: 'mobile' } as const;
export function Choix() {
  const c = useCouleurs();
  const config = useConfig();
  const { estimation: e, vehicule, paiement, erreur } = usePassager();
  if (!e) return null;
  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        <Titre taille={26}>Votre véhicule</Titre>
        <Discret>{`${distance(e.metres)}, ${minutes(e.secondes)}`}</Discret>
      </View>
      <View style={{ gap: 2 }}>
        {ORDRE.map(v => (
          <Ligne
            key={v}
            choisie={v === vehicule}
            icone={<DessinVehicule genre={v} largeur={80} />}
            titre={config.vehicules[v].nom}
            detail={config.vehicules[v].detail}
            fin={nombre(e.prix[v])}
            onPress={() => usePassager.setState({ vehicule: v })}
          />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Paiement : ${config.paiements[paiement]}. Changer`}
        onPress={() => aller('paiement')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}
      >
        <Icone nom={ICONE_PAIEMENT[paiement]} couleur={c.encre} />
        <Texte style={{ flex: 1 }}>{config.paiements[paiement]}</Texte>
        <Text style={{ fontFamily: POLICE.fort, fontSize: 16, color: c.accent }}>Changer</Text>
      </Pressable>
      <Erreur>{erreur}</Erreur>
      <Bouton
        onPress={commander}
      >{`Commander ${config.vehicules[vehicule].nom}, ${fcfa(e.prix[vehicule])}`}</Bouton>
    </>
  );
}

const DETAIL_PAIEMENT: Record<Paiement, string> = {
  especes: 'À remettre au chauffeur à l’arrivée',
  mtn: 'Débité à l’arrivée',
  airtel: 'Débité à l’arrivée',
};
export function ChoixPaiement() {
  const c = useCouleurs();
  const config = useConfig();
  const actuel = usePassager(s => s.paiement);
  return (
    <>
      <Titre taille={26}>Comment payez-vous ?</Titre>
      <View style={{ gap: 2 }}>
        {(Object.keys(ICONE_PAIEMENT) as Paiement[]).map(p => (
          <Ligne
            key={p}
            choisie={p === actuel}
            icone={<Icone nom={ICONE_PAIEMENT[p]} couleur={p === actuel ? c.accent : c.encre} />}
            titre={config.paiements[p]}
            detail={DETAIL_PAIEMENT[p]}
            onPress={() => choisirPaiement(p)}
          />
        ))}
      </View>
    </>
  );
}

export function EnCours({ course }: { course: CoursePassager }) {
  const { voiture, erreur } = usePassager();
  const config = useConfig();
  const router = useRouter();
  const c = useCouleurs();
  const { statut, chauffeur: h } = course;

  if (statut === 'recherche' || !h)
    return (
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Titre taille={26} style={{ flex: 1 }}>
            Nous cherchons votre chauffeur
          </Titre>
          <ActivityIndicator color={c.accent} />
        </View>
        <Etape titre={course.depart.nom} />
        <Etape
          arrivee
          titre={course.arrivee.nom}
          detail={`${config.vehicules[course.vehicule].nom}, ${fcfa(course.prix)}`}
        />
        <Erreur>{erreur}</Erreur>
        <Bouton genre="second" onPress={annulerCourse}>
          Annuler
        </Bouton>
      </>
    );

  // Distance à vol d'oiseau, corrigée par les détours et la vitesse du trajet calculé : une indication.
  const cible = statut === 'acceptee' ? course.depart : course.arrivee;
  const droit = Math.max(1, metres(coord(course.depart), coord(course.arrivee)));
  const temps = voiture
    ? ` dans ${minutes((metres(voiture.p, coord(cible)) / droit) * course.secondes)}`
    : '';
  const trajet = `Je suis dans une course Hopla avec ${h.nom}, ${h.modele}, plaque ${h.plaque}. Je vais à ${course.arrivee.nom}.`;
  return (
    <>
      <Titre taille={26}>
        {statut === 'acceptee'
          ? `${h.nom} arrive${temps}`
          : statut === 'arrivee'
            ? `${h.nom} vous attend`
            : `Arrivée${temps}`}
      </Titre>
      {statut === 'en_route' && <Etape arrivee titre={course.arrivee.nom} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <DessinVehicule genre={course.vehicule} largeur={104} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: POLICE.titre, fontSize: 20, color: c.encre }}>{h.plaque}</Text>
          <Discret>{h.modele}</Discret>
          <Discret>{h.note ? `Note ${note(h.note)} sur 5` : 'Nouveau chauffeur'}</Discret>
        </View>
      </View>
      {statut !== 'en_route' && (
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}
        >
          <Texte style={{ flex: 1, maxWidth: 190 }}>Votre code à donner en montant</Texte>
          <Text
            style={{
              fontFamily: POLICE.titre,
              fontSize: 38,
              letterSpacing: 4,
              color: c.accent,
              fontVariant: ['tabular-nums'],
            }}
          >
            {course.code}
          </Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Action nom="tel" onPress={() => appelerNumero(`+242${h.telephone}`)}>
          Appeler
        </Action>
        <Action nom="messages" onPress={() => router.navigate('/passager/messages')}>
          Écrire
        </Action>
        <Action nom="partage" onPress={() => partager(trajet)}>
          Partager
        </Action>
      </View>
      <Erreur>{erreur}</Erreur>
      {statut === 'arrivee' && h.robot && <Bouton onPress={monterABord}>Je suis à bord</Bouton>}
      {statut !== 'en_route' && (
        <Bouton genre="texte" onPress={annulerCourse}>
          Annuler la course
        </Bouton>
      )}
    </>
  );
}

export function SansChauffeur() {
  return (
    <>
      <Titre taille={26}>Aucun chauffeur libre près de vous</Titre>
      <Discret>Réessayez dans un instant, ou choisissez un autre véhicule.</Discret>
      <Bouton onPress={reessayer}>Réessayer</Bouton>
      <Bouton genre="texte" onPress={fermerCourse}>
        Retour à l’accueil
      </Bouton>
    </>
  );
}

export function Fin({ course }: { course: CoursePassager }) {
  const [valeur, setValeur] = useState(0);
  const config = useConfig();
  const erreur = usePassager(s => s.erreur);
  const nom = course.chauffeur?.nom ?? 'votre chauffeur';
  return (
    <>
      <View>
        <Titre taille={26}>Vous êtes à destination</Titre>
        <Montant>{nombre(course.prix)}</Montant>
        <Texte>
          {course.paiement === 'especes'
            ? `À remettre à ${nom} en espèces`
            : `Payé avec ${config.paiements[course.paiement]}${config.demo ? ', en simulation' : ''}`}
        </Texte>
      </View>
      <Etape titre={course.depart.nom} />
      <Etape arrivee titre={course.arrivee.nom} />
      <View style={{ gap: 4 }}>
        <Fort>{`Notez ${nom}`}</Fort>
        <Etoiles valeur={valeur} onChange={setValeur} />
      </View>
      <Erreur>{erreur}</Erreur>
      <Bouton onPress={() => terminer(valeur)}>Terminer</Bouton>
    </>
  );
}
