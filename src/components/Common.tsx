import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { Text } from './Text';
import Svg, { G, Path, Circle } from 'react-native-svg';
import { Wave } from './Wave';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenId } from '../types';
import { useMomi } from '../context/MomiContext';
import { Press } from './Motion';

export const COLORS = {
  teal: '#00B8B8',
  tealDark: '#009D9D',
  navy: '#14213D',
  slate: '#64748B',
  mintTop: '#E6F7F7',
  mintMid: '#F4FCFC',
  pinkRobe: '#FF9EB5',
  orangeShades: '#FF7A33',
  yellow: '#FFC83D',
  greenBg: '#D6F5E3',
  greenFg: '#22C55E',
  redBg: '#FEE8E8',
  redFg: '#EF4444',
  lavenderBg: '#EDE9FE',
  lavenderFg: '#8B5CF6',
};

/** The rounded MOMi wordmark, drawn so it is sharp at any size. */
export const MomiLogo: React.FC<{ fontSize?: number }> = ({ fontSize = 34 }) => {
  const h = fontSize * 1.56;
  return (
    <Svg width={h * (184 / 64)} height={h} viewBox="0 0 184 64">
      <G stroke="#05BFC9" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <Path d="M9 52V23L25 39L41 23V52" />
        <Circle cx={70} cy={37.5} r={14.5} />
        <Path d="M99 52V23L115 39L131 23V52" />
        <Path d="M153 29V52" />
      </G>
      <Path d="M152 17L149 6" stroke="#05BFC9" strokeWidth={6.5} strokeLinecap="round" />
      <Path d="M160 19L170 7" stroke="#22D3DE" strokeWidth={6} strokeLinecap="round" />
      <Path d="M165 25L177 21" stroke="#05BFC9" strokeWidth={5} strokeLinecap="round" />
    </Svg>
  );
};

export const SplashDrops: React.FC = () => (
  <Svg width={36} height={32} viewBox="0 0 36 32">
    <Path d="M9 14L6 4" stroke="#12CBD6" strokeWidth={6} strokeLinecap="round" />
    <Path d="M17 17L25 7" stroke="#22D3DE" strokeWidth={6} strokeLinecap="round" />
    <Path d="M21 25L31 24" stroke="#05BFC9" strokeWidth={6} strokeLinecap="round" />
  </Svg>
);

export const CloudFooter: React.FC = () => (
  <View style={styles.cloudFooter} pointerEvents="none">
    <Wave />
  </View>
);

export const BackButton: React.FC<{ fallback: ScreenId }> = ({ fallback }) => {
  const { goBack } = useMomi();
  return (
    <Press onPress={() => goBack(fallback)} style={styles.backBtn} activeOpacity={0.75}>
      <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
        <Path d="M15 18l-6-6 6-6" stroke={COLORS.navy} strokeWidth={2.7} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Press>
  );
};

/** A soft band of light that crosses the big button now and then. */
function Sheen() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.delay(2600),
      Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View pointerEvents="none" style={[styles.sheen, { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-90, 420] }) }, { skewX: '-18deg' }] }]}>
      <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} style={{ flex: 1 }} />
    </Animated.View>
  );
}

export const TealButton: React.FC<{ label: string; onPress: () => void; style?: any; disabled?: boolean; big?: boolean }> = ({ label, onPress, style, disabled, big }) => (
  <Press onPress={onPress} disabled={disabled} activeOpacity={0.9} style={[styles.btnTealWrap, disabled && { boxShadow: 'none' }, style]}>
    <LinearGradient colors={disabled ? ['#D5E3E7', '#D5E3E7'] : big ? ['#07C7D1', '#01BCC8'] : ['#00C4C4', '#00B0B0']} style={[styles.btnTeal, big && styles.btnBig]}>
      {big && !disabled && <Sheen />}
      <Text style={[styles.btnTealText, big && styles.btnBigText, disabled && { color: '#8A9BA8' }]}>{label}</Text>
    </LinearGradient>
  </Press>
);

export const OutlineButton: React.FC<{ label: string; onPress: () => void; style?: any; textStyle?: any }> = ({ label, onPress, style, textStyle }) => (
  <Press onPress={onPress} activeOpacity={0.85} style={[styles.btnOutline, style]}>
    <Text style={[styles.btnOutlineText, textStyle]}>{label}</Text>
  </Press>
);

export const AmbientBlobs: React.FC = () => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 5000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 5000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [anim]);

  const tx = anim.interpolate({ inputRange: [0, 1], outputRange: [-10, 14] });
  const ty = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -16] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          styles.blob,
          { top: -40, left: -50, width: 220, height: 220, backgroundColor: 'rgba(0, 196, 196, 0.14)', transform: [{ translateX: tx }, { translateY: ty }] },
        ]}
      />
      <Animated.View
        style={[
          styles.blob,
          { bottom: 80, right: -60, width: 240, height: 240, backgroundColor: 'rgba(255, 158, 181, 0.14)', transform: [{ translateX: Animated.multiply(tx, -1) }, { translateY: ty }] },
        ]}
      />
    </View>
  );
};

export const AppIcon: React.FC<{ type: 'tiktok' | 'instagram' | 'youtube'; size?: number }> = ({ type, size = 48 }) => {
  const radius = Math.round(size * 0.29);
  if (type === 'tiktok') {
    return (
      <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: '#0B0F17', alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24">
          <Path d="M16.6 5.8A4.2 4.2 0 0 1 15.5 3h-3v12.2a2.5 2.5 0 1 1-1.7-2.4V9.7a5.5 5.5 0 1 0 4.7 5.5V9.1a7.2 7.2 0 0 0 4.2 1.3V7.5a4.2 4.2 0 0 1-3.1-1.7z" fill="#25F4EE" transform="translate(-0.7,-0.4)" />
          <Path d="M16.6 5.8A4.2 4.2 0 0 1 15.5 3h-3v12.2a2.5 2.5 0 1 1-1.7-2.4V9.7a5.5 5.5 0 1 0 4.7 5.5V9.1a7.2 7.2 0 0 0 4.2 1.3V7.5a4.2 4.2 0 0 1-3.1-1.7z" fill="#FE2C55" transform="translate(0.7,0.4)" />
          <Path d="M16.6 5.8A4.2 4.2 0 0 1 15.5 3h-3v12.2a2.5 2.5 0 1 1-1.7-2.4V9.7a5.5 5.5 0 1 0 4.7 5.5V9.1a7.2 7.2 0 0 0 4.2 1.3V7.5a4.2 4.2 0 0 1-3.1-1.7z" fill="#FFFFFF" />
        </Svg>
      </View>
    );
  }
  if (type === 'instagram') {
    return (
      <LinearGradient
        start={{ x: 0.1, y: 1 }}
        end={{ x: 0.9, y: 0 }}
        colors={['#FEDA75', '#FA7E1E', '#D62976', '#962FBF', '#4F5BD5']}
        style={{ width: size, height: size, borderRadius: radius, alignItems: 'center', justifyContent: 'center' }}
      >
        <Svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none">
          <Path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" stroke="#FFF" strokeWidth={2} />
          <Circle cx={12} cy={12} r={3.6} stroke="#FFF" strokeWidth={2} />
          <Circle cx={17.2} cy={6.8} r={1} fill="#FFF" />
        </Svg>
      </LinearGradient>
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: '#FF0000', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24">
        <Path d="M10 8.5l6 3.5-6 3.5v-7z" fill="#FFFFFF" />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  cloudFooter: { width: '100%', marginTop: 'auto' },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  btnTealWrap: { borderRadius: 999, boxShadow: '0px 10px 20px rgba(0,184,184,0.28)' },
  btnTeal: { borderRadius: 999, paddingVertical: 15, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  btnTealText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  btnOutline: { backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1.5, borderColor: '#DCECEF', borderRadius: 999, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  btnOutlineText: { color: COLORS.navy, fontWeight: '800', fontSize: 16 },
  btnBig: { height: 68, paddingVertical: 0, overflow: 'hidden' },
  btnBigText: { fontSize: 21, fontWeight: '700' },
  sheen: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 70 },
  blob: { position: 'absolute', borderRadius: 999 },
});
