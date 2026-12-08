import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Button, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { celebrateLevelUps } from '../components/levelUp';
import {
  BACKFILL_DAYS,
  backfillDays,
  dayStart,
  deleteActivity,
  editActivity,
  inBackfillWindow,
  isLoggableAmount,
  logPastActivity,
  needsLongSessionConfirmation,
  type Activity,
} from '../core';
import { useGame } from '../storage/GameStore';

const weekday = (t: number, style: 'long' | 'short') => new Date(t).toLocaleDateString(undefined, { weekday: style });

/**
 * Manual entry and fixing mistakes, limited to today and the BACKFILL_DAYS before it.
 * `/activity?habitId=<id>` adds an entry and lists the Habit's entries still in the window;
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
  const unitLabel = habit.unit === 'minutes' ? 'min' : habit.unit;
  const parsed = Number(amountText);
  const amount = done ? 1 : amountText.trim() && isLoggableAmount(parsed) ? parsed : null;
  const recent = state.activities
    .filter((a) => a.habitId === habit.id && inBackfillWindow(a.occurredAt, now))
    .sort((a, b) => b.occurredAt - a.occurredAt);

  /** Runs a core change; the window may have closed since the screen opened (past midnight), which the core refuses. */
  function attempt<T>(change: () => T): T | null {
    try {
      return change();
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      Alert.alert('Too late to change', e.message);
      return null;
    }
  }

  async function commit(amount: number) {
    const t = Date.now();
    // Keep the original time when the day is unchanged; a new entry for today is dated now.
    const base = existing?.occurredAt ?? t;
    const occurredAt = day === dayStart(base) ? base : day;
    const before = state.stats;
    const result = attempt(() =>
      existing
        ? editActivity(existing, habit!, before, { amount, occurredAt, now: t })
        : logPastActivity(habit!, before, { id: randomUUID(), amount, occurredAt, now: t }),
    );
    if (!result) return;
    await save({ activities: [result.activity], stats: result.stats });
    if (existing) router.back();
    else router.replace({ pathname: '/xp-earned', params: { activityId: result.activity.id } });
    celebrateLevelUps(before, result.stats);
  }

  function submit() {
    if (amount === null) return;
    if (habit!.unit === 'minutes' && needsLongSessionConfirmation(amount)) {
      Alert.alert('Are you sure?', `Save a ${amount}-minute session? That's over 3 hours.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save', onPress: () => commit(amount) },
      ]);
    } else {
      commit(amount);
    }
  }

  function remove(activity: Activity) {
    const xp = Object.values(activity.xp).reduce((sum, x) => sum + x, 0);
    Alert.alert('Delete this entry?', `Its ${xp} XP comes off your Stats.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const stats = attempt(() => deleteActivity(activity, state.stats, Date.now()));
          if (!stats) return;
          await save({ stats }, { activities: [activity] });
          router.back();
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
          <Text style={styles.label}>Entries you can still fix</Text>
          {!recent.length && <Text style={styles.hint}>None in the last {BACKFILL_DAYS} days.</Text>}
          {recent.map((a) => (
            <Button
              key={a.id}
              title={`${weekday(a.occurredAt, 'short')}: ${done ? 'done' : `${a.amount} ${unitLabel}`} · +${Object.values(a.xp).reduce((s, x) => s + x, 0)} XP`}
              onPress={() => router.push(`/activity?id=${a.id}`)}
            />
          ))}
          <Text style={styles.hint}>Older entries are locked so past weeks stay as they were.</Text>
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
