import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { TriangleAlert, CircleHelp } from 'lucide-react-native';
import PrimaryButton from './PrimaryButton';
import { colors, radius, shadows, spacing, typography } from '../theme';

export default function ConfirmationDialog({
  visible,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  const Icon = destructive ? TriangleAlert : CircleHelp;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.dialog} onPress={() => {}}>
          <View style={[styles.iconWrap, destructive && styles.iconWrapDanger]}>
            <Icon size={26} color={destructive ? colors.danger : colors.primary} />
          </View>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.actions}>
            <PrimaryButton title={cancelText} variant="outline" onPress={onCancel} style={styles.btn} />
            <PrimaryButton
              title={confirmText}
              variant={destructive ? 'danger' : 'filled'}
              onPress={onConfirm}
              style={styles.btn}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    alignItems: 'center',
    ...shadows.lg,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconWrapDanger: {
    backgroundColor: colors.dangerLight,
  },
  title: {
    ...typography.h3,
    textAlign: 'center',
  },
  message: {
    ...typography.body,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    marginTop: spacing.xxl,
    gap: spacing.md,
    alignSelf: 'stretch',
  },
  btn: {
    flex: 1,
  },
});
