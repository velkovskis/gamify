import { randomUUID } from 'expo-crypto';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Button, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { NumberInput } from '../components/NumberInput';
import { Screen } from '../components/Screen';
import { evenShares, linkableHabits, validateGoal, type Goal, type Measure } from '../core';
import { useGame } from '../storage/GameStore';

/** A standalone Goal holds at most this many Stats; picking them splits its XP evenly, like a Habit. */
const MAX_STATS = 2;

/** Goal editor: creates a Timed or Action Goal (Measure is fixed once saved); a Timed Goal can link to a Timed Habit instead of picking Stats. */
export default function GoalEditor() {
  const { state, save } = useGame();
  // Inputs stay strings while typing; validateGoal judges the parsed values on save.
  const [form, setForm] = useState({
    name: '',
    measure: 'timed' as Measure,
    targetHours: '',
    deadline: '',
    statIds: [] as string[],
  });
  const [errors, setErrors] = useState<string[]>([]);
  // A linked Goal takes its Stat XP through the Habit, so it picks a Habit instead of Stats. Only Timed Goals link.
  const [pickedHabitId, setHabitId] = useState<string | null>(null);
  const habitId = form.measure === 'timed' ? pickedHabitId : null;
  const habits = form.measure === 'timed' ? linkableHabits(state) : [];
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  function toggleStat(statId: string) {
    const { statIds } = form;
    if (statIds.includes(statId)) set({ statIds: statIds.filter((s) => s !== statId) });
    else if (statIds.length < MAX_STATS) set({ statIds: [...statIds, statId] });
  }

  async function submit() {
    const now = Date.now();
    const goal: Goal = {
      id: randomUUID(),
      updatedAt: now,
      name: form.name.trim(),
      measure: form.measure,
      // An empty field is NaN, so validation refuses it rather than reading it as 0.
      targetMinutes:
        form.measure === 'action' ? null : Math.round((form.targetHours.trim() ? Number(form.targetHours) : NaN) * 60),
      deadline: form.deadline.trim() || null,
      habitId,
      stats: habitId === null ? evenShares(form.statIds) : [],
      createdAt: now,
      finishedAt: null,
      removed: false,
      completionBonusXp: 0,
    };
    const problems = validateGoal(goal, state);
    setErrors(problems);
    if (problems.length) return;
    await save({ goals: [goal] });
    router.back();
  }

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: 'New Goal' }} />

      <Text style={styles.label}>Measure</Text>
      <View style={styles.row}>
        {(['timed', 'action'] as const).map((measure) => (
          <Pressable
            key={measure}
            onPress={() => set({ measure })}
            style={[styles.chip, form.measure === measure && styles.chipOn]}
            accessibilityRole="radio"
            accessibilityState={{ selected: form.measure === measure }}
          >
            <Text>{measure === 'timed' ? 'Timed' : 'Action'}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={form.name}
        onChangeText={(name) => set({ name })}
        placeholder={form.measure === 'timed' ? 'e.g. Play guitar 50 hours' : 'e.g. Sign up for a 5K'}
      />

      {form.measure === 'timed' && (
        <>
          <Text style={styles.label}>Target (hours)</Text>
          <NumberInput
            decimal
            value={form.targetHours}
            onChange={(targetHours) => set({ targetHours })}
            placeholder="e.g. 50"
          />
        </>
      )}

      {habits.length > 0 && (
        <>
          <Text style={styles.label}>Linked Habit (optional)</Text>
          <View style={styles.row}>
            {habits.map((habit) => {
              const on = habitId === habit.id;
              return (
                <Pressable
                  key={habit.id}
                  onPress={() => setHabitId(on ? null : habit.id)}
                  style={[styles.chip, on && styles.chipOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                >
                  <Text>{habit.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      {habitId === null && (
        <>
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
        </>
      )}

      <Text style={styles.label}>Deadline (optional)</Text>
      <TextInput
        style={styles.input}
        value={form.deadline}
        onChangeText={(deadline) => set({ deadline })}
        placeholder="YYYY-MM-DD, e.g. 2027-03-01"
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
  error: { color: '#c92a2a' },
});
