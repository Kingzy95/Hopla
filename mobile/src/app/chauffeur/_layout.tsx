import { Redirect } from 'expo-router';
import { useEffect } from 'react';
import { suivre, useChauffeur } from '@/chauffeur/etat';
import { Menu } from '@/commun/Menu';
import { useConfig, useSession } from '@/commun/session';

export default function Chauffeur() {
  const jeton = useSession(s => (s.role === 'chauffeur' ? s.comptes.chauffeur?.jeton : undefined));
  const ports = useConfig().portsChauffeur;
  const occupe = useChauffeur(s => !!(s.course || s.offre || s.finie));
  useEffect(() => (jeton ? suivre(jeton, ports) : undefined), [jeton, ports]);
  if (!jeton) return <Redirect href="/" />;
  return (
    <Menu
      cache={occupe}
      onglets={[
        { name: 'index', titre: 'Conduire', icone: 'conduire' },
        { name: 'courses', titre: 'Courses', icone: 'courses' },
        { name: 'solde', titre: 'Solde', icone: 'solde' },
        { name: 'profil', titre: 'Profil', icone: 'profil' },
      ]}
      autres={['messages']}
    />
  );
}
