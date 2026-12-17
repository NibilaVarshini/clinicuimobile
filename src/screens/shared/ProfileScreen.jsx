import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Mail, Phone, BadgeCheck, Droplet, Calendar, MapPin, HeartPulse, Clock, Briefcase, LogOut, UserRound } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Card,
  Avatar,
  InfoRow,
  SectionHeader,
  PrimaryButton,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService, { receptionistService } from '../../services/doctorService';
import { ROLES, ROLE_LABELS } from '../../constants/roles';
import { colors, radius, spacing, typography } from '../../theme';
import { ageFromDOB, formatDate } from '../../utils/date';
import { DAY_LONG, WEEK_ORDER, emptyWeek, isWorkingDay, summarizeDay } from '../../utils/schedule';
import { ROUTES } from '../../navigation/routes';

async function loadRoleRecord(user) {
  if (user.role === ROLES.PATIENT) return patientService.getMe();
  if (user.role === ROLES.DOCTOR) {
    const [doctor, week] = await Promise.all([
      doctorService.get(user.doctorId),
      // A missing schedule must not block the profile.
      doctorService.getSchedule(user.doctorId).catch(() => emptyWeek()),
    ]);
    return { ...doctor, week };
  }
  if (user.role === ROLES.RECEPTIONIST) return receptionistService.get(user.receptionistId);
  return null;
}

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const { data: record, loading, error, reload } = useAsync(() => loadRoleRecord(user), [user.id]);
  // Root of a tab (patient "Profile" tab) vs pushed from a dashboard/More.
  const isTabRoot = navigation.getState().index === 0;

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'You will need to sign in again to access your account.',
      confirmText: 'Log out',
      destructive: true,
    });
    if (ok) {
      await logout();
      toast.info('You have been logged out');
    }
  };

  return (
    <View style={styles.flex}>
      <AppHeader title="My Profile" back={!isTabRoot} large={isTabRoot} />
      <Screen>
        <Card style={styles.hero}>
          <PrimaryButton
            title="Edit"
            variant="soft"
            size="sm"
            onPress={() => navigation.navigate(ROUTES.EDIT_PROFILE)}
            style={styles.editBtn}
          />
          <Avatar name={user.name} uri={user.profileImage || user.profile_image} size={84} />
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.title}>{user.title}</Text>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{ROLE_LABELS[user.role]}</Text>
          </View>
        </Card>

        <SectionHeader title="Contact" />
        <Card>
          <InfoRow icon={Mail} label="Email" value={user.email} />
          <InfoRow icon={Phone} label="Phone" value={user.phone} last />
        </Card>

        {loading && !record && user.role !== ROLES.ADMIN ? (
          <LoadingIndicator fullScreen={false} />
        ) : error && !record ? (
          <ErrorState message={error} onRetry={reload} />
        ) : null}

        {record && user.role === ROLES.PATIENT ? (
          <>
            <SectionHeader title="Personal details" />
            <Card>
              <InfoRow icon={BadgeCheck} label="Patient ID" value={record.patientCode} />
              <InfoRow icon={UserRound} label="Gender / Age" value={`${record.gender}, ${ageFromDOB(record.dob)} yrs`} />
              <InfoRow icon={Calendar} label="Date of birth" value={formatDate(record.dob)} />
              <InfoRow icon={Droplet} label="Blood group" value={record.bloodGroup} />
              <InfoRow icon={MapPin} label="Address" value={record.address} last />
            </Card>
            <SectionHeader title="Medical" />
            <Card>
              <InfoRow icon={HeartPulse} label="Condition" value={record.condition} />
              <InfoRow label="Allergies" value={record.allergies.length ? record.allergies.join(', ') : 'None'} last />
            </Card>
            <SectionHeader title="Emergency contact" />
            <Card>
              <InfoRow label="Name" value={`${record.emergencyContact.name} (${record.emergencyContact.relation})`} />
              <InfoRow label="Phone" value={record.emergencyContact.phone} last />
            </Card>
          </>
        ) : null}

        {record && user.role === ROLES.DOCTOR ? (
          <>
            <SectionHeader title="Professional details" />
            <Card>
              <InfoRow icon={Briefcase} label="Specialisation" value={user.specialization || record.specialization} />
              <InfoRow icon={BadgeCheck} label="Qualification" value={user.qualification || record.qualification} />
              <InfoRow
                label="Experience"
                value={`${user.experienceYears ?? record.experienceYears} years`}
                last={!user.registrationNumber && !record.registrationNumber}
              />
              {user.registrationNumber || record.registrationNumber ? (
                <InfoRow label="Registration" value={user.registrationNumber || record.registrationNumber} last />
              ) : null}
            </Card>

            <SectionHeader title="Weekly schedule" />
            <Card>
              {WEEK_ORDER.filter(d => isWorkingDay(record.week[d])).length ? (
                WEEK_ORDER.filter(d => isWorkingDay(record.week[d])).map((d, i, days) => (
                  <InfoRow
                    key={d}
                    icon={Clock}
                    label={DAY_LONG[d]}
                    value={summarizeDay(record.week[d])}
                    last={i === days.length - 1}
                  />
                ))
              ) : (
                <InfoRow icon={Clock} label="Working hours" value="No working hours set yet" last />
              )}
            </Card>
          </>
        ) : null}

        {record && user.role === ROLES.RECEPTIONIST ? (
          <>
            <SectionHeader title="Work details" />
            <Card>
              <InfoRow icon={Clock} label="Shift" value={record.shift} />
              <InfoRow icon={Calendar} label="Joined" value={formatDate(record.joinedOn)} last />
            </Card>
          </>
        ) : null}

        <PrimaryButton
          title="Log out"
          icon={LogOut}
          variant="dangerOutline"
          onPress={handleLogout}
          style={styles.logout}
          testID="profile-logout"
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
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  editBtn: {
    alignSelf: 'flex-end',
    marginBottom: spacing.md,
    minWidth: 88,
  },
  name: {
    ...typography.h2,
    marginTop: spacing.md,
  },
  title: {
    ...typography.caption,
    marginTop: 2,
  },
  rolePill: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
  },
  roleText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 12,
  },
  logout: {
    marginTop: spacing.xxl,
  },
});
