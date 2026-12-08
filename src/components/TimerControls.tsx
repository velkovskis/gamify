import { useState } from 'react';
import { Button, StyleSheet, Text, TextInput } from 'react-native';

import { amountLabel, isLoggableAmount, timedMinutes, trimmedMinutes } from '../core';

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

/** Start → Stop → trim and Save (or Discard): the one timer flow, shared by Timed Habits and standalone Timed Goals. */
export function TimerControls({ startedAt, blocked, onStart, onDiscard, onLog }: Props) {
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const [amountText, setAmountText] = useState('');
  const amount = loggable(amountText);

  if (startedAt !== null && stoppedAt !== null) {
    const measured = timedMinutes(startedAt, stoppedAt);
    const trimmed = amount === null ? null : trimmedMinutes(amount, startedAt, stoppedAt);
    const reset = () => {
      setStoppedAt(null);
      setAmountText('');
    };
    return (
      <>
        <Text>Timed {amountLabel('timed', measured)}. Trim it if the timer ran too long:</Text>
        <TextInput style={styles.input} keyboardType="number-pad" value={amountText} onChangeText={setAmountText} />
        <Button
          title={trimmed === null ? 'Save' : `Save ${amountLabel('timed', trimmed)}`}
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

  return <Button title="Start" disabled={blocked} onPress={onStart} />;
}

const styles = StyleSheet.create({
  input: { padding: 8, borderRadius: 8, backgroundColor: '#fff', fontSize: 16 },
});
