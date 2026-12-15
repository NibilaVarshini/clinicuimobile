import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { initials } from '../utils/id';

const PALETTE = [
  [colors.primaryLight, colors.primaryDark],
  [colors.infoLight, colors.info],
  [colors.warningLight, '#B07A0C'],
  [colors.successLight, colors.success],
  ['#F1E8FD', '#7B4FCF'],
];

export default function Avatar({ name = '', size = 44, style }) {
  const index = name.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % PALETTE.length;
  const [bg, fg] = PALETTE[index];
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        style,
      ]}>
      <Text style={[styles.text, { color: fg, fontSize: size * 0.38 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '700',
  },
});
