// Véhicules de profil et logo provisoire.
import { Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { POLICE } from './theme';
import type { Vehicule } from './types';

const VITRE = '#DCE6EE';
const PHARE = '#FFE9A8';
const Roue = ({ x, y = 44, r = 8.5 }: { x: number; y?: number; r?: number }) => (
  <>
    <Circle cx={x} cy={y} r={r} fill="#14121A" stroke="#5F5B6B" strokeWidth={0.8} />
    <Circle cx={x} cy={y} r={r * 0.45} fill="#D9D7DF" />
  </>
);
function Berline({
  haut,
  bas,
  vitre = VITRE,
  enseigne,
}: {
  haut: string;
  bas: string;
  vitre?: string;
  enseigne?: boolean;
}) {
  return (
    <>
      {enseigne && <Path d="M51 6.5h18l2 5H49z" fill="#FFFFFF" stroke={bas} strokeWidth={1.5} />}
      <Path
        d="M5 44V36Q6 30 15 28.5L28 26L40 14.5Q43.5 11 49 11H70Q76 11 80 14.5L92 26L106 28.5Q115 30.5 115 38V44Z"
        fill={haut}
      />
      <Path d="M5 38H115V44H5Z" fill={bas} />
      <Path d="M34 26L44 16.5Q46 15 49 15H58V26ZM62 15H70Q74 15 76.5 17L86 26H62Z" fill={vitre} />
      <Path d="M108 30.5h6.2q.8 2 .8 4.5h-7z" fill={PHARE} />
      <Path d="M5 31.5h4v4H5z" fill="#E2574C" />
      <Roue x={30} />
      <Roue x={91} />
    </>
  );
}
const DESSINS: Record<Vehicule | 'blanche', React.ReactNode> = {
  hop: <Berline haut="#6C3BFF" bas="#4B22C9" enseigne />,
  confort: <Berline haut="#2B2833" bas="#14121A" />,
  blanche: <Berline haut="#FFFFFF" bas="#D9D7DF" vitre="#14121A" />,
  tribu: (
    <>
      <Path d="M5 44V13Q5 7 11 7H74Q80 7 84 11L99 25L109 28Q115 30 115 37V44Z" fill="#8A8694" />
      <Path d="M5 38H115V44H5Z" fill="#5F5B6B" />
      <Path d="M11 12H32V24H11ZM36 12H57V24H36ZM61 12H73Q77 12 79.5 14.5L89 24H61Z" fill={VITRE} />
      <Path d="M108 30h6.2q.8 2 .8 4.5h-7z" fill={PHARE} />
      <Roue x={29} />
      <Roue x={91} />
    </>
  ),
  moto: (
    <>
      <Roue x={30} y={43} r={10.5} />
      <Roue x={92} y={43} r={10.5} />
      <G fill="none" stroke="#5F5B6B" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M30 43L48 30H72M92 43L80 14" />
        <Path d="M72 12H83" />
      </G>
      <Path d="M44 43H68L76 29H50Z" fill="#8A8694" />
      <Path d="M50 29Q58 17 74 20L80 24L74 31H52Z" fill="#6C3BFF" />
      <Path d="M20 24Q34 19 52 24L50 30H34Q24 30 20 24Z" fill="#2B2833" />
      <Path d="M82 17h6v6h-5z" fill={PHARE} />
    </>
  ),
};
export const DessinVehicule = ({ genre, largeur }: { genre: Vehicule | 'blanche'; largeur: number }) => (
  <View aria-hidden>
    <Svg width={largeur} height={(largeur * 56) / 120} viewBox="0 0 120 56">
      {DESSINS[genre]}
    </Svg>
  </View>
);

export const Logo = ({ arc, encre }: { arc: string; encre: string }) => (
  <View accessible accessibilityLabel="Hopla" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <Svg width={40} height={26} viewBox="0 0 34 22">
      <Path d="M5 17Q17-9 29 17" fill="none" stroke={arc} strokeWidth={5} strokeLinecap="round" />
      <Circle cx={5} cy={17} r={5} fill={encre} />
      <Rect x={24} y={12} width={10} height={10} rx={2} fill={encre} />
    </Svg>
    <Text style={{ fontFamily: POLICE.titre, fontSize: 26, color: encre }}>Hopla</Text>
  </View>
);
