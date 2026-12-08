import { Button, StyleSheet, Text, View } from 'react-native';

import type { Habit } from '../core';
import { TimerControls } from './TimerControls';

interface Props {
  habit: Habit;
  /** Days with an Activity this week, shown against the Weekly target. */
  daysDone: number;
  /** Name of the open Goal this Habit feeds, or null. */
  goalName: string | null;
  /** Start time of this Habit's running timer, or null. */
  startedAt: number | null;
  /** Another timer is running (one at a time). */
  blocked: boolean;
  onStart(): void;
  onDiscard(): void;
  /** `startedAt` is set for timer sessions (they earn the start-timer bonus). */
  onLog(amount: number, startedAt?: number): void;
  /** Tapping the name opens the Habit editor. */
  onEdit(): void;
  /** Removes (archives) the Habit, after a confirm. */
  onRemove(): void;
}

/** One Habit on the Habits tab: a timer for a Timed Habit, one tap "Done" for an Action. */
export function HabitCard({
  habit,
  daysDone,
  goalName,
  startedAt,
  blocked,
  onStart,
  onDiscard,
  onLog,
  onEdit,
  onRemove,
}: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.name} onPress={onEdit} accessibilityRole="link">
        {habit.name} ✎
      </Text>
      <Text>
        {daysDone}/{habit.weeklyTarget} days this week
      </Text>
      {goalName !== null && <Text>Feeds Goal: {goalName}</Text>}
      {habit.measure === 'action' ? (
        <Button title="Done" onPress={() => onLog(1)} />
      ) : (
        <TimerControls startedAt={startedAt} blocked={blocked} onStart={onStart} onDiscard={onDiscard} onLog={onLog} />
      )}
      <Button title="Remove" color="#c92a2a" onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 8, borderRadius: 12, backgroundColor: '#f1f3f5' },
  name: { fontSize: 18, fontWeight: '600' },
});
