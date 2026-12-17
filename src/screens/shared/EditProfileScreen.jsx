import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { BadgeCheck, Briefcase, Camera, GraduationCap, Phone, Save, User } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Avatar,
  CustomTextInput,
  PrimaryButton,
  SectionHeader,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import doctorService from '../../services/doctorService';
import { ROLES } from '../../constants/roles';
import { profileEditSchema } from '../../utils/validation';
import { pickPhotoAsset } from '../../utils/pickProfilePhoto';
import { colors, spacing, typography } from '../../theme';

const EMPTY = {
  name: '',
  phone: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  registrationNumber: '',
};

export default function EditProfileScreen({ navigation }) {
  const { user, saveProfile } = useAuth();
  const toast = useToast();
  const isDoctor = user.role === ROLES.DOCTOR;
  const [photoUri, setPhotoUri] = useState(user.profileImage || user.profile_image || null);
  // A newly picked photo, uploaded on save.
  const [photoAsset, setPhotoAsset] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { control, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: yupResolver(profileEditSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let record = null;
      if (isDoctor && user.doctorId) {
        record = await doctorService.get(user.doctorId).catch(() => null);
      }
      if (cancelled) return;
      reset({
        name: user.name || '',
        phone: user.phone || '',
        specialization: user.specialization || record?.specialization || '',
        qualification: user.qualification || record?.qualification || '',
        experienceYears:
          user.experienceYears != null
            ? String(user.experienceYears)
            : record?.experienceYears != null
              ? String(record.experienceYears)
              : '',
        registrationNumber: user.registrationNumber || record?.registrationNumber || '',
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [isDoctor, reset, user]);

  const changePhoto = async () => {
    try {
      const asset = await pickPhotoAsset();
      if (!asset) return;
      setPhotoAsset(asset);
      setPhotoUri(asset.uri);
    } catch (e) {
      toast.error(e.message || 'Could not change the profile photo');
    }
  };

  const onSubmit = async values => {
    setFormError('');
    setSubmitting(true);
    try {
      const changes = {
        name: values.name.trim(),
        phone: values.phone.trim(),
      };
      if (isDoctor) {
        changes.specialization = values.specialization.trim();
        changes.qualification = values.qualification.trim();
        changes.experienceYears = values.experienceYears ? Number(values.experienceYears) : '';
        changes.registrationNumber = values.registrationNumber.trim();
      }
      // Saved on the server: photo upload first, then PUT /auth/me.
      await saveProfile(changes, photoAsset);
      toast.success('Profile updated');
      navigation.goBack();
    } catch (e) {
      setFormError(e.message || 'Could not save the profile');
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
          {...props}
        />
      )}
    />
  );

  return (
    <View style={styles.flex}>
      <AppHeader title="Edit profile" back />
      <Screen keyboard contentStyle={styles.content}>
        <View style={styles.photoBlock}>
          <Pressable onPress={changePhoto} accessibilityLabel="Change profile photo">
            <Avatar name={user.name} uri={photoUri} size={96} />
            <View style={styles.cameraBadge}>
              <Camera size={16} color={colors.white} />
            </View>
          </Pressable>
          <Text style={styles.photoHint}>Tap to change profile photo</Text>
        </View>

        <SectionHeader title="Contact info" />
        {textField('name', { label: 'Full name', icon: User, placeholder: 'Full name', autoCapitalize: 'words' })}
        <CustomTextInput label="Email" value={user.email} editable={false} hint="The login email cannot be changed." />
        {textField('phone', { label: 'Phone', icon: Phone, placeholder: '+91 98765 43210', keyboardType: 'phone-pad' })}

        {isDoctor ? (
          <>
            <SectionHeader title="Professional info" />
            {textField('specialization', {
              label: 'Specialisation',
              icon: Briefcase,
              placeholder: 'Orthopedic',
              autoCapitalize: 'words',
            })}
            {textField('qualification', {
              label: 'Qualification',
              icon: GraduationCap,
              placeholder: 'MPT',
              autoCapitalize: 'characters',
            })}
            {textField('experienceYears', {
              label: 'Experience (years)',
              icon: BadgeCheck,
              placeholder: '10',
              keyboardType: 'number-pad',
            })}
            {textField('registrationNumber', {
              label: 'Registration number',
              placeholder: 'Registration number',
              autoCapitalize: 'characters',
            })}
          </>
        ) : null}

        {formError ? <Text style={styles.error}>{formError}</Text> : null}
        <PrimaryButton title="Save changes" icon={Save} onPress={handleSubmit(onSubmit)} loading={submitting} />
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
    paddingBottom: spacing.xxxl,
  },
  photoBlock: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoHint: {
    ...typography.caption,
    marginTop: spacing.sm,
  },
  error: {
    color: colors.danger,
    marginBottom: spacing.md,
  },
});
