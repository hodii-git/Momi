import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { charXml, CHAR_REACTIONS } from './art';
import { APP_ICONS } from './icons';

export const C = { teal: '#00B8B8', dark: '#009D9D', navy: '#14213D', slate: '#64748B', white: '#FFFFFF' };
export const F = { display: 'Fredoka_700Bold', body: 'Nunito_600SemiBold', bold: 'Nunito_800ExtraBold', black: 'Nunito_900Black' };
export const TEAL = ['#1FE0E0', '#00B8B8', '#009D9D'];

export const T = ({ s = 14, f = F.body, c = C.navy, style, ...p }) => <Text {...p} style={[{ fontSize: s, fontFamily: f, color: c }, style]} />;
export const Title = ({ children, s = 25 }) => <T s={s} f={F.display} style={{ textAlign: 'center', lineHeight: s * 1.18 }}>{children}</T>;
export const Sub = ({ children }) => <T c={C.slate} style={{ textAlign: 'center', marginTop: 6 }}>{children}</T>;
export const Row = ({ style, ...p }) => <View {...p} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]} />;

export function Press({ style, children, ...p }) {
  return <Pressable {...p} style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.95 }] }]}>{children}</Pressable>;
}
const glass = { backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1.5, borderColor: C.white, borderRadius: 24, elevation: 2, shadowColor: C.navy, shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } };
export const Card = ({ style, onPress, ...p }) => onPress ? <Press onPress={onPress} style={[glass, { padding: 14 }, style]} {...p} /> : <View {...p} style={[glass, { padding: 14 }, style]} />;

export function Button({ label, onPress, outline }) {
  const text = <T s={16} f={F.bold} c={outline ? C.navy : C.white}>{label}</T>;
  const shape = { borderRadius: 99, paddingVertical: 15, alignItems: 'center' };
  return (
    <Press onPress={onPress} accessibilityRole="button">
      {outline ? <View style={[glass, shape]}>{text}</View> : <LinearGradient colors={TEAL} style={shape}>{text}</LinearGradient>}
    </Press>
  );
}

export function Float({ children, distance = 7, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue) => Animated.timing(v, { toValue, duration: 1800, useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([to(-distance), to(0)]));
    a.start();
    return () => a.stop();
  }, []);
  return <Animated.View style={[style, { transform: [{ translateY: v }] }]}>{children}</Animated.View>;
}

/** A character that wiggles and shows an emoji when tapped. */
export function Char({ type, size, opts = { showPhone: false }, still }) {
  const [emoji, setEmoji] = useState(null);
  const w = useRef(new Animated.Value(0)).current;
  const tap = () => {
    const pool = CHAR_REACTIONS[type] || ['✨'];
    setEmoji(pool[Math.floor(Math.random() * pool.length)]);
    w.setValue(0);
    Animated.timing(w, { toValue: 1, duration: 800, useNativeDriver: true }).start(({ finished }) => finished && setEmoji(null));
  };
  const art = <SvgXml xml={charXml(type, opts)} width={size} height={size} />;
  if (still) return art;
  const rotate = w.interpolate({ inputRange: [0, 0.2, 0.45, 0.7, 1], outputRange: ['0deg', '-6deg', '6deg', '-3deg', '0deg'] });
  return (
    <Pressable onPress={tap}>
      <Animated.View style={{ transform: [{ rotate }] }}>{art}</Animated.View>
      {emoji && <Animated.Text style={{ position: 'absolute', alignSelf: 'center', top: 0, fontSize: 24, transform: [{ translateY: w.interpolate({ inputRange: [0, 1], outputRange: [0, -40] }) }] }}>{emoji}</Animated.Text>}
    </Pressable>
  );
}

const ICON_BG = { tiktok: ['#1A202C', '#070A10'], instagram: ['#FEDA75', '#D62976', '#4F5BD5'], youtube: ['#FF3B30', '#D90000'] };
export const AppIcon = ({ id, size = 32 }) => (
  <LinearGradient colors={ICON_BG[id]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center' }}>
    <SvgXml xml={APP_ICONS[id]} width={size * 0.58} height={size * 0.58} />
  </LinearGradient>
);

export const Round = ({ icon, onPress, label }) => (
  <Press onPress={onPress} accessibilityLabel={label} style={[glass, { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }]}>
    <Ionicons name={icon} size={20} color={C.navy} />
  </Press>
);
export const Chevron = ({ color = C.teal }) => <Ionicons name="chevron-forward" size={18} color={color} />;
export const Bar = ({ pct, colors = TEAL, height = 10, track = '#E6F3F6' }) => (
  <View style={{ height, borderRadius: 99, backgroundColor: track, overflow: 'hidden' }}>
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${pct}%`, height }} />
  </View>
);
export const Banner = ({ bg, style, ...p }) => <Card {...p} style={[{ backgroundColor: bg, borderRadius: 20 }, style]} />;
export const Badge = ({ colors, size = 40, children }) => (
  <LinearGradient colors={colors} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>{children}</LinearGradient>
);
