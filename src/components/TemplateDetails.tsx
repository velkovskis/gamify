import { StyleSheet, Text } from 'react-native';

import { amountLabel, statName, XP_PER, type Stat, type Template } from '../core';

/** How a Template is measured, its XP, its Minimum, and the Stats it feeds. */
export function TemplateDetails({ template, stats }: { template: Template; stats: Stat[] }) {
  const lines =
    template.measure === 'action'
      ? [`Done = ${XP_PER.action} XP`]
      : [
          `Timed: ${XP_PER.timed} XP per minute · session ${amountLabel('timed', template.sessionAmount)}`,
          `Minimum: ${amountLabel('timed', template.minimumAmount)}`,
        ];
  const feeds = template.stats.map((s) => `${statName(stats, s.statId)} ${s.percent}%`).join(', ');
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
