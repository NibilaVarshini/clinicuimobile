import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { IndianRupee, Mail, MapPin, Phone, Save, User, UserPlus } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  CustomTextInput,
  CustomDropdown,
  DatePicker,
  PrimaryButton,
  SectionHeader,
  ErrorState,
  LoadingIndicator,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { patientSchema } from '../../utils/validation';
import { todayISO } from '../../utils/date';
import { colors, radius, spacing } from '../../theme';

// Same values the API accepts (Male / Female / Other).
const GENDER_OPTIONS = [
  { label: 'Female', value: 'Female' },
  { label: 'Male', value: 'Male' },
  { label: 'Other', value: 'Other' },
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => ({ label: g, value: g }));

const EMPTY = {
  name: '',
  phone: '',
  email: '',
  gender: '',
  dob: '',
  bloodGroup: '',
  address: '',
  emergencyName: '',
  emergencyPhone: '',
};

/** Patient record → form values. */
const toForm = p => ({
  name: p.name || '',
  phone: p.phone || '',
  email: p.email || '',
  gender: p.gender || '',
  dob: p.dob || '',
  bloodGroup: p.bloodGroup || '',
  address: p.address || '',
  emergencyName: p.emergencyContact?.name || '',
  emergencyPhone: p.emergencyContact?.phone || '',
});

/**
 * Admin and receptionist register a patient, or edit one (route.params.id).
 * On create the server makes the login account and, without a password,
 * returns a one-time temporary password. The email cannot be changed later.
 */
export default function AddPatientScreen({ navigation, route }) {
  const id = route?.params?.id;
  const isEdit = id != null;
  const { user, can } = useAuth();
  const toast = useToast();
  const allowed = can(isEdit ? PERMISSIONS.PATIENT_MANAGE : PERMISSIONS.PATIENT_CREATE);
  const canCollect = user.role === ROLES.RECEPTIONIST;
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const payAfterSave = useRef(false);

  const { control, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: yupResolver(patientSchema),
    defaultValues: EMPTY,
  });

  const { data: existing, loading, error, reload } = useAsync(
    () => (isEdit && allowed ? patientService.get(id) : Promise.resolve(null)),
    [id],
    { refetchOnFocus: false },
  );

  useEffect(() => {
    if (existing) reset(toForm(existing));
  }, [existing, reset]);

  const title = isEdit ? 'Edit patient' : 'Add patient';

  if (!allowed) {
    return (
      <View style={styles.flex}>
        <AppHeader title={title} back />
        <ErrorState message={`You do not have access to ${isEdit ? 'edit' : 'add'} patients.`} />
      </View>
    );
  }
  if (isEdit && !existing) {
    return (
      <View style={styles.flex}>
        <AppHeader title={title} back />
        {loading ? <LoadingIndicator /> : <ErrorState message={error || 'Patient not found'} onRetry={reload} />}
      </View>
    );
  }

  const openPayment = patient => {
    navigation.getParent()?.navigate(ROUTES.TAB_PAYMENTS, {
      screen: ROUTES.RECEPTIONIST_COLLECT_PAYMENT,
      params: { patientId: patient.id, visitType: isEdit ? 'old' : 'new' },
    });
  };

  const onSubmit = async v => {
    setFormError('');
    setSubmitting(true);
    try {
      if (isEdit) {
        const updated = await patientService.update(id, v);
        toast.success(`${updated.name || 'Patient'} updated`);
        if (payAfterSave.current && canCollect) {
          openPayment(updated);
          return;
        }
        navigation.goBack();
        return;
      }
      const patient = await patientService.register(v);
      const label = `${patient.name || 'Patient'} added${patient.patientCode ? ` (${patient.patientCode})` : ''}`;
      const next = () => {
        if (payAfterSave.current && canCollect) openPayment(patient);
        else navigation.replace(ROUTES.PATIENT_DETAIL, { id: patient.id });
      };

      if (patient.temporaryPassword) {
        // The server shows this password only once.
        Alert.alert(
          label,
          `Temporary password: ${patient.temporaryPassword}\n\n${
            patient.temporaryPasswordNote ||
            'Share it securely. The patient must change it at first login.'
          }`,
          [{ text: 'OK', onPress: next }],
          { cancelable: false },
        );
      } else {
        toast.success(label);
        next();
      }
    } catch (e) {
      setFormError(e.message || 'Could not save the patient');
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
          testID={`add-patient-${name}`}
          {...props}
        />
      )}
    />
  );

  return (
    <View style={styles.flex}>
      <AppHeader title={title} subtitle={isEdit ? existing.patientCode || existing.name : 'New patient record'} back />
      <Screen keyboard contentStyle={styles.content}>
        <SectionHeader title="Basic details" />
        {textField('name', { label: 'Full name', icon: User, placeholder: 'Patient full name', autoCapitalize: 'words' })}
        {textField('phone', { label: 'Phone', icon: Phone, placeholder: '+91 98765 43210', keyboardType: 'phone-pad' })}
        {textField('email', {
          label: 'Email',
          icon: Mail,
          placeholder: 'name@example.com',
          keyboardType: 'email-address',
          autoCapitalize: 'none',
          autoCorrect: false,
          // The API does not allow changing a patient's login email.
          editable: !isEdit,
          hint: isEdit ? 'The login email cannot be changed.' : undefined,
        })}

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
                error={errors.gender?.message}
                style={styles.half}
              />
            )}
          />
          <Controller
            control={control}
            name="dob"
            render={({ field: { onChange, value } }) => (
              <DatePicker
                label="Date of birth"
                value={value}
                onChange={onChange}
                maxDate={todayISO()}
                monthYearSelect
                placeholder="Select"
                error={errors.dob?.message}
                style={styles.half}
              />
            )}
          />
        </View>

        <Controller
          control={control}
          name="bloodGroup"
          render={({ field: { onChange, value } }) => (
            <CustomDropdown
              label="Blood group"
              value={value}
              options={BLOOD_GROUPS}
              onChange={onChange}
              placeholder="Select"
              error={errors.bloodGroup?.message}
            />
          )}
        />
        {textField('address', { label: 'Address', icon: MapPin, placeholder: 'Street, Area, City', multiline: true })}

        <SectionHeader title="Emergency contact" />
        {textField('emergencyName', { label: 'Name', icon: User, placeholder: 'Contact full name', autoCapitalize: 'words' })}
        {textField('emergencyPhone', {
          label: 'Phone',
          icon: Phone,
          placeholder: '+91 98765 43210',
          keyboardType: 'phone-pad',
        })}

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        {!isEdit && canCollect ? (
          <>
            <PrimaryButton
              title="Save and Pay"
              icon={IndianRupee}
              onPress={() => {
                payAfterSave.current = true;
                handleSubmit(onSubmit)();
              }}
              loading={submitting}
              style={styles.submit}
              testID="add-patient-save-pay"
            />
            <PrimaryButton
              title="Cancel"
              variant="outline"
              onPress={() => navigation.goBack()}
              disabled={submitting}
              style={styles.submit}
              testID="add-patient-cancel"
            />
          </>
        ) : (
          <>
            <PrimaryButton
              title={isEdit ? 'Save changes' : 'Save patient'}
              icon={isEdit ? Save : UserPlus}
              onPress={() => {
                payAfterSave.current = false;
                handleSubmit(onSubmit)();
              }}
              loading={submitting}
              style={styles.submit}
              testID="add-patient-submit"
            />
            {canCollect ? (
              <PrimaryButton
                title="Save and Pay"
                icon={IndianRupee}
                variant="outline"
                onPress={() => {
                  payAfterSave.current = true;
                  handleSubmit(onSubmit)();
                }}
                loading={submitting}
                style={styles.submit}
                testID="add-patient-save-pay"
              />
            ) : null}
          </>
        )}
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
