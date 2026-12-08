import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../components/Button';
import { NumberInput } from '../components/NumberInput';
import { Screen } from '../components/Screen';
import { celebrate, confirmRemoveGoal } from '../components/alerts';
import { Chip, ChipRow, Errors, Input, Label } from '../components/form';
import { themed, type } from '../components/theme';
import {
  finishIfReached,
  goalShares,
  hours,
  linkableHabits,
  MEASURES,
  measureName,
  minutesFromHours,
  toggleStat,
  validateGoal,
  type Goal,
  type Measure,
} from '../core';
import { useGame } from '../storage/GameStore';

/**
 * Goal editor: `/goal` creates a Timed or Action Goal, `/goal?id=<id>` edits an open one (its Measure stays fixed).
 * A Timed Goal can link to a Timed Habit instead of picking Stats.
 */
export default function GoalEditor() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, save } = useGame();
  const existing = state.goals.find((g) => g.id === id);
  const shownHours = existing?.targetMinutes ? hours(existing.targetMinutes) : '';
  // Inputs stay strings while typing; validateGoal judges the parsed values on save.
  const [form, setForm] = useState(() => ({
    name: existing?.name ?? '',
    measure: existing?.measure ?? ('timed' as Measure),
    targetHours: shownHours,
    deadline: existing?.deadline ?? '',
    statIds: existing?.stats.map((s) => s.statId) ?? [],
  }));
  const [errors, setErrors] = useState<string[]>([]);
  // A linked Goal takes its Stat XP through the Habit, so it picks a Habit instead of Stats. Only offered Habits stay picked.
  const [pickedHabitId, setHabitId] = useState<string | null>(existing?.habitId ?? null);
  const habits = linkableHabits(state, { id: existing?.id, measure: form.measure });
  const habitId = habits.some((h) => h.id === pickedHabitId) ? pickedHabitId : null;
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  async function submit() {
    const now = Date.now();
    const goal: Goal = {
      ...(existing ?? { id: randomUUID(), createdAt: now, finishedAt: null, removed: false, completionBonusXp: 0 }),
      updatedAt: now,
      name: form.name.trim(),
      measure: form.measure,
      // An untouched field keeps the exact stored minutes (the field shows them rounded to 0.1 hours).
      targetMinutes:
        form.measure === 'action'
          ? null
          : existing && form.targetHours === shownHours
            ? existing.targetMinutes
            : minutesFromHours(form.targetHours),
      deadline: form.deadline.trim() || null,
      habitId,
      // An unchanged Stat selection keeps the stored split (e.g. a removed Habit's 80/20).
      stats: goalShares(habitId, form.statIds, existing?.stats),
    };
    const problems = validateGoal(goal, state);
    setErrors(problems);
    if (problems.length) return;
    // A target lowered to or below the progress finishes the Goal right away, with its bonus and moment.
    const saved = await save((s) => ({ goals: [finishIfReached(goal, s.activities, now) ?? goal] }));
    router.back();
    celebrate(saved);
  }

  function remove(goal: Goal) {
    confirmRemoveGoal(goal.name, async () => {
      await save({ goals: [{ ...goal, removed: true, updatedAt: Date.now() }] });
      router.back();
    });
  }

  return (
    <Screen contentContainerStyle={{ gap: 8 }}>
      <Stack.Screen options={{ headerShown: true, title: existing ? 'Edit Goal' : 'New Goal' }} />

      <Label>Measure</Label>
      {existing ? (
        <Text style={styles.fixed}>{measureName(form.measure)}</Text>
      ) : (
        <ChipRow>
          {MEASURES.map((measure) => (
            <Chip key={measure} role="radio" label={measureName(measure)} selected={form.measure === measure} onPress={() => set({ measure })} />
          ))}
        </ChipRow>
      )}

      <Label>Name</Label>
      <Input
        value={form.name}
        onChangeText={(name) => set({ name })}
        placeholder={form.measure === 'timed' ? 'e.g. Play guitar 50 hours' : 'e.g. Sign up for a 5K'}
      />

      {form.measure === 'timed' && (
        <>
          <Label>Target (hours)</Label>
          <NumberInput decimal value={form.targetHours} onChange={(targetHours) => set({ targetHours })} placeholder="e.g. 50" />
        </>
      )}

      {habits.length > 0 && (
        <>
          <Label>Linked Habit (optional)</Label>
          <ChipRow>
            {habits.map((habit) => {
              const on = habitId === habit.id;
              return <Chip key={habit.id} role="radio" label={habit.name} selected={on} onPress={() => setHabitId(on ? null : habit.id)} />;
            })}
          </ChipRow>
        </>
      )}

      {habitId === null && (
        <>
          <Label>Stats (pick 1 or 2)</Label>
          <ChipRow>
            {state.stats.map((stat) => (
              <Chip
                key={stat.id}
                role="checkbox"
                label={stat.name}
                selected={form.statIds.includes(stat.id)}
                onPress={() => set({ statIds: toggleStat(form.statIds, stat.id) })}
              />
            ))}
          </ChipRow>
        </>
      )}

      <Label>Deadline (optional)</Label>
      <Input
        value={form.deadline}
        onChangeText={(deadline) => set({ deadline })}
        placeholder="YYYY-MM-DD, e.g. 2027-03-01"
        keyboardType="numbers-and-punctuation"
      />

      <Errors errors={errors} />
      <Button title="Save" onPress={submit} />
      {existing && <Button title="Remove" variant="danger" onPress={() => remove(existing)} />}
    </Screen>
  );
}

const useStyles = themed((c) => StyleSheet.create({ fixed: { ...type.body, color: c.onSurface } }));
