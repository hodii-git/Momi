import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { STILLS, Mood } from './stills';

export type { Mood };

/** The live Momi rig. A still of the same pose shows until it has loaded, and serves small sizes. */
export const Momi: React.FC<{ mood: Mood; size: number; live?: boolean }> = ({ mood, size, live }) => {
  const [loaded, setLoaded] = useState(false);
  const width = size * 1.2;
  const height = (width * 660) / 760;
  return (
    <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width, height }}>
        {!(live && loaded) && <Image source={STILLS[mood]} style={{ width, height }} resizeMode="contain" />}
        {live && (
          <WebView
            key={mood}
            source={{ uri: `file:///android_asset/momi.html#${mood}` }}
            originWhitelist={['*']}
            allowFileAccess
            scrollEnabled={false}
            androidLayerType="hardware"
            onLoadEnd={() => setTimeout(() => setLoaded(true), 250)}
            style={{ position: 'absolute', width, height, backgroundColor: 'transparent', opacity: loaded ? 1 : 0 }}
          />
        )}
      </View>
    </View>
  );
};
