import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Mail, Lock, Activity } from 'lucide-react-native';
import AuthLayout from './AuthLayout';
import CustomTextInput from '../../components/CustomTextInput';
import PrimaryButton from '../../components/PrimaryButton';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { loginSchema } from '../../utils/validation';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';

export default function LoginScreen({ navigation, route }) {
  const prefillEmail = route.params?.email;
  const { login } = useAuth();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { control, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: prefillEmail || '', password: '' },
  });

  // Coming back from registration fills in the new account's email.
  useEffect(() => {
    if (prefillEmail) setValue('email', prefillEmail);
  }, [prefillEmail, setValue]);

  const onSubmit = async ({ email, password }) => {
    setFormError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome, ${user.name.split(' ')[0]}!`);
    } catch (e) {
      setFormError(e.message);
      setSubmitting(false);
    }
    // On success the navigator switches to the role's tabs; no state update needed.
  };

  return (
    <AuthLayout
      icon={Activity}
      title="Welcome back"
      subtitle="Sign in to continue to your clinic account."
      onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <CustomTextInput
            label="Email"
            icon={Mail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.email?.message}
            testID="login-email"
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <CustomTextInput
            label="Password"
            icon={Lock}
            placeholder="Enter your password"
            secureTextEntry
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            onSubmitEditing={handleSubmit(onSubmit)}
            error={errors.password?.message}
            testID="login-password"
          />
        )}
      />

      <Pressable style={styles.forgot} onPress={() => navigation.navigate(ROUTES.FORGOT_PASSWORD)} hitSlop={8}>
        <Text style={styles.forgotText}>Forgot password?</Text>
      </Pressable>

      {formError ? <Text style={styles.formError}>{formError}</Text> : null}

      <PrimaryButton title="Login" onPress={handleSubmit(onSubmit)} loading={submitting} testID="login-submit" />

      <View style={styles.registerRow}>
        <Text style={styles.registerText}>New patient? </Text>
        <Pressable onPress={() => navigation.navigate(ROUTES.REGISTER)} hitSlop={8} testID="login-register">
          <Text style={styles.registerLink}>Create an account</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  forgot: {
    alignSelf: 'flex-end',
    marginTop: -spacing.xs,
    marginBottom: spacing.xl,
  },
  forgotText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  formError: {
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
    fontSize: 14,
    overflow: 'hidden',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xxl,
  },
  registerText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  registerLink: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '700',
  },
});
