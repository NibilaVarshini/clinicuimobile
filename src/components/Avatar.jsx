import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { initials } from '../utils/id';

const PALETTE = [
  [colors.primaryLight, colors.primaryDark],
  [colors.infoLight, colors.info],
  [colors.warningLight, '#B07A0C'],
  [colors.successLight, colors.success],
  ['#F1E8FD', '#7B4FCF'],
];

export default function Avatar({ name = '', size = 44, uri, style }) {
  const index = name.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % PALETTE.length;
  const [bg, fg] = PALETTE[index];
  const frame = [
    styles.base,
    { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
    style,
  ];

  if (uri) {
    return <Image source={{ uri }} style={frame} accessibilityLabel={name ? `${name} photo` : 'Profile photo'} />;
  }

  return (
    <View style={frame}>
      <Text style={[styles.text, { color: fg, fontSize: size * 0.38 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  text: {
    fontWeight: '700',
  },
});
