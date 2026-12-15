import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Activity, CalendarCheck, ClipboardList, Dumbbell } from 'lucide-react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, radius, shadows, spacing, typography } from '../../theme';
import { CLINIC } from '../../constants/config';
import { ROUTES } from '../../navigation/routes';

const FEATURES = [
  { icon: CalendarCheck, title: 'Easy appointments', text: 'Book, reschedule and track visits' },
  { icon: ClipboardList, title: 'Complete records', text: 'Consultations and prescriptions in one place' },
  { icon: Dumbbell, title: 'Guided recovery', text: 'Personal exercise plans and progress' },
];

function HeroArt() {
  return (
    <View style={styles.hero}>
      <Svg width="100%" height="100%" viewBox="0 0 320 220" style={StyleSheet.absoluteFill}>
        <Circle cx="260" cy="40" r="70" fill={colors.primaryLight} opacity={0.6} />
        <Circle cx="50" cy="190" r="55" fill={colors.secondary} />
        <Path d="M0 150 C 80 110, 160 190, 320 130 L 320 220 L 0 220 Z" fill={colors.secondary} opacity={0.7} />
      </Svg>
      <View style={styles.heroBadge}>
        <Activity size={56} color={colors.primary} strokeWidth={2.4} />
      </View>
    </View>
  );
}

export default function WelcomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <HeroArt />
        <Text style={styles.title}>Welcome to{'\n'}{CLINIC.name}</Text>
        <Text style={styles.subtitle}>
          Your physiotherapy care, connected — for patients, doctors and clinic staff.
        </Text>
        <View style={styles.features}>
          {FEATURES.map(f => (
            <View key={f.title} style={styles.feature}>
              <View style={styles.featureIcon}>
                <f.icon size={20} color={colors.primary} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureSub}>{f.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton title="Get Started" onPress={() => navigation.navigate(ROUTES.LOGIN)} testID="welcome-get-started" />
        <PrimaryButton
          title="Create an account"
          variant="outline"
          onPress={() => navigation.navigate(ROUTES.REGISTER)}
          style={styles.secondaryButton}
          testID="welcome-register"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  secondaryButton: {
    marginTop: spacing.md,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
  },
  hero: {
    height: 220,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxl,
    ...shadows.sm,
  },
  heroBadge: {
    width: 110,
    height: 110,
    borderRadius: 34,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.sm,
    lineHeight: 22,
  },
  features: {
    marginTop: spacing.xxl,
    gap: spacing.md,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadows.sm,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    ...typography.title,
  },
  featureSub: {
    ...typography.caption,
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: spacing.xl,
  },
});
