// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useState } from 'react';
import { View } from 'react-native';
import type { Avatar, Mood } from './avatars';
import { WebView } from 'react-native-webview';
import { Loader } from './Loader';

export type { Mood };

/** The rig from momi.html. It is always moving; nothing is shown until it has loaded. */
function Rig({ hash, width, height }: { hash: string; width: number; height: number }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <View pointerEvents="none" style={{ width, height }}>
      {!loaded && <Loader size={Math.max(6, Math.min(14, width / 16))} style={{ position: 'absolute', left: 0, right: 0, top: height / 2 - 18 }} />}
      <WebView
        key={hash}
        source={{ uri: `file:///android_asset/momi.html#${hash}` }}
        originWhitelist={['*']}
        allowFileAccess
        scrollEnabled={false}
        androidLayerType="hardware"
        onLoadEnd={() => setTimeout(() => setLoaded(true), 150)}
        style={{ width, height, backgroundColor: 'transparent', opacity: loaded ? 1 : 0 }}
      />
    </View>
  );
}

export const Momi = ({ mood, size }: { mood: Avatar; size: number }) => (
  <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Rig hash={mood} width={size * 1.2} height={(size * 1.2 * 660) / 760} />
  </View>
);

/** Several Momis drawn by a single view, which is much lighter than one view each. */
export const MomiGrid = ({ moods, cols, width, cell }: { moods: Avatar[]; cols: number; width: number; cell: number }) => (
  <Rig hash={`grid:${cols}:${moods.join(',')}`} width={width} height={Math.ceil(moods.length / cols) * cell} />
);
