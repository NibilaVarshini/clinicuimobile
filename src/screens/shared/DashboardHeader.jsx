import React, { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Avatar from '../../components/Avatar';
import PhotoViewer from '../../components/PhotoViewer';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { colors, spacing, typography } from '../../theme';
import { greeting, formatShortDate, todayISO } from '../../utils/date';
import pickProfilePhoto from '../../utils/pickProfilePhoto';
import { ROUTES } from '../../navigation/routes';

/**
 * Greeting header used on every role's dashboard.
 * `previewPhoto` opens the avatar full screen; otherwise the avatar opens Profile.
 */
export default function DashboardHeader({ subtitle, previewPhoto = false }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [photoOpen, setPhotoOpen] = useState(false);
  const first = user.name.replace(/^Dr\.?\s+/i, 'Dr. ').split(' ').slice(0, 2).join(' ');
  const photoUri = user.profileImage || user.profile_image || null;

  const openAvatar = () => {
    if (previewPhoto) setPhotoOpen(true);
    else navigation.navigate(ROUTES.PROFILE);
  };

  const changePhoto = async () => {
    try {
      const uri = await pickProfilePhoto();
      if (!uri) return;
      await updateUser({ profileImage: uri });
      toast.success('Profile photo updated');
    } catch (e) {
      toast.error(e.message || 'Could not change the profile photo');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.md }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.texts}>
        <Text style={styles.date}>{formatShortDate(todayISO())}</Text>
        <Text style={styles.hello} numberOfLines={1}>
          {greeting()}, {first.startsWith('Dr.') ? first : first.split(' ')[0]}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Pressable
        onPress={openAvatar}
        accessibilityLabel={previewPhoto ? 'View profile photo' : 'Open profile'}
        hitSlop={6}>
        <Avatar name={user.name} uri={photoUri} size={48} />
      </Pressable>
      {previewPhoto ? (
        <PhotoViewer
          visible={photoOpen}
          name={user.name}
          uri={photoUri}
          onClose={() => setPhotoOpen(false)}
          onEdit={changePhoto}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  texts: {
    flex: 1,
    marginRight: spacing.md,
  },
  date: {
    ...typography.small,
    color: colors.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  hello: {
    ...typography.h2,
    marginTop: 2,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
});
