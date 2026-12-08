import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '../components/Button';
import { NumberInput } from '../components/NumberInput';
import { Screen } from '../components/Screen';
import { celebrate, confirmDeleteReward } from '../components/alerts';
import { Chip, ChipRow, Errors, Input, Label } from '../components/form';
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
    <Screen contentContainerStyle={{ gap: 8 }}>
      <Stack.Screen options={{ headerShown: true, title: existing ? 'Edit Reward' : 'New Reward' }} />

      <Label>Name</Label>
      <Input value={form.name} onChangeText={(name) => set({ name })} placeholder="e.g. Dinner out" />
      <ChipRow>
        {REWARD_SUGGESTIONS.map((name) => (
          <Chip key={name} label={name} onPress={() => set({ name })} />
        ))}
      </ChipRow>

      <Label>Unlocks at the Level of</Label>
      <ChipRow>
        {targets.map((t) => (
          <Chip key={t.id ?? 'overall'} role="radio" label={t.name} selected={form.statId === t.id} onPress={() => set({ statId: t.id })} />
        ))}
      </ChipRow>

      <Label>Level</Label>
      <NumberInput value={form.level} onChange={(level) => set({ level })} placeholder="e.g. 5" />

      <Errors errors={errors} />
      <Button title="Save" onPress={submit} />
      {existing && <Button title="Delete" variant="danger" onPress={() => onDelete(existing)} />}
    </Screen>
  );
}
