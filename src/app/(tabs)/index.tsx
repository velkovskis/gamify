import { randomUUID } from 'expo-crypto';
import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { HabitCard } from '../../components/HabitCard';
import { confirmRemoveHabit, warnFewerHabits } from '../../components/alerts';
import { Chip, ChipRow } from '../../components/form';
import { themed, type } from '../../components/theme';
import { useLogActivity } from '../../components/useLogActivity';
import {
  doneDays,
  habitFromTemplate,
  needsOnboarding,
  openLinkedGoal,
  removeHabit,
  templatesToAdd,
  unseenWeeks,
  warnsOnNewHabit,
  type Habit,
  type Template,
} from '../../core';
import { useGame } from '../../storage/GameStore';
import { useTimer } from '../../storage/timer';

export default function HabitsScreen() {
  const styles = useStyles();
  const { state, save } = useGame();
  const [timer, setTimer] = useTimer();
  const onLog = useLogActivity();
  const habits = state.habits.filter((h) => !h.archived);
  const templates = templatesToAdd(state.habits);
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
    await save((s) => removeHabit(habit, s.goals, Date.now()));
  }

  if (needsOnboarding(state.habits)) return <Redirect href="/onboarding" />;

  return (
    <Screen>
      {habits.length === 0 && <Text style={styles.empty}>No Habits right now. Add one below to start filling a week.</Text>}
      {habits.map((habit) => (
        <HabitCard
          key={habit.id}
          habit={habit}
          days={doneDays(habit.id, state.activities, now)}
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
      <Text style={styles.heading} accessibilityRole="header">
        Add a Habit
      </Text>
      {templates.length > 0 && (
        <ChipRow>
          {templates.map((template) => (
            <Chip key={template.id} label={template.name} accessibilityLabel={`Add ${template.name}`} onPress={() => add(template)} />
          ))}
        </ChipRow>
      )}
      <Button title="New Habit" variant="tonal" onPress={() => router.push('/habit')} />
    </Screen>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    heading: { ...type.subtitle, marginTop: 16, color: c.onSurface },
    empty: { ...type.body, color: c.onSurfaceVariant },
  }),
);
