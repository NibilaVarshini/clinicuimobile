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
} from 'lucide-react-native';
import { AppHeader, Screen, Card, Avatar, SectionHeader } from '../../components';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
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
      <AppHeader title="More" large />
      <Screen>
        <Card onPress={() => navigation.navigate(ROUTES.PROFILE)} style={styles.profile}>
          <Avatar name={user.name} size={56} />
          <View style={styles.profileText}>
            <Text style={styles.profileName}>{user.name}</Text>
            <Text style={styles.profileSub}>
              {ROLE_LABELS[user.role]} · {user.email}
            </Text>
          </View>
          <ChevronRight size={20} color={colors.textMuted} />
        </Card>

        <SectionHeader title="Account" />
        <Card padded={false}>
          {user.role === ROLES.DOCTOR && user.doctorId != null ? (
            <MenuItem
              icon={CalendarClock}
              label="My schedule"
              sub="Working days and hours"
              onPress={() => navigation.navigate(ROUTES.EDIT_DOCTOR_SCHEDULE, { id: user.doctorId })}
            />
          ) : null}
          <MenuItem icon={CircleUser} label="My profile" sub="Personal and contact details" onPress={() => navigation.navigate(ROUTES.PROFILE)} last />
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
                sub="Template, print / reprint, history"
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileText: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  profileName: {
    ...typography.h3,
  },
  profileSub: {
    ...typography.caption,
    marginTop: 2,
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
