import React from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Avatar from '../../components/Avatar';
import useAuth from '../../hooks/useAuth';
import { colors, spacing, typography } from '../../theme';
import { greeting, formatShortDate, todayISO } from '../../utils/date';
import { ROUTES } from '../../navigation/routes';

/** Greeting header used on every role's dashboard. Avatar opens Profile. */
export default function DashboardHeader({ subtitle }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user } = useAuth();
  const first = user.name.replace(/^Dr\.?\s+/i, 'Dr. ').split(' ').slice(0, 2).join(' ');

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.md }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.texts}>
        <Text style={styles.date}>{formatShortDate(todayISO())}</Text>
        <Text style={styles.hello} numberOfLines={1}>
          {greeting()}, {first.startsWith('Dr.') ? first : first.split(' ')[0]}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Pressable onPress={() => navigation.navigate(ROUTES.PROFILE)} accessibilityLabel="Open profile" hitSlop={6}>
        <Avatar name={user.name} size={48} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  texts: {
    flex: 1,
    marginRight: spacing.md,
  },
  date: {
    ...typography.small,
    color: colors.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  hello: {
    ...typography.h2,
    marginTop: 2,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
});
