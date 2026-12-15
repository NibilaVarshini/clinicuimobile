import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { MailCheck } from 'lucide-react-native';
import AuthLayout from './AuthLayout';
import PrimaryButton from '../../components/PrimaryButton';
import useToast from '../../hooks/useToast';
import * as authService from '../../services/authService';
import { otpSchema } from '../../utils/validation';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';

const LENGTH = 6;
const RESEND_SECONDS = 30;

function OtpBoxes({ value, onChange, error }) {
  const inputRef = useRef(null);
  return (
    <Pressable onPress={() => inputRef.current?.focus()}>
      <View style={styles.boxes}>
        {Array.from({ length: LENGTH }).map((_, i) => {
          const active = i === Math.min(value.length, LENGTH - 1);
          return (
            <View key={i} style={[styles.box, active && styles.boxActive, !!error && styles.boxError]}>
              <Text style={styles.digit}>{value[i] || ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={t => onChange(t.replace(/\D/g, '').slice(0, LENGTH))}
        keyboardType="number-pad"
        maxLength={LENGTH}
        autoFocus
        style={styles.hiddenInput}
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        testID="otp-input"
      />
    </Pressable>
  );
}

export default function OtpVerificationScreen({ navigation, route }) {
  const { email } = route.params || {};
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const { control, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: yupResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const t = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const onSubmit = async ({ otp }) => {
    setSubmitting(true);
    try {
      const resetToken = await authService.verifyOtp(email, otp);
      navigation.navigate(ROUTES.RESET_PASSWORD, { email, resetToken });
    } catch (e) {
      setError('otp', { message: e.message });
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    try {
      await authService.requestPasswordReset(email);
      setSeconds(RESEND_SECONDS);
      toast.info('A new code has been sent');
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <AuthLayout
      icon={MailCheck}
      title="Verify your email"
      subtitle={`Enter the 6-digit code sent to ${email || 'your email'}.`}
      onBack={() => navigation.goBack()}>
      <Controller
        control={control}
        name="otp"
        render={({ field: { onChange, value } }) => (
          <OtpBoxes value={value} onChange={onChange} error={errors.otp?.message} />
        )}
      />
      {errors.otp ? <Text style={styles.error}>{errors.otp.message}</Text> : null}

      <PrimaryButton title="Verify" onPress={handleSubmit(onSubmit)} loading={submitting} style={styles.button} />

      <View style={styles.resendRow}>
        <Text style={styles.resendText}>Didn't get the code? </Text>
        {seconds > 0 ? (
          <Text style={styles.timer}>Resend in {seconds}s</Text>
        ) : (
          <Pressable onPress={resend} hitSlop={8}>
            <Text style={styles.resend}>Resend</Text>
          </Pressable>
        )}
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  box: {
    width: '14.5%',
    aspectRatio: 0.85,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    borderColor: colors.primary,
  },
  boxError: {
    borderColor: colors.danger,
  },
  digit: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  error: {
    color: colors.danger,
    fontSize: 12,
    marginTop: spacing.sm,
  },
  button: {
    marginTop: spacing.xxl,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  resendText: {
    ...typography.caption,
  },
  timer: {
    ...typography.caption,
    fontWeight: '600',
  },
  resend: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
});
