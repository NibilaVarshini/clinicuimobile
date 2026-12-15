import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Lock, Mail, Phone, User, UserPlus } from 'lucide-react-native';
import AuthLayout from './AuthLayout';
import CustomTextInput from '../../components/CustomTextInput';
import CustomDropdown from '../../components/CustomDropdown';
import DatePicker from '../../components/DatePicker';
import PrimaryButton from '../../components/PrimaryButton';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { registerSchema } from '../../utils/validation';
import { todayISO } from '../../utils/date';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';

const GENDER_OPTIONS = [
  { label: 'Female', value: 'female' },
  { label: 'Male', value: 'male' },
  { label: 'Other', value: 'other' },
];

/** Patient self-registration. Staff accounts are created by the clinic. */
export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { control, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      gender: '',
      dateOfBirth: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async values => {
    setFormError('');
    setSubmitting(true);
    try {
      const { signedIn, user } = await register(values);
      if (signedIn) {
        // The navigator switches to the patient tabs on its own.
        toast.success(`Welcome, ${user.name.split(' ')[0]}! Your account is ready.`);
        return;
      }
      toast.success('Account created. Please log in.');
      setSubmitting(false);
      navigation.navigate(ROUTES.LOGIN, { email: values.email.trim().toLowerCase() });
    } catch (e) {
      setFormError(e.message);
      setSubmitting(false);
    }
  };

  const textField = (name, props) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value } }) => (
        <CustomTextInput
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          error={errors[name]?.message}
          testID={`register-${name}`}
          {...props}
        />
      )}
    />
  );

  return (
    <AuthLayout
      icon={UserPlus}
      title="Create your account"
      subtitle="Register as a patient to book visits and follow your treatment."
      onBack={() => navigation.goBack()}>
      {textField('name', { label: 'Full name', icon: User, placeholder: 'Your full name', autoCapitalize: 'words' })}
      {textField('email', {
        label: 'Email',
        icon: Mail,
        placeholder: 'you@example.com',
        keyboardType: 'email-address',
        autoCapitalize: 'none',
        autoCorrect: false,
      })}
      {textField('phone', { label: 'Phone', icon: Phone, placeholder: '+91 98765 43210', keyboardType: 'phone-pad' })}

      <View style={styles.row}>
        <Controller
          control={control}
          name="gender"
          render={({ field: { onChange, value } }) => (
            <CustomDropdown
              label="Gender"
              value={value}
              options={GENDER_OPTIONS}
              onChange={onChange}
              placeholder="Select"
              error={errors.gender?.message}
              style={styles.half}
            />
          )}
        />
        <Controller
          control={control}
          name="dateOfBirth"
          render={({ field: { onChange, value } }) => (
            <DatePicker
              label="Date of birth"
              value={value}
              onChange={onChange}
              maxDate={todayISO()}
              monthYearSelect
              placeholder="Select"
              error={errors.dateOfBirth?.message}
              style={styles.half}
            />
          )}
        />
      </View>

      {textField('password', { label: 'Password', icon: Lock, placeholder: 'At least 8 characters', secureTextEntry: true })}
      {textField('confirmPassword', {
        label: 'Confirm password',
        icon: Lock,
        placeholder: 'Re-enter your password',
        secureTextEntry: true,
        onSubmitEditing: handleSubmit(onSubmit),
      })}

      {formError ? <Text style={styles.formError}>{formError}</Text> : null}

      <PrimaryButton
        title="Create account"
        onPress={handleSubmit(onSubmit)}
        loading={submitting}
        style={styles.submit}
        testID="register-submit"
      />

      <View style={styles.loginRow}>
        <Text style={styles.loginText}>Already have an account? </Text>
        <Pressable onPress={() => navigation.navigate(ROUTES.LOGIN)} hitSlop={8}>
          <Text style={styles.loginLink}>Log in</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginHorizontal: -spacing.xs,
  },
  half: {
    flex: 1,
    marginHorizontal: spacing.xs,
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
  submit: {
    marginTop: spacing.sm,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  loginText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  loginLink: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '700',
  },
});
