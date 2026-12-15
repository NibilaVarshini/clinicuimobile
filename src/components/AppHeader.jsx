import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { colors, spacing, typography } from '../theme';

/**
 * Screen header. `back` shows a back arrow (navigation.goBack by default).
 * `right` renders actions on the right.
 */
export default function AppHeader({ title, subtitle, back = false, onBack, right, large = false, style }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const handleBack = () => {
    if (onBack) onBack();
    else if (navigation.canGoBack()) navigation.goBack();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }, style]}>
      <View style={styles.row}>
        {back ? (
          <Pressable onPress={handleBack} style={styles.back} hitSlop={10} accessibilityLabel="Go back">
            <ChevronLeft size={24} color={colors.text} />
          </Pressable>
        ) : null}
        <View style={styles.titles}>
          <Text style={large ? styles.titleLarge : styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

export function HeaderIconButton({ icon: Icon, onPress, label, color = colors.text }) {
  return (
    <Pressable onPress={onPress} style={styles.iconButton} hitSlop={6} accessibilityLabel={label}>
      <Icon size={20} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  titles: {
    flex: 1,
  },
  title: {
    ...typography.h3,
  },
  titleLarge: {
    ...typography.h2,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
});
