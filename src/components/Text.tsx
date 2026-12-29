// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { Text as RNText, TextInput as RNTextInput, TextProps, TextInputProps, Platform } from 'react-native';

// One font on every phone, and the phone's text-size setting does not reflow the design
const base = { fontFamily: Platform.OS === 'web' ? undefined : 'Inter', includeFontPadding: false } as const;
export const Text = ({ style, ...p }: TextProps) => <RNText allowFontScaling={false} {...p} style={[base, style]} />;
export const TextInput = ({ style, ...p }: TextInputProps) => <RNTextInput allowFontScaling={false} {...p} style={[base, style]} />;
