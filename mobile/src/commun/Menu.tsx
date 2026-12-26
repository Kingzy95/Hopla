// Barre du bas.
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icone, type NomIcone } from './icones';
import { POLICE, useCouleurs } from './theme';

export type Onglet = { name: string; titre: string; icone: NomIcone; badge?: number };
export function Menu({
  onglets,
  cache,
  autres = [],
}: {
  onglets: Onglet[];
  cache: boolean;
  autres?: string[];
}) {
  const c = useCouleurs();
  const bas = useSafeAreaInsets().bottom;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.gris,
        tabBarLabelStyle: { fontFamily: POLICE.moyen, fontSize: 12 },
        tabBarBadgeStyle: { backgroundColor: c.accent, color: c.fond, fontFamily: POLICE.fort, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: c.fond,
          borderTopWidth: 0,
          elevation: 0,
          height: 56 + Math.max(bas, 8),
          paddingTop: 4,
          paddingBottom: Math.max(bas, 8),
        },
        sceneStyle: { backgroundColor: c.fond },
      }}
    >
      {onglets.map((o, i) => (
        <Tabs.Screen
          key={o.name}
          name={o.name}
          options={{
            title: o.titre,
            tabBarBadge: o.badge || undefined,
            tabBarIcon: ({ color }) => <Icone nom={o.icone} couleur={String(color)} />,
            // Sur l'écran de la carte, le menu laisse la place à la course.
            ...(i === 0 && cache ? { tabBarStyle: { display: 'none' } } : {}),
          }}
        />
      ))}
      {autres.map(name => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
