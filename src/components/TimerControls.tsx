import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { amountLabel, isLoggableAmount, timedMinutes, trimmedMinutes } from '../core';
import { Button } from './Button';
import { Input } from './form';
import { themed, type } from './theme';

interface Props {
  /** Start time of this card's running timer, or null. */
  startedAt: number | null;
  /** Another timer is running (one at a time). */
  blocked: boolean;
  onStart(): void;
  onDiscard(): void;
  /** Saves a timer session: the trimmed minutes and when the timer started. */
  onLog(amount: number, startedAt: number): void;
}

/** The typed amount when the core would accept it, else null. */
function loggable(text: string): number | null {
  const n = Number(text);
  return text.trim() !== '' && isLoggableAmount(n) ? n : null;
}

/**
 * Start → Stop → trim and Save (or Discard): the one timer flow, shared by Timed Habits and standalone Timed Goals.
 * Once started it draws for a flooded (primary) card, which the card switches to while `startedAt` is set.
 */
export function TimerControls({ startedAt, blocked, onStart, onDiscard, onLog }: Props) {
  const styles = useStyles();
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const [amountText, setAmountText] = useState('');
  const amount = loggable(amountText);
  // Elapsed minutes only change once a minute, so a slow tick is enough.
  const [now, setNow] = useState(Date.now);
  const running = startedAt !== null && stoppedAt === null;
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(tick);
  }, [running]);

  if (startedAt !== null && stoppedAt !== null) {
    const measured = timedMinutes(startedAt, stoppedAt);
    const trimmed = amount === null ? null : trimmedMinutes(amount, startedAt, stoppedAt);
    const reset = () => {
      setStoppedAt(null);
      setAmountText('');
    };
    return (
      <View style={styles.trim}>
        <Text style={styles.onFlood}>Timed {amountLabel('timed', measured)}. Trim it if the timer ran too long:</Text>
        <Input keyboardType="number-pad" value={amountText} onChangeText={setAmountText} accessibilityLabel="Minutes to save" />
        <Button
          variant="inverse"
          title={trimmed === null ? 'Save' : `Save ${amountLabel('timed', trimmed)}`}
          disabled={!isLoggableAmount(trimmed ?? 0)}
          onPress={() => {
            onLog(trimmed!, startedAt);
            reset();
          }}
        />
        <Button
          variant="inverseText"
          title="Discard"
          onPress={() => {
            onDiscard();
            reset();
          }}
        />
      </View>
    );
  }

  if (startedAt !== null) {
    return (
      <View style={styles.running}>
        <View style={styles.elapsed}>
          {/* `now` is from the last tick, which can be just before a timer that has only now started. */}
          <Text style={styles.minutes}>{amountLabel('timed', timedMinutes(startedAt, Math.max(now, startedAt)))}</Text>
          <Text style={styles.since}>Timing since {new Date(startedAt).toLocaleTimeString()}</Text>
        </View>
        <Button
          variant="inverse"
          title="Stop"
          onPress={() => {
            const stopped = Date.now();
            setStoppedAt(stopped);
            setAmountText(String(timedMinutes(startedAt, stopped)));
          }}
        />
      </View>
    );
  }

  return <Button title="Start" disabled={blocked} onPress={onStart} />;
}

const useStyles = themed((c) =>
  StyleSheet.create({
    running: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    trim: { gap: 8 },
    elapsed: { flex: 1 },
    minutes: { ...type.headline, ...type.numeral, color: c.onFlood },
    since: { ...type.small, color: c.onFloodMuted },
    onFlood: { ...type.body, color: c.onFlood },
  }),
);
