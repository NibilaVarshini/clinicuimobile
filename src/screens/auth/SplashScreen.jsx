import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Activity } from 'lucide-react-native';
import { colors, spacing } from '../../theme';
import { CLINIC } from '../../constants/config';

export default function SplashScreen() {
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [scale, opacity]);

  return (
    <View style={styles.container} testID="splash-screen">
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <Animated.View style={[styles.center, { opacity, transform: [{ scale }] }]}>
        <View style={styles.logo}>
          <Activity size={48} color={colors.primary} strokeWidth={2.5} />
        </View>
        <Text style={styles.name}>{CLINIC.name}</Text>
        <Text style={styles.tagline}>{CLINIC.tagline}</Text>
      </Animated.View>
      <ActivityIndicator color={colors.white} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  logo: {
    width: 104,
    height: 104,
    borderRadius: 32,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  name: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.3,
  },
  tagline: {
    fontSize: 15,
    color: colors.primaryLight,
    marginTop: spacing.sm,
  },
  loader: {
    position: 'absolute',
    bottom: 64,
  },
});
