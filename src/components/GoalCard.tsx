import { StyleSheet, Text, View } from 'react-native';

import { deadlineLabel, hours, type Goal } from '../core';
import { Bar } from './Bar';
import { Button } from './Button';
import { TimerControls } from './TimerControls';
import { themed, type } from './theme';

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

/** One open Goal on the Goals tab: progress toward its target and its own timer (standalone Timed) or Done (standalone Action), and the deadline countdown. A running timer floods the card. */
export function GoalCard({ goal, progress, now, habitName, startedAt, blocked, onStart, onDiscard, onLog, onDone, onEdit }: Props) {
  const styles = useStyles();
  const flood = startedAt !== null;
  const meta = [styles.meta, flood && styles.onFloodMuted];
  return (
    <View style={[styles.card, flood && styles.flood]}>
      <Text style={[styles.name, flood && styles.onFlood]} accessibilityRole="header">
        {goal.name}
      </Text>
      {goal.measure === 'timed' && (
        <>
          <Text style={meta}>
            {hours(progress)} / {hours(goal.targetMinutes!)} hours
          </Text>
          <Bar value={progress} max={goal.targetMinutes!} flood={flood} />
        </>
      )}
      {goal.deadline && <Text style={meta}>{deadlineLabel(goal.deadline, now)}</Text>}
      {habitName !== null && <Text style={meta}>Fed by {habitName}</Text>}
      <View style={styles.body}>
        <View style={styles.edit}>
          <Button title="Edit" variant={flood ? 'inverseText' : 'text'} onPress={onEdit} accessibilityLabel={`Edit ${goal.name}`} />
        </View>
        <View style={[styles.action, flood && styles.wide]}>
          {habitName !== null ? null : goal.measure === 'timed' ? (
            <TimerControls startedAt={startedAt} blocked={blocked} onStart={onStart} onDiscard={onDiscard} onLog={onLog} />
          ) : (
            <Button title="Done" onPress={onDone} />
          )}
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    card: { padding: 16, paddingBottom: 12, gap: 4, borderRadius: 16, backgroundColor: c.surface },
    flood: { backgroundColor: c.flood },
    name: { ...type.title, color: c.onSurface },
    meta: { ...type.small, color: c.onSurfaceVariant },
    onFlood: { color: c.onFlood },
    onFloodMuted: { color: c.onFloodMuted },
    body: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 8 },
    // Pulled left so the text button's label lines up with the card's text.
    edit: { marginLeft: -12 },
    action: { flexGrow: 1, alignItems: 'flex-end' },
    // A running timer takes the full line under Edit.
    wide: { flexBasis: '100%', alignItems: 'stretch' },
  }),
);
