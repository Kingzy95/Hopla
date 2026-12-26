import { Redirect } from 'expo-router';
import { useEffect } from 'react';
import { Menu } from '@/commun/Menu';
import { useMessages } from '@/commun/messages';
import { useSession } from '@/commun/session';
import { suivre, usePassager } from '@/passager/etat';

export default function Passager() {
  const jeton = useSession(s => (s.role === 'passager' ? s.comptes.passager?.jeton : undefined));
  const occupe = usePassager(s => !!s.course || s.ecran !== 'accueil');
  const nonLus = useMessages(s => s.nonLus);
  useEffect(() => (jeton ? suivre(jeton) : undefined), [jeton]);
  if (!jeton) return <Redirect href="/" />;
  return (
    <Menu
      cache={occupe}
      onglets={[
        { name: 'index', titre: 'Accueil', icone: 'accueil' },
        { name: 'courses', titre: 'Courses', icone: 'courses' },
        { name: 'messages', titre: 'Messages', icone: 'messages', badge: nonLus },
        { name: 'profil', titre: 'Profil', icone: 'profil' },
      ]}
    />
  );
}
