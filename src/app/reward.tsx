import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { NumberInput } from '../components/NumberInput';
import { Screen } from '../components/Screen';
import { celebrate, confirmDeleteReward } from '../components/alerts';
import { REWARD_SUGGESTIONS, validateReward, type Reward } from '../core';
import { useGame } from '../storage/GameStore';

/** Reward editor: `/reward` creates, `/reward?id=<id>` edits a Locked Reward. Saving one for a Level already held unlocks it. */
export default function RewardEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, save, deleteReward } = useGame();
  const existing = state.rewards.find((r) => r.id === id);
  // The Level stays a string while typing; validateReward judges the parsed number on save.
  const [form, setForm] = useState(() => ({
    name: existing?.name ?? '',
    statId: existing?.statId ?? null,
    level: String(existing?.level ?? 2),
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  async function submit() {
    const now = Date.now();
    const reward: Reward = {
      ...(existing ?? { id: randomUUID(), createdAt: now, unlockedAt: null, takenAt: null }),
      name: form.name.trim(),
      statId: form.statId,
      level: Number(form.level),
      updatedAt: now,
    };
    const problems = validateReward(reward, state.rewards);
    setErrors(problems);
    if (problems.length) return;
    const saved = await save({ rewards: [reward] });
    router.back();
    celebrate(saved);
  }

  function onDelete(reward: Reward) {
    confirmDeleteReward(reward.name, async () => {
      await deleteReward(reward.id);
      router.back();
    });
  }

  const targets = [{ id: null, name: 'Overall' }, ...state.stats];

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: existing ? 'Edit Reward' : 'New Reward' }} />

      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={form.name} onChangeText={(name) => set({ name })} placeholder="e.g. Dinner out" />
      <View style={styles.row}>
        {REWARD_SUGGESTIONS.map((name) => (
          <Pressable key={name} onPress={() => set({ name })} style={styles.chip} accessibilityRole="button">
            <Text>{name}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Unlocks at the Level of</Text>
      <View style={styles.row}>
        {targets.map((t) => (
          <Pressable
            key={t.id ?? 'overall'}
            onPress={() => set({ statId: t.id })}
            style={[styles.chip, form.statId === t.id && styles.chipOn]}
            accessibilityRole="radio"
            accessibilityState={{ selected: form.statId === t.id }}
          >
            <Text>{t.name}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Level</Text>
      <NumberInput value={form.level} onChange={(level) => set({ level })} placeholder="e.g. 5" />

      {errors.map((e) => (
        <Text key={e} style={styles.error}>
          {e}
        </Text>
      ))}
      <Button title="Save" onPress={submit} />
      {existing && <Button title="Delete" color="#c92a2a" onPress={() => onDelete(existing)} />}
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
