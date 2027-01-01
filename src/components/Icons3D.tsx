import React from 'react';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Glossy raised icons to sit beside the ones from the owner's design: a soft shadow, a darker side, a lit face and a shine. */
const Grad = ({ id, from, to }: { id: string; from: string; to: string }) => (
  <LinearGradient id={id} x1="0" y1="0" x2="0.4" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient>
);
const Shadow = () => <Ellipse cx={32} cy={59} rx={20} ry={3.5} fill="#1B3F7F" opacity={0.12} />;

export function PauseIcon({ size, paused }: { size: number; paused: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs><Grad id="pf" from={paused ? '#FFC65C' : '#9D8CFF'} to={paused ? '#F4763A' : '#5B47D6'} /></Defs>
      <Shadow />
      <Rect x={8} y={10} width={48} height={48} rx={22} fill={paused ? '#C9551F' : '#3F2EA8'} />
      <Rect x={8} y={6} width={48} height={48} rx={22} fill="url(#pf)" />
      <Ellipse cx={26} cy={16} rx={13} ry={6} fill="#FFFFFF" opacity={0.3} />
      {paused
        ? <Path d="M22 17h20v3c0 5-6 7-6 10s6 5 6 10v3H22v-3c0-5 6-7 6-10s-6-5-6-10z" fill="#FFFFFF" />
        : <><Rect x={22} y={19} width={7.5} height={23} rx={3.7} fill="#FFFFFF" /><Rect x={34.5} y={19} width={7.5} height={23} rx={3.7} fill="#FFFFFF" /></>}
    </Svg>
  );
}

export function WebIcon({ size }: { size: number }) {
  const shield = 'M32 4l22 8v17c0 14-9 23-22 28C19 52 10 43 10 29V12z';
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs><Grad id="wf" from="#5FD8F5" to="#1769D6" /></Defs>
      <Shadow />
      <Path d={shield} fill="#0F479C" transform="translate(0 3)" />
      <Path d={shield} fill="url(#wf)" />
      <Path d="M32 9l17 6.5V26c-10-4-24-3-34 3V15.500z" fill="#FFFFFF" opacity={0.22} />
      <Path d="M21 31l8 8 15-16" stroke="#FFFFFF" strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

export function AppsIcon({ size }: { size: number }) {
  const tiles: [number, number, string, string, string][] = [[7, 6, '#FF9C8A', '#F2476A', '#C22E50'], [34, 6, '#FFD66B', '#FF9F1C', '#D17A06'], [7, 33, '#6FE3C4', '#10B39A', '#087F6E'], [34, 33, '#8FB4FF', '#4A6CF0', '#2F49BC']];
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>{tiles.map(([x, y, from, to]) => <Grad key={`g${x}${y}`} id={`a${x}${y}`} from={from} to={to} />)}</Defs>
      <Shadow />
      {tiles.map(([x, y, , , side]) => (
        <React.Fragment key={`${x}${y}`}>
          <Rect x={x} y={y + 3} width={23} height={23} rx={7.5} fill={side} />
          <Rect x={x} y={y} width={23} height={23} rx={7.5} fill={`url(#a${x}${y})`} />
          <Ellipse cx={x + 9} cy={y + 5.5} rx={6} ry={3} fill="#FFFFFF" opacity={0.38} />
        </React.Fragment>
      ))}
    </Svg>
  );
}
