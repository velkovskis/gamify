import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '../components/Screen';
import { confirmRemoveHabit, warnFewerHabits } from '../components/alerts';
import { NumberInput } from '../components/NumberInput';
import {
  evenShares,
  MEASURES,
  measureName,
  validateHabit,
  warnsOnNewHabit,
  XP_PER,
  type Habit,
  type Measure,
} from '../core';
import { useGame } from '../storage/GameStore';

/** A Habit holds at most this many Stats; picking them splits its XP evenly. */
const MAX_STATS = 2;

/** Habit editor: `/habit` creates from scratch, `/habit?id=<id>` edits. Editing never touches the Habit's Template. */
export default function HabitEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, save } = useGame();
  const existing = state.habits.find((h) => h.id === id);
  const existingStatIds = existing?.stats.map((s) => s.statId) ?? [];
  // Inputs stay strings while typing; validateHabit judges the parsed numbers on save.
  const [form, setForm] = useState(() => ({
    name: existing?.name ?? '',
    measure: existing?.measure ?? ('timed' as Measure),
    minimumAmount: String(existing?.minimumAmount ?? 5),
    weeklyTarget: existing?.weeklyTarget ?? 3,
    reminderTime: existing?.reminderTime ?? '',
    statIds: existingStatIds,
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const timed = form.measure === 'timed';

  function toggleStat(statId: string) {
    const { statIds } = form;
    if (statIds.includes(statId)) set({ statIds: statIds.filter((s) => s !== statId) });
    else if (statIds.length < MAX_STATS) set({ statIds: [...statIds, statId] });
  }

  async function submit() {
    if (!form.statIds.length) return setErrors(['Pick 1 or 2 Stats']);
    const now = Date.now();
    // An unchanged Stat selection keeps the stored split (e.g. a Template's 80/20); a new one splits evenly.
    const sameStats =
      form.statIds.length === existingStatIds.length && form.statIds.every((s) => existingStatIds.includes(s));
    const habit: Habit = {
      ...(existing ?? { id: randomUUID(), createdAt: now, archived: false, templateId: null }),
      name: form.name.trim(),
      measure: form.measure,
      // Not editable: an Action is one "Done"; a custom Timed Habit's full session is 30 minutes.
      sessionAmount: existing?.sessionAmount ?? (timed ? 30 : 1),
      minimumAmount: timed ? Number(form.minimumAmount) : 1,
      weeklyTarget: form.weeklyTarget,
      stats: sameStats && existing ? existing.stats : evenShares(form.statIds),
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
      await save({ habits: [{ ...habit, archived: true, updatedAt: Date.now() }] });
      router.back();
    });
  }

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: existing ? 'Edit Habit' : 'New Habit' }} />
      {existing && !existing.archived && <Button title="Remove" color="#c92a2a" onPress={() => remove(existing)} />}

      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={form.name} onChangeText={(name) => set({ name })} placeholder="e.g. Push-ups" />

      <Text style={styles.label}>Measure</Text>
      {existing ? (
        <Text>{measureName(form.measure)}</Text>
      ) : (
        <View style={styles.row}>
          {MEASURES.map((measure) => (
            <Pressable
              key={measure}
              onPress={() => set({ measure })}
              style={[styles.chip, form.measure === measure && styles.chipOn]}
              accessibilityRole="radio"
              accessibilityState={{ selected: form.measure === measure }}
            >
              <Text>{measureName(measure)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text style={styles.hint}>
        {timed ? `Timer or minutes: ${XP_PER.timed} XP per minute.` : `One tap "Done": ${XP_PER.action} XP.`}
      </Text>

      <Text style={styles.label}>Weekly target (days)</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <Pressable
            key={n}
            onPress={() => set({ weeklyTarget: n })}
            style={[styles.chip, form.weeklyTarget === n && styles.chipOn]}
            accessibilityRole="radio"
            accessibilityState={{ selected: form.weeklyTarget === n }}
          >
            <Text>{n}</Text>
          </Pressable>
        ))}
      </View>

      {timed && (
        <>
          <Text style={styles.label}>Minimum (minutes)</Text>
          <NumberInput value={form.minimumAmount} onChange={(minimumAmount) => set({ minimumAmount })} decimal />
        </>
      )}

      <Text style={styles.label}>Stats (pick 1 or 2)</Text>
      <View style={styles.row}>
        {state.stats.map((stat) => {
          const on = form.statIds.includes(stat.id);
          return (
            <Pressable
              key={stat.id}
              onPress={() => toggleStat(stat.id)}
              style={[styles.chip, on && styles.chipOn]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
            >
              <Text>{stat.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <Button title="Add or rename Stats" onPress={() => router.push('/stats')} />

      <Text style={styles.label}>Daily reminder (optional)</Text>
      <TextInput
        style={styles.input}
        value={form.reminderTime}
        onChangeText={(reminderTime) => set({ reminderTime })}
        placeholder="HH:MM, e.g. 07:30"
        keyboardType="numbers-and-punctuation"
      />

      {errors.map((e) => (
        <Text key={e} style={styles.error}>
          {e}
        </Text>
      ))}
      <Button title="Save" onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 8 },
  label: { marginTop: 8, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#f1f3f5' },
  chipOn: { backgroundColor: '#a5d8ff' },
  hint: { color: '#868e96' },
  error: { color: '#c92a2a' },
});
