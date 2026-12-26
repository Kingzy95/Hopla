// Ce que montre le panneau blanc à chaque moment, côté chauffeur.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  Bouton,
  Discret,
  Erreur,
  Etape,
  Etoiles,
  Fort,
  Montant,
  Texte,
  SaisieCode,
  Titre,
  useClavier,
} from '../commun/composants';
import { appelerNumero } from '../commun/dialogue';
import { distance, fcfa, minutes, nombre, note } from '../commun/format';
import { useConfig } from '../commun/session';
import { useCouleurs } from '../commun/theme';
import type { CourseChauffeur, Offre } from '../commun/types';
import {
  abandonner,
  accepter,
  arreter,
  commencer,
  continuer,
  demarrerCourse,
  finirCourse,
  refuser,
  signalerArrivee,
  useChauffeur,
} from './etat';

export function Attente() {
  const { enLigne, gains, erreur, simulee, solde } = useChauffeur();
  return (
    <>
      <View>
        <Titre taille={26}>{enLigne ? 'En attente d’une course' : 'Prêt à rouler ?'}</Titre>
        <Discret>
          {gains.courses
            ? `${fcfa(gains.net)} gagnés aujourd’hui, en ${gains.courses} course${gains.courses > 1 ? 's' : ''}`
            : 'Aucune course aujourd’hui'}
        </Discret>
      </View>
      {enLigne && simulee && <Discret>Position simulée : vous n’êtes pas dans la ville.</Discret>}
      {solde < 200 && <Discret>Solde bas : rechargez pour recevoir les courses en espèces.</Discret>}
      <Erreur>{erreur}</Erreur>
      {enLigne ? (
        <Bouton genre="second" onPress={arreter}>
          Arrêter
        </Bouton>
      ) : (
        <Bouton onPress={commencer}>Commencer</Bouton>
      )}
    </>
  );
}

export function Proposition({ offre }: { offre: Offre & { fin: number } }) {
  const c = useCouleurs();
  const config = useConfig();
  const [maintenant, setMaintenant] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setMaintenant(Date.now()), 200);
    return () => clearInterval(t);
  }, []);
  const reste = Math.max(0, offre.fin - maintenant);
  const s = Math.ceil(reste / 1000);
  return (
    <>
      <View
        accessible
        accessibilityLabel={`Il reste ${s} secondes pour répondre`}
        style={{ height: 6, borderRadius: 3, backgroundColor: c.champ, overflow: 'hidden' }}
      >
        <View
          style={{
            height: 6,
            width: `${Math.min(100, (reste / offre.duree) * 100)}%`,
            backgroundColor: c.accent,
          }}
        />
      </View>
      <View>
        <Montant unite="FCFA pour vous" taille={46}>
          {nombre(offre.gain)}
        </Montant>
        <Discret>{`Le client paie ${nombre(offre.prix)}, dont ${nombre(offre.commission)} de commission.`}</Discret>
      </View>
      <Etape titre={offre.depart.nom} detail={`À ${distance(offre.distance)} de vous`} />
      <Etape
        arrivee
        titre={offre.arrivee.nom}
        detail={`Trajet de ${minutes(offre.secondes)}, ${distance(offre.metres)}`}
      />
      <Texte>
        {`${offre.nom}${offre.note ? `, note ${note(offre.note)} sur 5` : ''}, paie ${offre.paiement === 'especes' ? 'en espèces' : `avec ${config.paiements[offre.paiement]}`}`}
      </Texte>
      <View style={{ gap: 10 }}>
        <Bouton onPress={accepter}>{`Accepter, ${s} s`}</Bouton>
        <Bouton genre="second" onPress={refuser}>
          Refuser
        </Bouton>
      </View>
    </>
  );
}

export function EnCourse({ course }: { course: CourseChauffeur }) {
  const router = useRouter();
  const erreur = useChauffeur(s => s.erreur);
  const [code, setCode] = useState('');
  const clavier = useClavier();
  const { nom, telephone } = course.passager;
  const contact = (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Action nom="tel" onPress={() => appelerNumero(`+242${telephone}`)}>
        Appeler
      </Action>
      <Action nom="messages" onPress={() => router.navigate('/chauffeur/messages')}>
        Écrire
      </Action>
    </View>
  );
  if (course.statut === 'acceptee')
    return (
      <>
        <Titre taille={26}>{`Allez chercher ${nom}`}</Titre>
        <Etape titre={course.depart.nom} />
        {contact}
        <Erreur>{erreur}</Erreur>
        <View style={{ gap: 4 }}>
          <Bouton onPress={signalerArrivee}>Je suis arrivé</Bouton>
          <Bouton genre="texte" onPress={abandonner}>
            Abandonner la course
          </Bouton>
        </View>
      </>
    );
  if (course.statut === 'arrivee')
    return (
      <>
        <View>
          <Titre taille={26}>{`Le code de ${nom}`}</Titre>
          <Discret>Demandez-le avant de démarrer, pour être sûr du bon passager.</Discret>
        </View>
        <SaisieCode longueur={4} valeur={code} onChange={setCode} />
        {!clavier && contact}
        <Erreur>{erreur}</Erreur>
        <View style={{ gap: 4 }}>
          <Bouton inactif={code.length < 4} onPress={() => demarrerCourse(code).then(() => setCode(''))}>
            Démarrer la course
          </Bouton>
          <Bouton genre="texte" onPress={abandonner}>
            Abandonner la course
          </Bouton>
        </View>
      </>
    );
  return (
    <>
      <Titre taille={26}>{`Déposez ${nom}`}</Titre>
      <Etape
        arrivee
        titre={course.arrivee.nom}
        detail={`${distance(course.metres)}, ${minutes(course.secondes)}`}
      />
      <Erreur>{erreur}</Erreur>
      <Bouton onPress={finirCourse}>Terminer la course</Bouton>
    </>
  );
}

export function Fin({ course }: { course: CourseChauffeur }) {
  const config = useConfig();
  const [valeur, setValeur] = useState(0);
  const especes = course.paiement === 'especes';
  return (
    <>
      <View>
        <Titre taille={26}>{especes ? 'Encaissez la course' : 'Course payée'}</Titre>
        <Montant>{nombre(especes ? course.prix : course.gain)}</Montant>
        <Texte>
          {especes
            ? `En espèces. ${nombre(course.commission)} de commission retirés de votre solde.`
            : `Versés sur votre solde, payés avec ${config.paiements[course.paiement]}.`}
        </Texte>
      </View>
      <View style={{ gap: 4 }}>
        <Fort>{`Notez ${course.passager.nom}`}</Fort>
        <Etoiles valeur={valeur} onChange={setValeur} />
      </View>
      <Bouton onPress={() => continuer(valeur)}>Continuer</Bouton>
    </>
  );
}
