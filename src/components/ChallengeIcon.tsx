// Plan and rules: BUILD_PLAN.md at the repository root. The picture for a challenge: the app it is about.
import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppIcon } from './Common';

type Of = 'all' | 'tiktok' | 'instagram' | 'youtube' | undefined;

/** An app's own icon; the three together for "social apps"; a trophy for a ranked challenge. */
export function ChallengeIcon({ app, size = 46 }: { app: Of; size?: number }) {
  if (app === 'tiktok' || app === 'instagram' || app === 'youtube') return <AppIcon type={app} size={size} />;
  if (app === 'all') {
    const small = Math.round(size * 0.42), at = (x: number, y: number) => ({ position: 'absolute' as const, left: size * x, top: size * y });
    return (
      <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.29), backgroundColor: '#E6F8FA' }} accessibilityLabel="Social apps">
        <View style={at(0.08, 0.08)}><AppIcon type="tiktok" size={small} /></View>
        <View style={at(0.5, 0.08)}><AppIcon type="instagram" size={small} /></View>
        <View style={at(0.29, 0.5)}><AppIcon type="youtube" size={small} /></View>
      </View>
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.29), backgroundColor: '#E6F8FA', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name="trophy" size={size * 0.5} color="#00A9B5" />
    </View>
  );
}
