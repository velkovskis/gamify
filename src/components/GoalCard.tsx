import { Button, StyleSheet, Text, View } from 'react-native';

import { deadlineLabel, type Goal } from '../core';
import { TimerControls } from './TimerControls';

interface Props {
  goal: Goal;
  /** Minutes logged toward it so far (Timed). */
  progress: number;
  now: number;
  /** Name of the Habit feeding it; a linked Goal is logged through that Habit, so it has no timer of its own. */
  habitName: string | null;
  /** Start time of this Goal's running timer, or null. */
  startedAt: number | null;
  /** Another timer is running (one at a time). */
  blocked: boolean;
  onStart(): void;
  onDiscard(): void;
  onLog(amount: number, startedAt: number): void;
  /** Action Goals: one Done finishes it. */
  onDone(): void;
  /** Opens the Goal editor. */
  onEdit(): void;
}

/** Minutes as hours for screens, to one decimal: 90 → "1.5". */
export function hours(minutes: number): string {
  return String(Math.round(minutes / 6) / 10);
}

/** One open Goal on the Goals tab: progress toward its target and its own timer (standalone Timed) or Done (standalone Action), and the deadline countdown. */
export function GoalCard({ goal, progress, now, habitName, startedAt, blocked, onStart, onDiscard, onLog, onDone, onEdit }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.name} onPress={onEdit} accessibilityRole="link">
        {goal.name} ✎
      </Text>
      {goal.measure === 'timed' && (
        <Text>
          {hours(progress)} / {hours(goal.targetMinutes!)} hours
        </Text>
      )}
      {goal.deadline && <Text>{deadlineLabel(goal.deadline, now)}</Text>}
      {habitName !== null ? (
        <Text>Fed by {habitName}</Text>
      ) : goal.measure === 'timed' ? (
        <TimerControls startedAt={startedAt} blocked={blocked} onStart={onStart} onDiscard={onDiscard} onLog={onLog} />
      ) : (
        <Button title="Done" onPress={onDone} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 8, borderRadius: 12, backgroundColor: '#f1f3f5' },
  name: { fontSize: 18, fontWeight: '600' },
});
