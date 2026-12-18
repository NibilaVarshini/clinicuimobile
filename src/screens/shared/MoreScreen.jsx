import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  CircleUser,
  Phone,
  Mail,
  LogOut,
  Building2, CalendarClock,
  IndianRupee,
  Users,
  Printer,
  ClipboardList,
  Wallet,
  Package,
  Receipt,
  CalendarDays,
  Stethoscope,
  IdCard,
  HeartPulse,
} from 'lucide-react-native';
import { AppHeader, Screen, Card, Avatar, SectionHeader } from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import doctorService from '../../services/doctorService';
import { ROLES, ROLE_LABELS } from '../../constants/roles';
import { CLINIC } from '../../constants/config';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';

function MenuItem({ icon: Icon, label, sub, onPress, danger, last }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, !last && styles.divider, pressed && styles.pressed]}>
      <View style={[styles.itemIcon, danger && styles.itemIconDanger]}>
        <Icon size={18} color={danger ? colors.danger : colors.primary} />
      </View>
      <View style={styles.itemText}>
        <Text style={[styles.itemLabel, danger && styles.itemLabelDanger]}>{label}</Text>
        {sub ? <Text style={styles.itemSub}>{sub}</Text> : null}
      </View>
      {!danger ? <ChevronRight size={18} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

/**
 * The "More" tab. Management screens for each role are added to this menu
 * as they are built in later phases.
 */
export default function MoreScreen({ navigation }) {
  const { user, logout } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const { data: doctor } = useAsync(
    () => (user.role === ROLES.DOCTOR && user.doctorId ? doctorService.get(user.doctorId).catch(() => null) : Promise.resolve(null)),
    [user.role, user.doctorId],
  );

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

  const openLink = async url => {
    try {
      await Linking.openURL(url);
    } catch (e) {
      toast.error('No app available to open this link');
    }
  };

  return (
    <View style={styles.flex}>
      <AppHeader
        title="More"
        large
        back={user.role === ROLES.DOCTOR || user.role === ROLES.RECEPTIONIST}
        onBack={() => navigation.getParent()?.navigate(ROUTES.TAB_DASHBOARD)}
      />
      <Screen>
        <Card style={styles.profile}>
          <View style={styles.avatarRing}>
            <Avatar name={user.name} uri={user.profileImage || user.profile_image} size={84} />
          </View>
          <Text style={styles.profileName}>{user.name}</Text>
          <Text style={styles.profileRole}>
            {ROLE_LABELS[user.role]}
            {user.specialization || doctor?.specialization
              ? `  ·  ${user.specialization || doctor.specialization}`
              : ''}
          </Text>
          {user.phone ? <Text style={styles.profileMeta}>{user.phone}</Text> : null}
          {user.qualification || doctor?.qualification ? (
            <View style={styles.metaPill}>
              <Text style={styles.metaPillText}>
                {[user.qualification || doctor.qualification, user.experienceYears ?? doctor?.experienceYears]
                  .filter(v => v !== '' && v != null)
                  .map((v, i) => (i === 1 ? `${v} yrs exp` : v))
                  .join('  ·  ')}
              </Text>
            </View>
          ) : user.email ? (
            <Text style={styles.profileMeta}>{user.email}</Text>
          ) : null}
        </Card>

        <SectionHeader title="Account" />
        <Card padded={false}>
          <MenuItem
            icon={CircleUser}
            label="My profile"
            sub="Personal and contact details"
            onPress={() => navigation.navigate(ROUTES.PROFILE)}
            last={!(user.role === ROLES.DOCTOR && user.doctorId != null)}
          />
          {user.role === ROLES.DOCTOR && user.doctorId != null ? (
            <MenuItem
              icon={CalendarClock}
              label="My schedule"
              sub="Working days and hours"
              onPress={() => navigation.navigate(ROUTES.EDIT_DOCTOR_SCHEDULE, { id: user.doctorId })}
              last
            />
          ) : null}
        </Card>

        {user.role === ROLES.ADMIN ? (
          <>
            <SectionHeader title="Admin modules" />
            <Card padded={false}>
              <MenuItem
                icon={IndianRupee}
                label="Payments"
                sub="Footer tab · detailed collection records"
                onPress={() => navigation.getParent()?.navigate(ROUTES.TAB_PAYMENTS)}
              />
              <MenuItem
                icon={ClipboardList}
                label="Reports"
                sub="Footer tab · income & access logs"
                onPress={() => navigation.getParent()?.navigate(ROUTES.TAB_REPORTS)}
              />
              <MenuItem
                icon={Package}
                label="Assets"
                sub="Inventory, maintenance, repair log"
                onPress={() => navigation.navigate(ROUTES.ADMIN_ASSETS)}
              />
              <MenuItem
                icon={Receipt}
                label="Expenses"
                sub="Recurring & one-time clinic costs"
                onPress={() => navigation.navigate(ROUTES.ADMIN_EXPENSES)}
              />
              <MenuItem
                icon={IdCard}
                label="Employee details"
                sub="Staff · interns · temp records"
                onPress={() => navigation.navigate(ROUTES.ADMIN_EMPLOYEES)}
              />
              <MenuItem
                icon={Stethoscope}
                label="Doctors"
                sub="Doctor roster"
                onPress={() => navigation.navigate(ROUTES.DOCTOR_LIST)}
              />
              <MenuItem
                icon={HeartPulse}
                label="Nurses"
                sub="Nurse accounts · record vitals"
                onPress={() => navigation.navigate(ROUTES.ADMIN_NURSES)}
              />
              <MenuItem
                icon={Users}
                label="Total patients"
                sub="Admin patient overview"
                onPress={() => navigation.navigate(ROUTES.ADMIN_PATIENTS_OVERVIEW)}
              />
              <MenuItem
                icon={Wallet}
                label="Pending dues"
                sub="Outstanding balances by patient"
                onPress={() => navigation.navigate(ROUTES.ADMIN_DUES)}
              />
              <MenuItem
                icon={Printer}
                label="Printouts"
                sub="Template, reception bills, print history"
                onPress={() => navigation.navigate(ROUTES.ADMIN_PRINTOUTS)}
              />
              <MenuItem
                icon={CalendarDays}
                label="Appointments"
                sub="Schedule"
                onPress={() => navigation.navigate(ROUTES.APPOINTMENT_LIST)}
                last
              />
            </Card>
          </>
        ) : null}

        <SectionHeader title="Clinic" />
        <Card padded={false}>
          <MenuItem icon={Building2} label={CLINIC.name} sub={CLINIC.address} onPress={() => openLink(`geo:0,0?q=${encodeURIComponent(CLINIC.address)}`)} />
          <MenuItem icon={Phone} label="Call clinic" sub={CLINIC.phone} onPress={() => openLink(`tel:${CLINIC.phone.replace(/\s/g, '')}`)} />
          <MenuItem icon={Mail} label="Email clinic" sub={CLINIC.email} onPress={() => openLink(`mailto:${CLINIC.email}`)} last />
        </Card>

        <SectionHeader title="App" />
        <Card padded={false}>
          <MenuItem icon={LogOut} label="Log out" onPress={handleLogout} danger last />
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  profile: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  avatarRing: {
    padding: 4,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: colors.primaryLight,
    backgroundColor: colors.secondary,
    marginBottom: spacing.md,
  },
  profileName: {
    ...typography.h2,
    fontWeight: '800',
    textAlign: 'center',
  },
  profileRole: {
    marginTop: spacing.xs,
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  profileMeta: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  metaPill: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
  },
  metaPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.surfaceAlt,
  },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  itemIconDanger: {
    backgroundColor: colors.dangerLight,
  },
  itemText: {
    flex: 1,
  },
  itemLabel: {
    ...typography.bodyStrong,
  },
  itemLabelDanger: {
    color: colors.danger,
  },
  itemSub: {
    ...typography.caption,
    marginTop: 2,
  },
});
