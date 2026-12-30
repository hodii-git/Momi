// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import Svg, { Circle, Path, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';

/** The green cup on the time-saved card, with a cream sprout on it. */
export const Trophy = ({ size = 70, gold }: { size?: number; gold?: boolean }) => {
  const [main, dark, light, emblem] = gold ? ['#FFC21A', '#E89A00', '#FFD54D', '#FFF3BF'] : ['#48CC10', '#35AD0E', '#5BD91C', '#EAFBA8'];
  return (
  <Svg width={size} height={size * 1.12} viewBox="0 0 100 112">
    <Path d="M24 18H9C6 18 4 20 4 23C4 41 14 52 31 54L33 45C21 43 14 37 13 27H24Z M76 18H91C94 18 96 20 96 23C96 41 86 52 69 54L67 45C79 43 86 37 87 27H76Z" fill={main} />
    <Path d="M22 10H78V36C78 58 66 72 50 72C34 72 22 58 22 36Z" fill={main} />
    <Rect x={19} y={4} width={62} height={11} rx={5.5} fill={light} />
    <Path d="M44 70H56L58 92H42Z" fill={dark} />
    <Rect x={28} y={89} width={44} height={11} rx={5.5} fill={main} />
    <Rect x={23} y={99} width={54} height={10} rx={5} fill={dark} />
    <Path d="M50 54V36 M50 42C40 43 36 36 35 29C43 28 49 33 50 42Z M50 40C50 31 56 26 65 27C64 35 59 40 50 40Z" fill={emblem} stroke={emblem} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
  );
};

export const Mail = ({ size = 44 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 44 44">
    <Circle cx={22} cy={22} r={22} fill="#03C0DE" />
    <Rect x={11} y={14} width={22} height={16} rx={2.5} fill="#FFFFFF" />
    <Path d="M12 15.5L22 23L32 15.5 M12 28.5L19 21.5 M32 28.5L25 21.5" stroke="#03B4D4" strokeWidth={2} fill="none" strokeLinecap="round" />
  </Svg>
);

export const Alert = ({ size = 46, good }: { size?: number; good?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 46 46">
    <Circle cx={23} cy={23} r={23} fill={good ? '#22B84E' : '#FE4243'} />
    {good ? <Path d="M13 24L20 31L33 17" stroke="#FFFFFF" strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      : <><Rect x={20.5} y={11} width={5} height={16} rx={2.5} fill="#FFFFFF" /><Circle cx={23} cy={33.5} r={3} fill="#FFFFFF" /></>}
  </Svg>
);

const METALS = { 1: ['#FFD54D', '#E89A00'], 2: ['#E3EAF2', '#9AA9BC'], 3: ['#F4B183', '#C0713A'] } as const;

/** A badge for a top-three finish: a ribbon, a medal in gold, silver or bronze, and a star. */
export const Medal = ({ rank, size = 48 }: { rank: 1 | 2 | 3; size?: number }) => {
  const [light, dark] = METALS[rank];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d="M13 2H22L27 18H18Z M35 2H26L21 18H30Z" fill="#05C3D1" />
      <Circle cx={24} cy={30} r={16} fill={dark} />
      <Circle cx={24} cy={30} r={12.5} fill={light} />
      <Path d="M24 21.5L26.4 27L32.3 27.6L27.9 31.5L29.2 37.3L24 34.3L18.8 37.3L20.1 31.5L15.7 27.6L21.6 27Z" fill="#FFFFFF" />
    </Svg>
  );
};

// A twelve-scallop rosette, the outline of a verified badge
const SEAL = (() => {
  const at = (r: number, i: number) => `${(20 + r * Math.cos((i * Math.PI) / 12)).toFixed(2)} ${(20 + r * Math.sin((i * Math.PI) / 12)).toFixed(2)}`;
  let d = `M${at(17.6, 0)}`;
  for (let i = 0; i < 24; i += 2) d += `Q${at(22, i + 1)} ${at(17.6, i + 2)}`;
  return d + 'Z';
})();

/** A verified-style badge: a tick for a day won, a cross for a day lost. */
export const Seal = ({ lost, size = 36 }: { lost: boolean; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 40 40">
    <Defs>
      <LinearGradient id={lost ? 'lost' : 'won'} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={lost ? '#FFB199' : '#2AF5C4'} />
        <Stop offset="1" stopColor={lost ? '#FF5E78' : '#00B8B8'} />
      </LinearGradient>
    </Defs>
    <Path d={SEAL} fill={`url(#${lost ? 'lost' : 'won'})`} />
    <Path d={lost ? 'M14 14L26 26M26 14L14 26' : 'M12.5 20.5L18 26L28 15'} stroke="#FFFFFF" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
