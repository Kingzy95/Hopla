import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { synchroniser, useChauffeur } from '@/chauffeur/etat';
import { Historique } from '@/commun/Historique';

export default function Courses() {
  useFocusEffect(useCallback(() => void synchroniser(), []));
  return <Historique net courses={useChauffeur(s => s.historique)} />;
}
