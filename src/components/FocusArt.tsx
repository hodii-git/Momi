import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** The lotus on the Focus tab. The card icons are pictures taken from the owner's design. */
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
