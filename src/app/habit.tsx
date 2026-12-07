import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Button, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { validateHabit, warnsOnNewHabit, type Habit, type Unit } from '../core';
import { useGame } from '../storage/GameStore';

const UNITS: Unit[] = ['minutes', 'pages', 'reps', 'done'];
const UNIT_SINGULAR: Record<Unit, string> = { minutes: 'minute', pages: 'page', reps: 'rep', done: 'done' };

/** Habit editor: `/habit` creates from scratch, `/habit?id=<id>` edits. Editing never touches the Habit's Template. */
export default function HabitEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, save } = useGame();
  const existing = state.habits.find((h) => h.id === id);
  // Inputs stay strings while typing; validateHabit judges the parsed numbers on save.
  const [form, setForm] = useState(() => ({
    name: existing?.name ?? '',
    unit: existing?.unit ?? ('minutes' as Unit),
    xpPerUnit: String(existing?.xpPerUnit ?? 1),
    sessionAmount: String(existing?.sessionAmount ?? 30),
    minimumAmount: String(existing?.minimumAmount ?? 5),
    weeklyTarget: String(existing?.weeklyTarget ?? 3),
    reminderTime: existing?.reminderTime ?? '',
    percents: Object.fromEntries((existing?.stats ?? []).map((s) => [s.statId, String(s.percent)])),
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const done = form.unit === 'done';

  async function submit() {
    const now = Date.now();
    const habit: Habit = {
      ...(existing ?? { id: randomUUID(), createdAt: now, archived: false, templateId: null }),
      name: form.name.trim(),
      unit: form.unit,
      xpPerUnit: Number(form.xpPerUnit),
      // A "done" Habit is logged as amount 1, so its session and Minimum are both 1.
      sessionAmount: done ? 1 : Number(form.sessionAmount),
      minimumAmount: done ? 1 : Number(form.minimumAmount),
      weeklyTarget: Number(form.weeklyTarget),
      stats: state.stats
        .filter((s) => form.percents[s.id]?.trim())
        .map((s) => ({ statId: s.id, percent: Number(form.percents[s.id]) })),
      reminderTime: form.reminderTime.trim() || null,
      updatedAt: now,
    };
    const problems = validateHabit(habit);
    setErrors(problems);
    if (problems.length) return;
    // Soft warning only (onboarding's starter limit): the Habit is still created.
    const warn = !existing && warnsOnNewHabit(state.habits);
    await save({ habits: [habit] });
    router.back();
    if (warn) Alert.alert(`${habit.name} added`, 'Starting with fewer Habits makes them stick.');
  }

  function archive(habit: Habit) {
    Alert.alert(`Archive ${habit.name}?`, 'It leaves Today and stops counting Misses. Its XP stays on your Stats.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: async () => {
          await save({ habits: [{ ...habit, archived: true, updatedAt: Date.now() }] });
          router.back();
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ headerShown: true, title: existing ? 'Edit Habit' : 'New Habit' }} />

      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={form.name} onChangeText={(name) => set({ name })} placeholder="e.g. Push-ups" />

      <Text style={styles.label}>Unit</Text>
      <View style={styles.row}>
        {UNITS.map((unit) => (
          <Pressable
            key={unit}
            onPress={() => set({ unit })}
            style={[styles.chip, form.unit === unit && styles.chipOn]}
            accessibilityRole="radio"
            accessibilityState={{ selected: form.unit === unit }}
          >
            <Text>{unit}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>{done ? 'XP each time it is done' : `XP per ${UNIT_SINGULAR[form.unit]}`}</Text>
      <NumberInput value={form.xpPerUnit} onChange={(xpPerUnit) => set({ xpPerUnit })} decimal />

      {!done && (
        <>
          <Text style={styles.label}>Full session ({form.unit})</Text>
          <NumberInput value={form.sessionAmount} onChange={(sessionAmount) => set({ sessionAmount })} decimal />
          <Text style={styles.label}>Minimum ({form.unit})</Text>
          <NumberInput value={form.minimumAmount} onChange={(minimumAmount) => set({ minimumAmount })} decimal />
        </>
      )}

      <Text style={styles.label}>Weekly target (1–7 days)</Text>
      <NumberInput value={form.weeklyTarget} onChange={(weeklyTarget) => set({ weeklyTarget })} />

      <Text style={styles.label}>Stats (percentages must add up to 100)</Text>
      {state.stats.map((stat) => (
        <View key={stat.id} style={styles.row}>
          <Text style={styles.statName}>{stat.name}</Text>
          <NumberInput
            value={form.percents[stat.id] ?? ''}
            onChange={(p) => set({ percents: { ...form.percents, [stat.id]: p } })}
            placeholder="0"
          />
          <Text>%</Text>
        </View>
      ))}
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
      {existing && !existing.archived && <Button title="Archive" color="#c92a2a" onPress={() => archive(existing)} />}
    </ScrollView>
  );
}

function NumberInput(props: { value: string; onChange(v: string): void; decimal?: boolean; placeholder?: string }) {
  return (
    <TextInput
      style={[styles.input, styles.number]}
      value={props.value}
      onChangeText={props.onChange}
      keyboardType={props.decimal ? 'decimal-pad' : 'number-pad'}
      placeholder={props.placeholder}
    />
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 8 },
  label: { marginTop: 8, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 8 },
  number: { minWidth: 72 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#f1f3f5' },
  chipOn: { backgroundColor: '#a5d8ff' },
  statName: { flex: 1 },
  error: { color: '#c92a2a' },
});
