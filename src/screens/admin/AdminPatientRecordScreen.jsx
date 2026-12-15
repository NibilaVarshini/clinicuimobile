import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Screen,
  Card,
  InfoRow,
  SectionHeader,
  PrimaryButton,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getPatientAdminRecord } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';

export default function AdminPatientRecordScreen({ navigation, route }) {
  const toast = useToast();
  const patientId = route?.params?.id;
  const loader = useCallback(() => getPatientAdminRecord(patientId), [patientId]);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(loader, [patientId]);

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient record" back />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient record" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title={data.name} subtitle={data.code} back />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <Card style={styles.banner}>
          <Text style={styles.bannerText}>Access logged for compliance</Text>
          <Text style={styles.bannerSub}>Opening this record writes an admin access log (local demo).</Text>
        </Card>

        <Card padded={false}>
          <View style={styles.pad}>
            <InfoRow label="Phone" value={data.phone} />
            <InfoRow label="Email" value={data.email} />
            <InfoRow label="DOB" value={data.dob} />
            <InfoRow label="Gender" value={data.gender} />
            <InfoRow label="Blood group" value={data.bloodGroup} />
            <InfoRow label="Address" value={data.address} />
            <InfoRow label="Emergency" value={data.emergencyContact} last />
          </View>
        </Card>

        <Card padded={false} style={styles.gap}>
          <View style={styles.pad}>
            <InfoRow label="Assigned doctor" value={data.assignedDoctor} />
            <InfoRow label="Active treatment" value={data.activeTreatment} />
            <InfoRow label="Dues" value={rupees(data.dues)} last />
          </View>
        </Card>

        <SectionHeader title="Recent appointments" />
        {data.recentAppointments?.length ? (
          data.recentAppointments.map(a => (
            <Card key={a.id} style={styles.item}>
              <Text style={styles.itemTitle}>
                {a.date} · {a.time}
              </Text>
              <Text style={styles.meta}>{a.status}</Text>
            </Card>
          ))
        ) : (
          <Text style={styles.empty}>No appointments on file</Text>
        )}

        <SectionHeader title="Prescriptions" />
        {data.prescriptions?.length ? (
          data.prescriptions.map(rx => (
            <Card key={rx.id} style={styles.item}>
              <Text style={styles.itemTitle}>{rx.date}</Text>
              <Text style={styles.meta}>{rx.summary}</Text>
            </Card>
          ))
        ) : (
          <Text style={styles.empty}>No prescriptions</Text>
        )}

        <PrimaryButton
          title="Go to payments"
          variant="soft"
          onPress={() => navigation.navigate(ROUTES.ADMIN_PAYMENTS)}
          style={styles.btn}
        />
        <PrimaryButton
          title="Print documents"
          onPress={() => {
            toast.info('Choose a document type on Printouts');
            navigation.navigate(ROUTES.ADMIN_PRINTOUTS);
          }}
        />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  banner: { backgroundColor: colors.infoLight, marginBottom: spacing.md },
  bannerText: { ...typography.bodyStrong, color: colors.info },
  bannerSub: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  pad: { paddingHorizontal: spacing.lg },
  gap: { marginTop: spacing.md },
  item: { marginBottom: spacing.sm },
  itemTitle: { ...typography.bodyStrong },
  meta: { ...typography.caption, marginTop: 2 },
  empty: { ...typography.caption, marginBottom: spacing.md },
  btn: { marginBottom: spacing.sm, marginTop: spacing.md },
});
