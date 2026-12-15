import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Inbox, CircleAlert } from 'lucide-react-native';
import PrimaryButton from './PrimaryButton';
import { colors, spacing, typography } from '../theme';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction,
  variant = 'empty',
  style,
}) {
  const isError = variant === 'error';
  const IconComp = isError ? CircleAlert : Icon;
  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconWrap, isError && styles.iconWrapError]}>
        <IconComp size={32} color={isError ? colors.danger : colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <PrimaryButton
          title={actionLabel}
          onPress={onAction}
          variant={isError ? 'outline' : 'soft'}
          size="sm"
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry, style }) {
  return (
    <EmptyState
      variant="error"
      title="Couldn't load data"
      message={message}
      actionLabel={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xxl,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconWrapError: {
    backgroundColor: colors.dangerLight,
  },
  title: {
    ...typography.title,
    textAlign: 'center',
  },
  message: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  button: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
});
