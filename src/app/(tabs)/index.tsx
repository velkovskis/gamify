import { randomUUID } from 'expo-crypto';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text } from 'react-native';

import { HabitCard } from '../../components/HabitCard';
import { celebrateLevelUps } from '../../components/levelUp';
import {
  daysDone,
  habitFromTemplate,
  logActivity,
  needsLongSessionConfirmation,
  needsOnboarding,
  TEMPLATES,
  unseenWeeks,
  warnsOnNewHabit,
  type Habit,
  type Template,
} from '../../core';
import { useGame } from '../../storage/GameStore';
import { loadTimer, saveTimer, type RunningTimer } from '../../storage/timer';

export default function TodayScreen() {
  const { state, save } = useGame();
  const [stored, setStored] = useState(loadTimer);
  const habits = state.habits.filter((h) => !h.archived);
  // A timer left on a since-archived Habit must not block every Start.
  const timer = stored && habits.some((h) => h.id === stored.habitId) ? stored : null;
  const now = Date.now();
  const pendingWeeks = unseenWeeks(state.weeks).length;
  useEffect(() => {
    if (pendingWeeks) router.push('/summary');
  }, [pendingWeeks]);

  function setTimer(next: RunningTimer | null) {
    saveTimer(next);
    setStored(next);
  }

  async function log(habit: Habit, amount: number, startedAt?: number) {
    const now = Date.now();
    const { activity, stats } = logActivity(habit, state.stats, {
      id: randomUUID(),
      amount,
      occurredAt: startedAt ?? now,
      now,
      timed: startedAt !== undefined,
    });
    await save({ activities: [activity], stats });
    if (startedAt !== undefined) setTimer(null);
    router.push({ pathname: '/xp-earned', params: { activityId: activity.id } });
    celebrateLevelUps(state.stats, stats);
  }

  function onLog(habit: Habit, amount: number, startedAt?: number) {
    if (startedAt !== undefined && needsLongSessionConfirmation(amount)) {
      Alert.alert('Are you sure?', `Save a ${amount}-minute session? That's over 3 hours.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save', onPress: () => log(habit, amount, startedAt) },
      ]);
    } else {
      log(habit, amount, startedAt);
    }
  }

  async function add(template: Template) {
    const warn = warnsOnNewHabit(state.habits);
    await save({ habits: [habitFromTemplate(template, { id: randomUUID(), now: Date.now() })] });
    if (warn) Alert.alert(`${template.name} added`, 'Starting with fewer Habits makes them stick.');
  }

  if (needsOnboarding(state.habits)) return <Redirect href="/onboarding" />;

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      {habits.map((habit) => (
        <HabitCard
          key={habit.id}
          habit={habit}
          doneThisWeek={daysDone(habit.id, state.activities, now)}
          startedAt={timer?.habitId === habit.id ? timer.startedAt : null}
          blocked={!!timer && timer.habitId !== habit.id}
          onStart={() => setTimer({ habitId: habit.id, startedAt: Date.now() })}
          onDiscard={() => setTimer(null)}
          onLog={(amount, startedAt) => onLog(habit, amount, startedAt)}
          onEdit={() => router.push(`/habit?id=${habit.id}`)}
          onPastEntries={() => router.push(`/activity?habitId=${habit.id}`)}
        />
      ))}
      <Text style={styles.heading}>Add a Habit</Text>
      <Button title="+ New Habit" onPress={() => router.push('/habit')} />
      {TEMPLATES.map((template) => (
        <Button key={template.id} title={`+ ${template.name}`} onPress={() => add(template)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  heading: { marginTop: 16, fontSize: 16, fontWeight: '600' },
});
