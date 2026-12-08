import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { confirmRemoveHabit, warnFewerHabits } from '../components/alerts';
import { Chip, ChipRow, Errors, Input, Label } from '../components/form';
import { themed, type } from '../components/theme';
import {
  MEASURES,
  measureName,
  pickedShares,
  removeHabit,
  toggleStat,
  validateHabit,
  warnsOnNewHabit,
  type Habit,
  type Measure,
} from '../core';
import { useGame } from '../storage/GameStore';

/** Habit editor: `/habit` creates from scratch, `/habit?id=<id>` edits. Editing never touches the Habit's Template. */
export default function HabitEditor() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, save } = useGame();
  const existing = state.habits.find((h) => h.id === id);
  // Inputs stay strings while typing; validateHabit judges the parsed numbers on save.
  const [form, setForm] = useState(() => ({
    name: existing?.name ?? '',
    measure: existing?.measure ?? ('timed' as Measure),
    weeklyTarget: existing?.weeklyTarget ?? 3,
    reminderTime: existing?.reminderTime ?? '',
    statIds: existing?.stats.map((s) => s.statId) ?? [],
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const timed = form.measure === 'timed';

  async function submit() {
    if (!form.statIds.length) return setErrors(['Pick 1 or 2 Stats']);
    const now = Date.now();
    const habit: Habit = {
      ...(existing ?? { id: randomUUID(), createdAt: now, archived: false, templateId: null }),
      name: form.name.trim(),
      measure: form.measure,
      // Not editable: an Action is one "Done"; a custom Timed Habit's full session is 30 minutes.
      sessionAmount: existing?.sessionAmount ?? (timed ? 30 : 1),
      weeklyTarget: form.weeklyTarget,
      stats: pickedShares(form.statIds, existing?.stats),
      reminderTime: form.reminderTime.trim() || null,
      updatedAt: now,
    };
    const problems = validateHabit(habit, state.habits);
    setErrors(problems);
    if (problems.length) return;
    // Soft warning only (onboarding's starter limit): the Habit is still created.
    const warn = !existing && warnsOnNewHabit(state.habits);
    await save({ habits: [habit] });
    router.back();
    if (warn) warnFewerHabits(habit.name);
  }

  function remove(habit: Habit) {
    confirmRemoveHabit(habit.name, async () => {
      await save((s) => removeHabit(habit, s.goals, Date.now()));
      router.back();
    });
  }

  return (
    <Screen contentContainerStyle={{ gap: 8 }}>
      <Stack.Screen options={{ headerShown: true, title: existing ? 'Edit Habit' : 'New Habit' }} />

      <Label>Name</Label>
      <Input value={form.name} onChangeText={(name) => set({ name })} placeholder="e.g. Push-ups" />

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

      <Label>Weekly target (days)</Label>
      <ChipRow>
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <Chip key={n} role="radio" label={String(n)} selected={form.weeklyTarget === n} onPress={() => set({ weeklyTarget: n })} />
        ))}
      </ChipRow>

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

      <Label>Daily reminder (optional)</Label>
      <Input
        value={form.reminderTime}
        onChangeText={(reminderTime) => set({ reminderTime })}
        placeholder="HH:MM, e.g. 07:30"
        keyboardType="numbers-and-punctuation"
      />

      <Errors errors={errors} />
      <Button title="Save" onPress={submit} />
      {existing && !existing.archived && <Button title="Remove" variant="danger" onPress={() => remove(existing)} />}
    </Screen>
  );
}

const useStyles = themed((c) => StyleSheet.create({ fixed: { ...type.body, color: c.onSurface } }));
