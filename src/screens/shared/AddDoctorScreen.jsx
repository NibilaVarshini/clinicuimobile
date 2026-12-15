import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  BadgeCheck,
  Briefcase,
  GraduationCap,
  IndianRupee,
  Mail,
  Phone,
  Save,
  Stethoscope,
  User,
  UserPlus,
} from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  CustomTextInput,
  PrimaryButton,
  SectionHeader,
  ErrorState,
  LoadingIndicator,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import doctorService from '../../services/doctorService';
import { PERMISSIONS } from '../../constants/permissions';
import { doctorSchema } from '../../utils/validation';
import { colors, radius, spacing } from '../../theme';

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  registrationNumber: '',
  consultationFee: '',
};

/** Doctor record → form values. */
const toForm = d => ({
  name: d.name || '',
  email: d.email || '',
  phone: d.phone || '',
  specialization: d.specialization || '',
  qualification: d.qualification || '',
  experienceYears: d.experienceYears != null ? String(d.experienceYears) : '',
  registrationNumber: d.registrationNumber || '',
  consultationFee: d.consultationFee != null && d.consultationFee !== '' ? String(Number(d.consultationFee)) : '',
});

/**
 * Admin creates a doctor login account, or edits one (route.params.id).
 * On create the server generates a temporary password, returns it once and
 * the doctor must change it at first login.
 */
export default function AddDoctorScreen({ navigation, route }) {
  const id = route?.params?.id;
  const isEdit = id != null;
  const { can } = useAuth();
  const toast = useToast();
  const allowed = can(PERMISSIONS.DOCTOR_MANAGE);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { control, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: yupResolver(doctorSchema),
    defaultValues: EMPTY,
  });

  const { data: existing, loading, error, reload } = useAsync(
    () => (isEdit && allowed ? doctorService.get(id) : Promise.resolve(null)),
    [id],
    { refetchOnFocus: false },
  );

  useEffect(() => {
    if (existing) reset(toForm(existing));
  }, [existing, reset]);

  const title = isEdit ? 'Edit doctor' : 'Add doctor';

  if (!allowed) {
    return (
      <View style={styles.flex}>
        <AppHeader title={title} back />
        <ErrorState message="Only an admin can manage doctors." />
      </View>
    );
  }
  if (isEdit && !existing) {
    return (
      <View style={styles.flex}>
        <AppHeader title={title} back />
        {loading ? <LoadingIndicator /> : <ErrorState message={error || 'Doctor not found'} onRetry={reload} />}
      </View>
    );
  }

  const onCreate = async v => {
    const doctor = await doctorService.register(v);
    const heading = `${doctor.name || 'Doctor'} added`;
    const body = doctor.temporaryPassword
      ? `Login email: ${doctor.email}\nTemporary password: ${doctor.temporaryPassword}\n\n${
          doctor.temporaryPasswordNote || 'Share it securely. The doctor must change it at first login.'
        }`
      : 'The doctor account was created.';
    // The server shows the temporary password only once.
    Alert.alert(heading, body, [{ text: 'OK', onPress: () => navigation.goBack() }], { cancelable: false });
  };

  const onUpdate = async v => {
    const doctor = await doctorService.update(id, v);
    toast.success(`${doctor.name || 'Doctor'} updated`);
    navigation.goBack();
  };

  const onSubmit = async v => {
    setFormError('');
    setSubmitting(true);
    try {
      await (isEdit ? onUpdate(v) : onCreate(v));
    } catch (e) {
      setFormError(e.message || 'Could not save the doctor');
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
          testID={`doctor-form-${name}`}
          {...props}
        />
      )}
    />
  );

  return (
    <View style={styles.flex}>
      <AppHeader title={title} subtitle={isEdit ? existing.name : 'New doctor account'} back />
      <Screen keyboard contentStyle={styles.content}>
        <SectionHeader title="Account" />
        {textField('name', { label: 'Full name', icon: User, placeholder: 'Dr. full name', autoCapitalize: 'words' })}
        {textField('email', {
          label: 'Email',
          icon: Mail,
          placeholder: 'doctor@example.com',
          keyboardType: 'email-address',
          autoCapitalize: 'none',
          autoCorrect: false,
          hint: isEdit ? 'This is the doctor’s login email.' : undefined,
        })}
        {textField('phone', { label: 'Phone', icon: Phone, placeholder: '+91 98765 43210', keyboardType: 'phone-pad' })}

        <SectionHeader title="Professional details" />
        {textField('specialization', {
          label: 'Specialization',
          icon: Stethoscope,
          placeholder: 'e.g. Orthopaedic physiotherapy',
        })}
        {textField('qualification', { label: 'Qualification', icon: GraduationCap, placeholder: 'e.g. BPT, MPT' })}
        {textField('registrationNumber', {
          label: 'Registration number',
          icon: BadgeCheck,
          placeholder: 'Council registration no.',
          autoCapitalize: 'characters',
          autoCorrect: false,
        })}
        <View style={styles.row}>
          {textField('experienceYears', {
            label: 'Experience (years)',
            icon: Briefcase,
            placeholder: '0',
            keyboardType: 'number-pad',
            style: styles.half,
          })}
          {textField('consultationFee', {
            label: 'Consultation fee',
            icon: IndianRupee,
            placeholder: '500',
            keyboardType: 'decimal-pad',
            style: styles.half,
          })}
        </View>

        {isEdit ? null : (
          <Text style={styles.hint}>
            A temporary password is generated and shown once after saving. The doctor changes it at first login.
          </Text>
        )}

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <PrimaryButton
          title={isEdit ? 'Save changes' : 'Save doctor'}
          icon={isEdit ? Save : UserPlus}
          onPress={handleSubmit(onSubmit)}
          loading={submitting}
          style={styles.submit}
          testID="doctor-form-submit"
        />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: 0,
  },
  row: {
    flexDirection: 'row',
    marginHorizontal: -spacing.xs,
  },
  half: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: spacing.lg,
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
});
