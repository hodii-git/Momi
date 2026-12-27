import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';

/** A soft edge where the page slides under a fixed bar. Sits just outside the bar. */
export const Fade = ({ edge, height = 24 }: { edge: 'top' | 'bottom'; height?: number }) => (
  <LinearGradient pointerEvents="none"
    colors={edge === 'top' ? ['#F4FCFC', 'rgba(244,252,252,0.8)', 'rgba(244,252,252,0)'] : ['rgba(244,252,252,0)', 'rgba(244,252,252,0.8)', '#F4FCFC']}
    style={[{ position: 'absolute', left: 0, right: 0, height }, edge === 'top' ? { top: '100%' } : { bottom: '100%' }]} />
);
