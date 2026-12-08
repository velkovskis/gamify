import { useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';

import { amountLabel, isLoggableAmount, timedMinutes, trimmedMinutes, type Habit } from '../core';

interface Props {
  habit: Habit;
  /** Days with an Activity this week, shown against the Weekly target. */
  daysDone: number;
  /** Start time of this Habit's running timer, or null. */
  startedAt: number | null;
  /** Another Habit's timer is running (one at a time). */
  blocked: boolean;
  onStart(): void;
  onDiscard(): void;
  /** `startedAt` is set for timer sessions (they earn the start-timer bonus). */
  onLog(amount: number, startedAt?: number): void;
  /** Tapping the name opens the Habit editor. */
  onEdit(): void;
  /** Opens manual logging for the last few days, where mistaken Activities can be fixed. */
  onPastActivities(): void;
}

/** The typed amount when the core would accept it, else null. */
function loggable(text: string): number | null {
  const n = Number(text);
  return text.trim() !== '' && isLoggableAmount(n) ? n : null;
}

/** One Habit on Today: timer for minutes, a number for pages/reps, one tap for "done". */
export function HabitCard({
  habit,
  daysDone,
  startedAt,
  blocked,
  onStart,
  onDiscard,
  onLog,
  onEdit,
  onPastActivities,
}: Props) {
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const [amountText, setAmountText] = useState('');
  const amount = loggable(amountText);

  const minimum = (
    <Button
      title={`Do the Minimum (${amountLabel(habit.unit, habit.minimumAmount)})`}
      disabled={startedAt !== null}
      onPress={() => onLog(habit.minimumAmount)}
    />
  );

  function body() {
    if (habit.unit === 'done') return <Button title="Done" onPress={() => onLog(1)} />;

    if (habit.unit !== 'minutes') {
      return (
        <>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            placeholder={`How many ${habit.unit}?`}
            value={amountText}
            onChangeText={setAmountText}
          />
          <Button
            title="Log"
            disabled={!amount}
            onPress={() => {
              onLog(amount!);
              setAmountText('');
            }}
          />
          {minimum}
        </>
      );
    }

    if (startedAt !== null && stoppedAt !== null) {
      const measured = timedMinutes(startedAt, stoppedAt);
      const trimmed = amount === null ? null : trimmedMinutes(amount, startedAt, stoppedAt);
      const reset = () => {
        setStoppedAt(null);
        setAmountText('');
      };
      return (
        <>
          <Text>Timed {amountLabel('minutes', measured)}. Trim it if the timer ran too long:</Text>
          <TextInput style={styles.input} keyboardType="number-pad" value={amountText} onChangeText={setAmountText} />
          <Button
            title={trimmed === null ? 'Save' : `Save ${amountLabel('minutes', trimmed)}`}
            disabled={!isLoggableAmount(trimmed ?? 0)}
            onPress={() => {
              onLog(trimmed!, startedAt);
              reset();
            }}
          />
          <Button
            title="Discard"
            color="#888"
            onPress={() => {
              onDiscard();
              reset();
            }}
          />
        </>
      );
    }

    if (startedAt !== null) {
      return (
        <>
          <Text>Timing since {new Date(startedAt).toLocaleTimeString()}</Text>
          <Button
            title="Stop"
            onPress={() => {
              const now = Date.now();
              setStoppedAt(now);
              setAmountText(String(timedMinutes(startedAt, now)));
            }}
          />
        </>
      );
    }

    return (
      <>
        <Button title="Start" disabled={blocked} onPress={onStart} />
        {minimum}
      </>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.name} onPress={onEdit} accessibilityRole="link">
        {habit.name} ✎
      </Text>
      <Text>
        {daysDone}/{habit.weeklyTarget} days this week
      </Text>
      {body()}
      <Button title="Add or fix past Activities" color="#868e96" onPress={onPastActivities} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 8, borderRadius: 12, backgroundColor: '#f1f3f5' },
  name: { fontSize: 18, fontWeight: '600' },
  input: { padding: 8, borderRadius: 8, backgroundColor: '#fff', fontSize: 16 },
});
