import React, { useEffect, useRef, useState } from 'react';
import { TouchableOpacity, Animated, Easing, View, StyleSheet } from 'react-native';
import { Text } from './Text';
import Svg, { Path, Ellipse, Circle, Rect, G, Polygon, Defs, RadialGradient, LinearGradient, Stop } from 'react-native-svg';

export type CharacterType =
  | 'mamaMomi'
  | 'togetherDuo'
  | 'refereeBear'
  | 'panda'
  | 'peacock'
  | 'octopus'
  | 'sloth'
  | 'polarBear'
  | 'monkey'
  | 'fox'
  | 'locked';

interface Props {
  type: CharacterType;
  size?: number;
  showPhone?: boolean;
  cloudHalo?: boolean;
  crown?: boolean;
  interactive?: boolean;
}

import { Momi, Mood } from './Momi';

const REACTIONS = ['✨', '💖', '🔥', '🎉', '👀'];

const MOOD_FOR: Record<CharacterType, Mood> = {
  mamaMomi: 'hi', togetherDuo: 'clap', refereeBear: 'great', panda: 'happy', peacock: 'wow', octopus: 'clap',
  polarBear: 'talk', monkey: 'wink', sloth: 'sleep', fox: 'moody', locked: 'idle',
};

/**
 * Every character in the app is Momi. The other drawings are only for the profile picture the person picks.
 */
export const CharacterAvatar: React.FC<Props & { profile?: boolean; mood?: Mood }> = ({ profile, mood, ...p }) => {
  if (profile && p.type !== 'mamaMomi') return <Drawing {...p} />;
  const size = p.size ?? 140;
  return <Momi mood={mood ?? (profile ? 'idle' : MOOD_FOR[p.type])} size={size} live={!profile && size >= 110} />;
};

const Drawing: React.FC<Props> = ({
  type,
  size = 140,
  showPhone = true,
  cloudHalo = false,
  crown = false,
  interactive = true,
}) => {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const tapAnim = useRef(new Animated.Value(1)).current;
  const [reaction, setReaction] = useState<string | null>(null);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [floatAnim]);

  const handlePress = () => {
    if (!interactive) return;
    Animated.sequence([
      Animated.spring(tapAnim, { toValue: 1.14, friction: 4, useNativeDriver: true }),
      Animated.spring(tapAnim, { toValue: 0.94, friction: 4, useNativeDriver: true }),
      Animated.spring(tapAnim, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
    const emoji = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
    setReaction(emoji);
    setTimeout(() => setReaction(null), 900);
  };

  const translateY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });

  const renderSvg = () => {
    if (type === 'mamaMomi') {
      return (
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <RadialGradient id="wool" cx="45%" cy="32%" r="65%">
              <Stop offset="0%" stopColor="#FFFDF9" />
              <Stop offset="72%" stopColor="#F7EAE0" />
              <Stop offset="100%" stopColor="#E6CEC0" />
            </RadialGradient>
            <LinearGradient id="robe" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFC2D4" />
              <Stop offset="55%" stopColor="#FF9EB5" />
              <Stop offset="100%" stopColor="#F472B6" />
            </LinearGradient>
            <LinearGradient id="sh" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FF994D" />
              <Stop offset="100%" stopColor="#FF7A33" />
            </LinearGradient>
          </Defs>
          {cloudHalo && (
            <G>
              <Ellipse cx={110} cy={148} rx={94} ry={50} fill="#D4F4FA" opacity={0.88} />
              <Circle cx={52} cy={120} r={34} fill="#E6F8FC" opacity={0.9} />
              <Circle cx={168} cy={126} r={30} fill="#D9F5FB" opacity={0.85} />
            </G>
          )}
          <Path d="M52,212 C52,162 72,140 110,140 C148,140 168,162 168,212 Z" fill="url(#robe)" />
          <Path d="M74,145 Q110,192 146,145 L134,212 L86,212 Z" fill="#FFE0EB" opacity={0.65} />
          <Ellipse cx={110} cy={142} rx={34} ry={20} fill="url(#wool)" />
          <Ellipse cx={64} cy={84} rx={14} ry={22} transform="rotate(-24 64 84)" fill="url(#wool)" />
          <Ellipse cx={156} cy={84} rx={14} ry={22} transform="rotate(24 156 84)" fill="url(#wool)" />
          <Circle cx={110} cy={100} r={46} fill="url(#wool)" />
          <Circle cx={76} cy={96} r={22} fill="url(#wool)" />
          <Circle cx={144} cy={96} r={22} fill="url(#wool)" />
          <Circle cx={110} cy={60} r={26} fill="url(#wool)" />
          <Rect x={64} y={42} width={22} height={16} rx={7} transform="rotate(-28 75 50)" fill="#EC4899" />
          <Rect x={98} y={28} width={24} height={17} rx={7.5} fill="#F43F5E" />
          <Rect x={134} y={42} width={22} height={16} rx={7} transform="rotate(28 145 50)" fill="#EC4899" />
          <Ellipse cx={110} cy={120} rx={22} ry={16} fill="#FCE9DA" />
          <Ellipse cx={110} cy={113} rx={6.5} ry={4.5} fill="#3B2A28" />
          <Path d="M103,121 Q110,127 117,121" fill="none" stroke="#3B2A28" strokeWidth={2.6} strokeLinecap="round" />
          <Rect x={70} y={86} width={35} height={22} rx={7} fill="url(#sh)" stroke="#C2410C" strokeWidth={2.4} />
          <Rect x={115} y={86} width={35} height={22} rx={7} fill="url(#sh)" stroke="#C2410C" strokeWidth={2.4} />
          <Path d="M105,94 L115,94" stroke="#C2410C" strokeWidth={3.5} strokeLinecap="round" />
          {showPhone && (
            <G transform="rotate(14 166 158)">
              <Rect x={150} y={132} width={32} height={54} rx={7} fill="#0F172A" />
              <Rect x={153} y={136} width={26} height={46} rx={5} fill="#009D9D" />
              <Ellipse cx={152} cy={166} rx={11} ry={9} fill="url(#wool)" />
            </G>
          )}
        </Svg>
      );
    }

    if (type === 'refereeBear') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Path d="M40,196 C40,148 64,126 100,126 C136,126 160,148 160,196 Z" fill="#FF9EB5" />
          <Circle cx={58} cy={64} r={18} fill="#E0823E" />
          <Circle cx={142} cy={64} r={18} fill="#E0823E" />
          <Ellipse cx={100} cy={96} rx={48} ry={44} fill="#E0823E" />
          <Path d="M54,76 C54,42 146,42 146,76 Z" fill="#16A34A" />
          <Ellipse cx={100} cy={108} rx={22} ry={16} fill="#FDE6CC" />
          <Circle cx={82} cy={91} r={4.8} fill="#1E293B" />
          <Circle cx={118} cy={91} r={4.8} fill="#1E293B" />
          <Ellipse cx={100} cy={102} rx={7} ry={4.5} fill="#3B2314" />
          <Path d="M92,112 Q100,119 108,112" fill="none" stroke="#3B2314" strokeWidth={2.6} strokeLinecap="round" />
        </Svg>
      );
    }

    if (type === 'panda') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Path d="M46,196 C46,148 70,130 100,130 C130,130 154,148 154,196 Z" fill="#1E293B" />
          <Circle cx={58} cy={60} r={20} fill="#1E293B" />
          <Circle cx={142} cy={60} r={20} fill="#1E293B" />
          <Ellipse cx={100} cy={98} rx={52} ry={46} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={2} />
          {crown && (
            <Path d="M74,56 L68,28 L88,42 L100,22 L112,42 L132,28 L126,56 Z" fill="#FFC83D" stroke="#D97706" strokeWidth={2} />
          )}
          <Ellipse cx={76} cy={96} rx={16} ry={13} transform="rotate(-14 76 96)" fill="#1E293B" />
          <Ellipse cx={124} cy={96} rx={16} ry={13} transform="rotate(14 124 96)" fill="#1E293B" />
          <Circle cx={78} cy={95} r={5} fill="#FFFFFF" />
          <Circle cx={122} cy={95} r={5} fill="#FFFFFF" />
          <Ellipse cx={100} cy={112} rx={7.5} ry={5} fill="#0F172A" />
          <Path d="M90,120 Q100,128 110,120" fill="none" stroke="#0F172A" strokeWidth={2.6} strokeLinecap="round" />
        </Svg>
      );
    }

    if (type === 'peacock') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Ellipse cx={72} cy={70} rx={16} ry={40} transform="rotate(-24 72 70)" fill="#10B981" />
          <Ellipse cx={100} cy={58} rx={16} ry={40} fill="#14B8A6" />
          <Ellipse cx={128} cy={70} rx={16} ry={40} transform="rotate(24 128 70)" fill="#0EA5E9" />
          <Ellipse cx={100} cy={148} rx={34} ry={38} fill="#0284C7" />
          <Circle cx={100} cy={100} r={24} fill="#0369A1" />
          <Circle cx={92} cy={98} r={4} fill="#FFFFFF" />
          <Circle cx={108} cy={98} r={4} fill="#FFFFFF" />
          <Polygon points="94,104 106,104 100,115" fill="#FFB800" />
        </Svg>
      );
    }

    if (type === 'octopus') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Path d="M78,150 Q72,184 90,186 Q100,170 98,150" fill="#EC4899" />
          <Path d="M102,150 Q100,184 118,186 Q128,170 122,148" fill="#EC4899" />
          <Circle cx={100} cy={100} r={52} fill="#F472B6" />
          <Circle cx={80} cy={104} r={7} fill="#1E293B" />
          <Circle cx={120} cy={104} r={7} fill="#1E293B" />
          <Path d="M88,118 Q100,130 112,118" fill="none" stroke="#831843" strokeWidth={3} strokeLinecap="round" />
        </Svg>
      );
    }

    if (type === 'sloth') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Circle cx={58} cy={64} r={19} fill="#8D5B4C" />
          <Circle cx={142} cy={64} r={19} fill="#8D5B4C" />
          <Ellipse cx={100} cy={100} rx={50} ry={44} fill="#9C6B5B" />
          <Ellipse cx={100} cy={112} rx={34} ry={24} fill="#E8CFC0" />
          <Circle cx={79} cy={96} r={4} fill="#1E293B" />
          <Circle cx={121} cy={96} r={4} fill="#1E293B" />
          <Path d="M92,118 Q100,124 108,118" fill="none" stroke="#3B2314" strokeWidth={2.5} strokeLinecap="round" />
        </Svg>
      );
    }

    if (type === 'polarBear') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Circle cx={58} cy={66} r={18} fill="#E2EEF5" />
          <Circle cx={142} cy={66} r={18} fill="#E2EEF5" />
          <Ellipse cx={100} cy={102} rx={48} ry={42} fill="#FFFFFF" stroke="#DCEBF3" strokeWidth={2} />
          <Path d="M54,82 C54,36 146,36 146,82 Z" fill="#8B5CF6" />
          <Circle cx={80} cy={102} r={5} fill="#0F172A" />
          <Circle cx={120} cy={102} r={5} fill="#0F172A" />
        </Svg>
      );
    }

    if (type === 'monkey') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Circle cx={48} cy={98} r={20} fill="#B4764B" />
          <Circle cx={152} cy={98} r={20} fill="#B4764B" />
          <Ellipse cx={100} cy={98} rx={48} ry={44} fill="#B4764B" />
          <Ellipse cx={100} cy={110} rx={34} ry={26} fill="#F5D3B3" />
          <Circle cx={82} cy={94} r={5} fill="#1E293B" />
          <Circle cx={118} cy={94} r={5} fill="#1E293B" />
        </Svg>
      );
    }

    if (type === 'fox') {
      return (
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Polygon points="48,90 60,30 96,68" fill="#F97316" />
          <Polygon points="152,90 140,30 104,68" fill="#F97316" />
          <Ellipse cx={100} cy={102} rx={48} ry={40} fill="#F97316" />
          <Circle cx={80} cy={96} r={5} fill="#1E293B" />
          <Circle cx={120} cy={96} r={5} fill="#1E293B" />
        </Svg>
      );
    }

    if (type === 'togetherDuo') {
      return (
        <Svg width={size} height={size * 0.72} viewBox="0 0 240 160">
          <Circle cx={76} cy={78} r={42} fill="#FCE7F3" />
          <Rect x={48} y={66} width={28} height={18} rx={6} fill="#FF7A33" />
          <Rect x={82} y={66} width={28} height={18} rx={6} fill="#FF7A33" />
          <Circle cx={166} cy={84} r={38} fill="#FDECF5" />
          <Rect x={140} y={72} width={24} height={16} rx={6} fill="#1E293B" />
          <Rect x={170} y={72} width={24} height={16} rx={6} fill="#1E293B" />
        </Svg>
      );
    }

    return (
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Circle cx={100} cy={76} r={32} fill="#94A3B8" />
        <Path d="M46,184 C46,136 68,116 100,116 C132,116 154,136 154,184 Z" fill="#94A3B8" />
        <Rect x={74} y={116} width={52} height={38} rx={10} fill="#334155" />
      </Svg>
    );
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={interactive ? 0.9 : 1} style={styles.wrap}>
      <Animated.View style={{ transform: [{ translateY }, { scale: tapAnim }] }}>
        {renderSvg()}
      </Animated.View>
      {reaction && (
        <View style={styles.bubble}>
          <Text style={styles.bubbleText}>{reaction}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  bubble: {
    position: 'absolute',
    top: -6,
    right: -4,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    shadowColor: '#14213D',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  bubbleText: { fontSize: 16 },
});
