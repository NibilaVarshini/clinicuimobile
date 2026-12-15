import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, CircleAlert, Info } from 'lucide-react-native';
import { colors, radius, shadows, spacing } from '../theme';

const TYPES = {
  success: { icon: CircleCheck, color: colors.success, bg: colors.successLight },
  error: { icon: CircleAlert, color: colors.danger, bg: colors.dangerLight },
  info: { icon: Info, color: colors.info, bg: colors.infoLight },
};

export default function ToastMessage({ message, type = 'success', onClose }) {
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const t = TYPES[type] || TYPES.info;
  const Icon = t.icon;

  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
  }, [anim]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { top: insets.top + spacing.sm },
        {
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }],
        },
      ]}>
      <Pressable onPress={onClose} style={[styles.toast, { borderLeftColor: t.color }]}>
        <Icon size={20} color={t.color} />
        <Text style={styles.text}>{message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 1000,
    elevation: 20,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    ...shadows.lg,
  },
  text: {
    flex: 1,
    marginLeft: spacing.md,
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
});
