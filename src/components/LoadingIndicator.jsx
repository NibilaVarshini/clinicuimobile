import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

export default function LoadingIndicator({ label = 'Loading…', fullScreen = true, style }) {
  return (
    <View style={[fullScreen ? styles.full : styles.inline, style]}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  full: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  inline: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  label: {
    ...typography.caption,
    marginTop: spacing.md,
  },
});
