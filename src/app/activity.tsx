import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Button, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { celebrateLevelUps, confirmLongActivity } from '../components/alerts';
import {
  amountLabel,
  BACKFILL_DAYS,
  backfillDays,
  dayStart,
  deleteActivity,
  editActivity,
  inBackfillWindow,
  isLoggableAmount,
  logPastActivity,
  totalXp,
  type Activity,
} from '../core';
import { useGame } from '../storage/GameStore';

const weekday = (t: number, style: 'long' | 'short') => new Date(t).toLocaleDateString(undefined, { weekday: style });

/**
 * Manual logging and fixing mistaken Activities, limited to today and the BACKFILL_DAYS before it.
 * `/activity?habitId=<id>` adds an Activity and lists the Habit's Activities still in the window;
 * `/activity?id=<activityId>` edits or deletes one.
 */
export default function ActivityScreen() {
  const { habitId, id } = useLocalSearchParams<{ habitId?: string; id?: string }>();
  const { state, save } = useGame();
  const [now] = useState(Date.now);
  const existing = state.activities.find((a) => a.id === id);
  const habit = state.habits.find((h) => h.id === (existing?.habitId ?? habitId));
  const [day, setDay] = useState(() => dayStart(existing?.occurredAt ?? now));
  const [amountText, setAmountText] = useState(existing ? String(existing.amount) : '');
  if (!habit) return null;

  const done = habit.unit === 'done';
  const parsed = Number(amountText);
  const amount = done ? 1 : amountText.trim() && isLoggableAmount(parsed) ? parsed : null;
  const recent = state.activities
    .filter((a) => a.habitId === habit.id && inBackfillWindow(a.occurredAt, now))
    .sort((a, b) => b.occurredAt - a.occurredAt);

  /** Saves a core change; the window may have closed since the screen opened (past midnight), which the core refuses. */
  async function attempt(...args: Parameters<typeof save>) {
    try {
      return await save(...args);
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      Alert.alert('Too late to change', e.message);
      return null;
    }
  }

  async function commit(amount: number) {
    const newId = randomUUID();
    const saved = await attempt((s) => {
      const t = Date.now();
      // Keep the original time when the day is unchanged; a new Activity for today is dated now.
      const base = existing?.occurredAt ?? t;
      const occurredAt = day === dayStart(base) ? base : day;
      const { activity, stats, weeks } = existing
        ? editActivity(existing, habit!, s, { amount, occurredAt, now: t })
        : logPastActivity(habit!, s, { id: newId, amount, occurredAt, now: t });
      return { activities: [activity], stats, weeks };
    });
    if (!saved) return;
    if (existing) router.back();
    else router.replace({ pathname: '/xp-earned', params: { activityId: newId } });
    celebrateLevelUps(saved);
  }

  function submit() {
    if (amount === null) return;
    if (habit!.unit === 'minutes') confirmLongActivity(amount, () => commit(amount));
    else commit(amount);
  }

  function remove(activity: Activity) {
    Alert.alert('Delete this Activity?', `Its ${totalXp(activity.xp)} XP comes off your Stats.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const saved = await attempt((s) => deleteActivity(activity, s, Date.now()), { activities: [activity] });
          if (saved) router.back();
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ headerShown: true, title: `${existing ? 'Edit' : 'Add'} ${habit.name}` }} />

      <Text style={styles.label}>Day</Text>
      <View style={styles.row}>
        {backfillDays(now).map((d, i) => (
          <Pressable
            key={d}
            onPress={() => setDay(d)}
            style={[styles.chip, day === d && styles.chipOn]}
            accessibilityRole="radio"
            accessibilityState={{ selected: day === d }}
          >
            <Text>{i === 0 ? 'Today' : i === 1 ? 'Yesterday' : weekday(d, 'long')}</Text>
          </Pressable>
        ))}
      </View>

      {!done && (
        <>
          <Text style={styles.label}>How many {habit.unit}?</Text>
          <TextInput style={styles.input} keyboardType="number-pad" value={amountText} onChangeText={setAmountText} />
        </>
      )}
      <Button title={existing ? 'Save changes' : 'Add'} disabled={amount === null} onPress={submit} />
      {existing && <Button title="Delete" color="#c92a2a" onPress={() => remove(existing)} />}

      {!existing && (
        <>
          <Text style={styles.label}>Activities you can still fix</Text>
          {!recent.length && <Text style={styles.hint}>None in the last {BACKFILL_DAYS} days.</Text>}
          {recent.map((a) => (
            <Button
              key={a.id}
              title={`${weekday(a.occurredAt, 'short')}: ${amountLabel(habit.unit, a.amount)} · +${totalXp(a.xp)} XP`}
              onPress={() => router.push(`/activity?id=${a.id}`)}
            />
          ))}
          <Text style={styles.hint}>Older Activities are locked so past weeks stay as they were.</Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 8 },
  label: { marginTop: 8, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#f1f3f5' },
  chipOn: { backgroundColor: '#a5d8ff' },
  hint: { color: '#868e96' },
});
