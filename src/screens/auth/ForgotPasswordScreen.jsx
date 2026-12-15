import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Mail, KeyRound } from 'lucide-react-native';
import AuthLayout from './AuthLayout';
import CustomTextInput from '../../components/CustomTextInput';
import PrimaryButton from '../../components/PrimaryButton';
import useToast from '../../hooks/useToast';
import * as authService from '../../services/authService';
import { forgotPasswordSchema } from '../../utils/validation';
import { ROUTES } from '../../navigation/routes';

export default function ForgotPasswordScreen({ navigation }) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const { control, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: yupResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setSubmitting(true);
    try {
      await authService.requestPasswordReset(email);
      toast.info('A 6-digit code has been sent to your email');
      navigation.navigate(ROUTES.OTP, { email: email.trim() });
    } catch (e) {
      setError('email', { message: e.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      icon={KeyRound}
      title="Forgot password?"
      subtitle="Enter the email linked to your account and we'll send you a verification code."
      onBack={() => navigation.goBack()}>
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
            onSubmitEditing={handleSubmit(onSubmit)}
            error={errors.email?.message}
          />
        )}
      />
      <PrimaryButton title="Send code" onPress={handleSubmit(onSubmit)} loading={submitting} />
    </AuthLayout>
  );
}
