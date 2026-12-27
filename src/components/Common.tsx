import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { Text } from './Text';
import Svg, { Path, Ellipse, Circle } from 'react-native-svg';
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

export const MomiLogo: React.FC<{ fontSize?: number }> = ({ fontSize = 34 }) => (
  <View style={styles.logoRow}>
    <Text style={[styles.logoText, { fontSize }]}>MOMI</Text>
    <Svg width={28} height={24} viewBox="0 0 28 24" style={{ marginTop: -4, marginLeft: 2 }}>
      <Path d="M5 12C5 9 8 4 8 4s3 5 3 8a3 3 0 1 1-6 0z" fill="#00C4C4" />
      <Path d="M13 8.5C13 6.5 15 3 15 3s2 3.5 2 5.5a2 2 0 1 1-4 0z" fill="#2AD6D6" />
      <Circle cx={21} cy={12} r={2.6} fill="#00B8B8" />
    </Svg>
  </View>
);

export const SplashDrops: React.FC = () => (
  <Svg width={36} height={28} viewBox="0 0 36 28">
    <Ellipse cx={11} cy={12} rx={4} ry={8} transform="rotate(-22 11 12)" fill="#00C4C4" />
    <Ellipse cx={22} cy={10} rx={3.5} ry={7} transform="rotate(14 22 10)" fill="#22D3EE" />
    <Circle cx={28} cy={20} r={3.4} fill="#00B8B8" />
  </Svg>
);

export const CloudFooter: React.FC = () => (
  <View style={styles.cloudFooter} pointerEvents="none">
    <Svg width="100%" height={54} viewBox="0 0 430 68" preserveAspectRatio="none">
      <Path
        d="M0,42 Q40,12 90,32 Q140,50 190,22 Q245,-4 300,26 Q350,52 395,22 Q415,12 430,26 L430,68 L0,68 Z"
        fill="#C9F2F7"
        opacity={0.72}
      />
      <Path
        d="M0,54 Q55,24 120,46 Q190,66 260,34 Q320,10 380,40 Q408,52 430,38 L430,68 L0,68 Z"
        fill="#B5EBF5"
        opacity={0.62}
      />
    </Svg>
  </View>
);

export const BackButton: React.FC<{ fallback: ScreenId }> = ({ fallback }) => {
  const { goBack } = useMomi();
  return (
    <Press onPress={() => goBack(fallback)} style={styles.backBtn} activeOpacity={0.75}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M15 18l-6-6 6-6" stroke={COLORS.navy} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Press>
  );
};

export const TealButton: React.FC<{ label: string; onPress: () => void; style?: any; disabled?: boolean }> = ({ label, onPress, style, disabled }) => (
  <Press onPress={onPress} disabled={disabled} activeOpacity={0.9} style={[styles.btnTealWrap, disabled && { boxShadow: 'none' }, style]}>
    <LinearGradient colors={disabled ? ['#D5E3E7', '#D5E3E7'] : ['#00C4C4', '#00B0B0']} style={styles.btnTeal}>
      <Text style={[styles.btnTealText, disabled && { color: '#8A9BA8' }]}>{label}</Text>
    </LinearGradient>
  </Press>
);

export const OutlineButton: React.FC<{ label: string; onPress: () => void; style?: any }> = ({ label, onPress, style }) => (
  <Press onPress={onPress} activeOpacity={0.85} style={[styles.btnOutline, style]}>
    <Text style={styles.btnOutlineText}>{label}</Text>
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
  logoRow: { flexDirection: 'row', alignItems: 'flex-start' },
  logoText: { fontWeight: '900', letterSpacing: -0.8, color: COLORS.teal },
  cloudFooter: { width: '100%', marginTop: 'auto' },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  btnTealWrap: { borderRadius: 999, boxShadow: '0px 10px 20px rgba(0,184,184,0.28)' },
  btnTeal: { borderRadius: 999, paddingVertical: 15, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  btnTealText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  btnOutline: { backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1.5, borderColor: '#DCECEF', borderRadius: 999, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  btnOutlineText: { color: COLORS.navy, fontWeight: '800', fontSize: 16 },
  blob: { position: 'absolute', borderRadius: 999 },
});
