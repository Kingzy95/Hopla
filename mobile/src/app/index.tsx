// Envoie vers la connexion, le côté passager ou le côté chauffeur.
import { Redirect } from 'expo-router';
import { Connexion } from '@/commun/Connexion';
import { useSession } from '@/commun/session';

export default function Entree() {
  const role = useSession(s => s.role);
  const connecte = useSession(s => !!s.comptes[s.role]);
  return connecte ? <Redirect href={`/${role}`} /> : <Connexion key={role} />;
}
