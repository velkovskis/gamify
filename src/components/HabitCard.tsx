import { StyleSheet, Text, View } from 'react-native';

import type { Habit, Millis } from '../core';
import { Button } from './Button';
import { Stamps, type Slot } from './Stamps';
import { TimerControls } from './TimerControls';
import { habitInk, themed, type, useColors } from './theme';

interface Props {
  habit: Habit;
  /** The days with an Activity this week (local midnights, oldest first), shown against the Weekly target. */
  days: Millis[];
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
  /** Opens the Habit editor. */
  onEdit(): void;
  /** Removes (archives) the Habit, after a confirm. */
  onRemove(): void;
}

const DAY_LETTERS = 'SMTWTFS';

/** One slot per day of the Weekly target (more when the week went over it), stamped with the weekday of each day done. */
function weekSlots(days: Millis[], weeklyTarget: number): Slot[] {
  const done: Slot[] = days.map((day) => ({ kind: 'done', label: DAY_LETTERS[new Date(day).getDay()] }));
  const open: Slot[] = Array.from({ length: Math.max(0, weeklyTarget - days.length) }, () => ({ kind: 'open' }));
  return [...done, ...open];
}

/** One Habit on the Habits tab: this week's stamps, and a timer for a Timed Habit or one tap "Done" for an Action. A running timer floods the card. */
export function HabitCard({ habit, days, goalName, startedAt, blocked, onStart, onDiscard, onLog, onEdit, onRemove }: Props) {
  const c = useColors();
  const styles = useStyles();
  const flood = startedAt !== null;
  const ink = habitInk(c, habit.stats);
  return (
    <View style={[styles.card, flood && styles.flood]}>
      <Text style={[styles.name, flood && styles.onFlood]} accessibilityRole="header">
        {habit.name}
      </Text>
      <Text style={[styles.meta, flood && styles.onFloodMuted]}>
        {days.length}/{habit.weeklyTarget} days this week
      </Text>
      {goalName !== null && <Text style={[styles.meta, flood && styles.onFloodMuted]}>Feeds Goal: {goalName}</Text>}
      <View style={styles.body}>
        <Stamps slots={weekSlots(days, habit.weeklyTarget)} ink={ink} flood={flood} />
        <View style={[styles.action, flood && styles.wide]}>
          {habit.measure === 'action' ? (
            <Button title="Done" onPress={() => onLog(1)} />
          ) : (
            <TimerControls startedAt={startedAt} blocked={blocked} onStart={onStart} onDiscard={onDiscard} onLog={onLog} />
          )}
        </View>
      </View>
      <View style={styles.actions}>
        <Button title="Edit" variant={flood ? 'inverseText' : 'text'} onPress={onEdit} accessibilityLabel={`Edit ${habit.name}`} />
        <Button title="Remove" variant={flood ? 'inverseText' : 'text'} onPress={onRemove} accessibilityLabel={`Remove ${habit.name}`} />
      </View>
    </View>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    card: { padding: 16, paddingBottom: 4, gap: 4, borderRadius: 16, backgroundColor: c.surface },
    flood: { backgroundColor: c.flood },
    name: { ...type.title, color: c.onSurface },
    meta: { ...type.small, color: c.onSurfaceVariant },
    onFlood: { color: c.onFlood },
    onFloodMuted: { color: c.onFloodMuted },
    body: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 8 },
    // The button keeps to the right edge, also when a long stamp row pushes it onto its own line.
    action: { flexGrow: 1, alignItems: 'flex-end' },
    // A running timer takes the full line under the stamps.
    wide: { flexBasis: '100%', alignItems: 'stretch' },
    // Pulled left so the text buttons' labels line up with the card's text.
    actions: { flexDirection: 'row', gap: 8, marginLeft: -12 },
  }),
);
