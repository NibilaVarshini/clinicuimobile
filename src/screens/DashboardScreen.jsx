import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AppointmentCard from '../components/AppointmentCard';
import { mockAppointments, mockExercises } from '../data/mockData';
import colors from '../theme/colors';

export default function DashboardScreen({ user, onOpenProfile, onLogout }) {
  const [doneIds, setDoneIds] = useState([]);
  const nextAppointment = mockAppointments[0];
  const remaining = user.sessionsTotal - user.sessionsCompleted;
  const progress = user.sessionsCompleted / user.sessionsTotal;

  const toggleExercise = id =>
    setDoneIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id],
    );

  const comingSoon = feature =>
    Alert.alert(feature, 'This feature is coming soon.');

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello,</Text>
          <Text style={styles.name}>{user.name.split(' ')[0]} 👋</Text>
        </View>
        <Pressable
          style={styles.avatar}
          onPress={onOpenProfile}
          accessibilityLabel="Open profile">
          <Text style={styles.avatarText}>{user.name.charAt(0)}</Text>
        </Pressable>
      </View>

      {/* Progress card */}
      <View style={styles.progressCard}>
        <Text style={styles.progressTitle}>{user.treatmentPlan}</Text>
        <Text style={styles.progressSub}>
          {user.sessionsCompleted} of {user.sessionsTotal} sessions completed
        </Text>
        <View style={styles.progressTrack}>
          <View
            style={[styles.progressFill, { width: `${progress * 100}%` }]}
          />
        </View>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{user.sessionsCompleted}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{remaining}</Text>
          <Text style={styles.statLabel}>Remaining</Text>
        </View>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{nextAppointment.date.slice(0, 6)}</Text>
          <Text style={styles.statLabel}>Next visit</Text>
        </View>
      </View>

      {/* Quick actions */}
      <View style={styles.actionsRow}>
        {[
          { icon: '📅', label: 'Book' },
          { icon: '📄', label: 'Reports' },
          { icon: '💬', label: 'Chat' },
          { icon: '💳', label: 'Billing' },
        ].map(action => (
          <Pressable
            key={action.label}
            style={styles.action}
            onPress={() => comingSoon(action.label)}>
            <Text style={styles.actionIcon}>{action.icon}</Text>
            <Text style={styles.actionLabel}>{action.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Appointments */}
      <Text style={styles.sectionTitle}>Upcoming Appointments</Text>
      {mockAppointments.map(item => (
        <AppointmentCard key={item.id} appointment={item} />
      ))}

      {/* Exercises */}
      <Text style={styles.sectionTitle}>
        Today's Exercises ({doneIds.length}/{mockExercises.length})
      </Text>
      <View style={styles.exerciseCard}>
        {mockExercises.map((ex, index) => {
          const done = doneIds.includes(ex.id);
          return (
            <Pressable
              key={ex.id}
              onPress={() => toggleExercise(ex.id)}
              style={[
                styles.exerciseRow,
                index < mockExercises.length - 1 && styles.exerciseDivider,
              ]}>
              <View style={[styles.checkbox, done && styles.checkboxDone]}>
                {done ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
              <View style={styles.flex}>
                <Text style={[styles.exerciseName, done && styles.strike]}>
                  {ex.name}
                </Text>
                <Text style={styles.exerciseDetail}>{ex.detail}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <Pressable style={styles.logout} onPress={onLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 15,
    color: colors.textMuted,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '700',
  },
  progressCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  progressTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  progressSub: {
    color: colors.primaryLight,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 12,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statTile: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  action: {
    alignItems: 'center',
    width: '23%',
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingVertical: 12,
    elevation: 1,
  },
  actionIcon: {
    fontSize: 22,
  },
  actionLabel: {
    fontSize: 12,
    color: colors.text,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginTop: 16,
    marginBottom: 10,
  },
  exerciseCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    elevation: 2,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  exerciseDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxDone: {
    backgroundColor: colors.primary,
  },
  checkmark: {
    color: colors.white,
    fontWeight: '700',
  },
  exerciseName: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  strike: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  exerciseDetail: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  logout: {
    marginTop: 24,
    alignItems: 'center',
  },
  logoutText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 15,
  },
});
