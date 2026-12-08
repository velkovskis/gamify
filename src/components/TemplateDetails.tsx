import { StyleSheet, Text } from 'react-native';

import { amountLabel, statName, unitName, type Measure, type Stat, type StatShare } from '../core';

/** What a Template measures, its XP conversion, its Minimum, and the Stats it feeds. */
export function TemplateDetails({ measure, shares, stats }: { measure: Measure; shares: StatShare[]; stats: Stat[] }) {
  const lines =
    measure.unit === 'done'
      ? [`Done = ${measure.xpPerUnit} XP`, 'Minimum: –']
      : [
          `1 ${unitName(measure.unit, 1)} = ${measure.xpPerUnit} XP · session ${amountLabel(measure.unit, measure.sessionAmount)}`,
          `Minimum: ${amountLabel(measure.unit, measure.minimumAmount)}`,
        ];
  const feeds = shares.map((s) => `${statName(stats, s.statId)} ${s.percent}%`).join(', ');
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
