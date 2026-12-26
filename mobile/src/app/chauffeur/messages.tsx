import { useRouter } from 'expo-router';
import { useChauffeur } from '@/chauffeur/etat';
import { Conversation } from '@/commun/Conversation';

export default function Messages() {
  const router = useRouter();
  const course = useChauffeur(s => s.course);
  return (
    <Conversation
      role="chauffeur"
      course={course?.id ?? null}
      avec={course?.passager.nom ?? ''}
      retour={() => router.navigate('/chauffeur')}
    />
  );
}
