import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Historique } from '@/commun/Historique';
import { synchroniser, usePassager } from '@/passager/etat';

export default function Courses() {
  useFocusEffect(useCallback(() => void synchroniser(), []));
  return <Historique courses={usePassager(s => s.historique)} />;
}
