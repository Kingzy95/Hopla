import { useRouter } from 'expo-router';
import { Conversation } from '@/commun/Conversation';
import { usePassager } from '@/passager/etat';

export default function Messages() {
  const router = useRouter();
  const course = usePassager(s => s.course);
  const ouverte = course?.chauffeur && ['acceptee', 'arrivee', 'en_route'].includes(course.statut);
  return (
    <Conversation
      role="passager"
      course={ouverte ? course.id : null}
      avec={course?.chauffeur?.nom ?? ''}
      retour={ouverte ? () => router.navigate('/passager') : undefined}
    />
  );
}
