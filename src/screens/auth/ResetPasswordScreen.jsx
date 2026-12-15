import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Lock, ShieldCheck } from 'lucide-react-native';
import AuthLayout from './AuthLayout';
import CustomTextInput from '../../components/CustomTextInput';
import PrimaryButton from '../../components/PrimaryButton';
import useToast from '../../hooks/useToast';
import * as authService from '../../services/authService';
import { resetPasswordSchema } from '../../utils/validation';
import { ROUTES } from '../../navigation/routes';

export default function ResetPasswordScreen({ navigation, route }) {
  const { resetToken } = route.params || {};
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ password, confirmPassword }) => {
    setSubmitting(true);
    try {
      await authService.resetPassword(resetToken, password, confirmPassword);
      toast.success('Password updated. Please log in.');
      navigation.reset({ index: 1, routes: [{ name: ROUTES.WELCOME }, { name: ROUTES.LOGIN }] });
    } catch (e) {
      toast.error(e.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      icon={ShieldCheck}
      title="Create new password"
      subtitle="Use at least 8 characters with an uppercase letter and a number."
      onBack={() => navigation.goBack()}>
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <CustomTextInput
            label="New password"
            icon={Lock}
            placeholder="New password"
            secureTextEntry
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.password?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <CustomTextInput
            label="Confirm password"
            icon={Lock}
            placeholder="Re-enter password"
            secureTextEntry
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            onSubmitEditing={handleSubmit(onSubmit)}
            error={errors.confirmPassword?.message}
          />
        )}
      />
      <PrimaryButton title="Reset password" onPress={handleSubmit(onSubmit)} loading={submitting} />
    </AuthLayout>
  );
}
