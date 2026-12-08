import { randomUUID } from 'expo-crypto';
import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { Button, StyleSheet, Text } from 'react-native';

import { Screen } from '../../components/Screen';
import { HabitCard } from '../../components/HabitCard';
import { confirmRemoveHabit, warnFewerHabits } from '../../components/alerts';
import { useLogActivity } from '../../components/useLogActivity';
import {
  daysDone,
  habitFromTemplate,
  needsOnboarding,
  openLinkedGoal,
  templatesToAdd,
  unseenWeeks,
  warnsOnNewHabit,
  type Habit,
  type Template,
} from '../../core';
import { useGame } from '../../storage/GameStore';
import { useTimer } from '../../storage/timer';

export default function HabitsScreen() {
  const { state, save } = useGame();
  const [timer, setTimer] = useTimer();
  const onLog = useLogActivity();
  const habits = state.habits.filter((h) => !h.archived);
  const now = Date.now();
  const pendingWeeks = unseenWeeks(state.weeks).length;
  useEffect(() => {
    if (pendingWeeks) router.push('/summary');
  }, [pendingWeeks]);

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
          goalName={openLinkedGoal(habit.id, state.goals)?.name ?? null}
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
