import { randomUUID } from 'expo-crypto';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, StyleSheet, Text } from 'react-native';

import { Screen } from '../../components/Screen';
import { HabitCard } from '../../components/HabitCard';
import { celebrateLevelUps, confirmLongActivity, confirmRemoveHabit, warnFewerHabits } from '../../components/alerts';
import {
  daysDone,
  habitFromTemplate,
  logActivity,
  needsOnboarding,
  templatesToAdd,
  unseenWeeks,
  warnsOnNewHabit,
  type Habit,
  type Template,
} from '../../core';
import { useGame } from '../../storage/GameStore';
import { loadTimer, saveTimer, type RunningTimer } from '../../storage/timer';

export default function HabitsScreen() {
  const { state, save } = useGame();
  const [stored, setStored] = useState(loadTimer);
  const habits = state.habits.filter((h) => !h.archived);
  // A timer left on a since-archived Habit or a finished/removed Goal must not block every Start.
  const timer =
    stored &&
    (habits.some((h) => h.id === stored.habitId) ||
      state.goals.some((g) => g.id === stored.goalId && !g.removed && g.finishedAt === null))
      ? stored
      : null;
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
    const id = randomUUID();
    const saved = await save((s) => {
      const now = Date.now();
      const { activity, stats } = logActivity(habit, s.stats, {
        id,
        amount,
        occurredAt: startedAt ?? now,
        now,
        timed: startedAt !== undefined,
      });
      return { activities: [activity], stats };
    });
    if (startedAt !== undefined) setTimer(null);
    router.push({ pathname: '/xp-earned', params: { activityId: id } });
    celebrateLevelUps(saved);
  }

  function onLog(habit: Habit, amount: number, startedAt?: number) {
    const go = () => log(habit, amount, startedAt);
    if (startedAt !== undefined) confirmLongActivity(amount, go);
    else go();
  }

  async function add(template: Template) {
    const warn = warnsOnNewHabit(state.habits);
    await save({ habits: [habitFromTemplate(template, { id: randomUUID(), now: Date.now() })] });
    if (warn) warnFewerHabits(template.name);
  }

  async function remove(habit: Habit) {
    await save({ habits: [{ ...habit, archived: true, updatedAt: Date.now() }] });
  }

  if (needsOnboarding(state.habits)) return <Redirect href="/onboarding" />;

  return (
    <Screen contentContainerStyle={styles.screen}>
      {habits.map((habit) => (
        <HabitCard
          key={habit.id}
          habit={habit}
          daysDone={daysDone(habit.id, state.activities, now)}
          startedAt={timer?.habitId === habit.id ? timer.startedAt : null}
          blocked={!!timer && timer.habitId !== habit.id}
          onStart={() => setTimer({ habitId: habit.id, startedAt: Date.now() })}
          onDiscard={() => setTimer(null)}
          onLog={(amount, startedAt) => onLog(habit, amount, startedAt)}
          onEdit={() => router.push(`/habit?id=${habit.id}`)}
          onRemove={() => confirmRemoveHabit(habit.name, () => remove(habit))}
        />
      ))}
      <Text style={styles.heading}>Add a Habit</Text>
      <Button title="+ New Habit" onPress={() => router.push('/habit')} />
      {templatesToAdd(state.habits).map((template) => (
        <Button key={template.id} title={`+ ${template.name}`} onPress={() => add(template)} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  heading: { marginTop: 16, fontSize: 16, fontWeight: '600' },
});
