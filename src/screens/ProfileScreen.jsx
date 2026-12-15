import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import colors from '../theme/colors';

function InfoRow({ label, value, last }) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function Section({ title, rows }) {
  return (
    <>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>
        {rows.map(([label, value], i) => (
          <InfoRow
            key={label}
            label={label}
            value={value}
            last={i === rows.length - 1}
          />
        ))}
      </View>
    </>
  );
}

export default function ProfileScreen({ user, onBack, onLogout }) {
  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} hitSlop={10} accessibilityLabel="Go back">
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.topTitle}>My Profile</Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name.charAt(0)}</Text>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.patientId}>Patient ID: {user.id}</Text>
        </View>

        <Section
          title="Personal Information"
          rows={[
            ['Phone', user.phone],
            ['Email', user.email],
            ['Age', String(user.age)],
            ['Gender', user.gender],
          ]}
        />

        <Section
          title="Medical Information"
          rows={[
            ['Condition', user.condition],
            ['Therapist', user.therapist],
            ['Treatment plan', user.treatmentPlan],
            ['Start date', user.startDate],
            [
              'Progress',
              `${user.sessionsCompleted}/${user.sessionsTotal} sessions`,
            ],
          ]}
        />

        <Section
          title="Emergency Contact"
          rows={[
            ['Name', user.emergencyContact.name],
            ['Relation', user.emergencyContact.relation],
            ['Phone', user.emergencyContact.phone],
          ]}
        />

        <PrimaryButton
          title="Edit Profile"
          style={styles.button}
          onPress={() =>
            Alert.alert('Edit Profile', 'This feature is coming soon.')
          }
        />
        <PrimaryButton
          title="Logout"
          variant="outline"
          color={colors.danger}
          style={styles.button}
          onPress={onLogout}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    width: 60,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  topSpacer: {
    width: 60,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: colors.white,
    fontSize: 36,
    fontWeight: '700',
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  patientId: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: 20,
    marginBottom: 8,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLabel: {
    fontSize: 14,
    color: colors.textMuted,
    marginRight: 12,
  },
  rowValue: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
    textAlign: 'right',
  },
  button: {
    marginTop: 16,
  },
});
