import { StyleSheet, Text } from 'react-native';

import type { Measure, Stat, StatShare } from '../core';

const UNIT_LABEL = { minutes: 'min', pages: 'page', reps: 'rep', done: 'done' } as const;

/** What a Template measures, its XP conversion, its Minimum, and the Stats it feeds. */
export function TemplateDetails({ measure, shares, stats }: { measure: Measure; shares: StatShare[]; stats: Stat[] }) {
  const unit = UNIT_LABEL[measure.unit];
  const lines =
    measure.unit === 'done'
      ? [`Done = ${measure.xpPerUnit} XP`, 'Minimum: –']
      : [
          `1 ${unit} = ${measure.xpPerUnit} XP · session ${measure.sessionAmount} ${unit}`,
          `Minimum: ${measure.minimumAmount} ${unit}`,
        ];
  const feeds = shares.map((s) => `${stats.find((st) => st.id === s.statId)?.name ?? '?'} ${s.percent}%`).join(', ');
  return (
    <>
      {lines.map((line) => (
        <Text key={line} style={styles.detail}>
          {line}
        </Text>
      ))}
      <Text style={styles.detail}>{feeds}</Text>
    </>
  );
}

const styles = StyleSheet.create({ detail: { color: '#495057' } });
