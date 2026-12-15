import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CalendarPlus, UserPlus } from 'lucide-react-native';
import { PrimaryButton, SectionHeader } from '../../components';
import useAuth from '../../hooks/useAuth';
import { PERMISSIONS } from '../../constants/permissions';
import { ROUTES } from '../../navigation/routes';
import { spacing } from '../../theme';

/** "New patient" / "Book appointment" shortcuts, shown only to roles allowed to create them. */
export default function QuickActions() {
  const navigation = useNavigation();
  const { can } = useAuth();
  const canPatient = can(PERMISSIONS.PATIENT_CREATE);
  const canAppointment = can(PERMISSIONS.APPOINTMENT_CREATE);

  if (!canPatient && !canAppointment) return null;

  return (
    <>
      <SectionHeader title="Quick actions" />
      <View style={styles.row}>
        {canPatient ? (
          <PrimaryButton
            title="New patient"
            icon={UserPlus}
            variant="soft"
            size="sm"
            style={styles.button}
            onPress={() => navigation.navigate(ROUTES.ADD_PATIENT)}
            testID="quick-add-patient"
          />
        ) : null}
        {canAppointment ? (
          <PrimaryButton
            title="Book appointment"
            icon={CalendarPlus}
            size="sm"
            style={styles.button}
            onPress={() => navigation.navigate(ROUTES.ADD_APPOINTMENT)}
            testID="quick-add-appointment"
          />
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    minHeight: 44,
  },
});
