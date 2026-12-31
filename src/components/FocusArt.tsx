import React from 'react';
import { Image, ImageSourcePropType } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

/** The four icons on the Focus page and the lotus on its tab, from the owner's design. */
export function Lotus({ size = 46, color }: { size?: number; color?: string }) {
  const petal = (d: string, fill: string) => <Path d={d} fill={color ?? fill} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {petal('M24 38C12 40 4 32 3 21c10 0 19 6 21 17z', '#7C9BF5')}
      {petal('M24 38c12 2 20-6 21-17-10 0-19 6-21 17z', '#7C9BF5')}
      {petal('M24 38C13 34 9 24 11 13c9 4 14 13 13 25z', '#5B7CEB')}
      {petal('M24 38c11-4 15-14 13-25-9 4-14 13-13 25z', '#5B7CEB')}
      {petal('M24 39c-8-8-9-20 0-32 9 12 8 24 0 32z', '#93AEFA')}
    </Svg>
  );
}

/** The tomato and lotus on the cards are lifted from the owner's design. */
export const CardArt = ({ source }: { source: ImageSourcePropType }) => <Image source={source} style={{ width: 60, height: 52, marginHorizontal: -4 }} resizeMode="contain" />;

export const Lock = () => (
  <Svg width={46} height={46} viewBox="0 0 48 48">
    <Path d="M14 22v-7a10 10 0 0 1 20 0v7" stroke="#14336B" strokeWidth={5} fill="none" strokeLinecap="round" />
    <Rect x={8} y={20} width={32} height={24} rx={7} fill="#1B3F7F" />
    <Circle cx={24} cy={30} r={3.5} fill="#FFFFFF" />
    <Rect x={22.5} y={31} width={3} height={7} rx={1.5} fill="#FFFFFF" />
  </Svg>
);

export const Target = () => (
  <Svg width={46} height={46} viewBox="0 0 48 48">
    {[[20, '#F4473A'], [15, '#FFFFFF'], [10, '#F4473A'], [5, '#FFFFFF']].map(([r, c]) => <Circle key={r} cx={22} cy={26} r={r as number} fill={c as string} />)}
    <Path d="M22 26L40 8" stroke="#14336B" strokeWidth={3} strokeLinecap="round" />
    <Path d="M36 6l1 6 6 1-5 4-6-1-1-6z" fill="#2F6FE0" />
  </Svg>
);
