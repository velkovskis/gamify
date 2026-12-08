import { StyleSheet, Text, View } from 'react-native';

import { levelOf } from '../core';
import { Bar } from './Bar';
import { Stamp } from './Stamps';
import { inkOf, themed, type, useColors } from './theme';

interface Props {
  name: string;
  xp: number;
  /** The Stat whose ink it prints in; null is the overall Level. */
  statId: string | null;
  big?: boolean;
}

/** A Level, stamped, with its progress bar toward the next one. */
export function LevelRow({ name, xp, statId, big }: Props) {
  const c = useColors();
  const styles = useStyles();
  const { level, xpIntoLevel, xpForLevel } = levelOf(xp);
  const ink = inkOf(c, statId);
  return (
    <View style={styles.row}>
      <Stamp kind="done" size={big ? 56 : 40} ink={ink} label={String(level)} />
      <View style={styles.main}>
        <View style={styles.line}>
          <Text style={big ? styles.title : styles.name}>
            {name} · Level {level}
          </Text>
          <Text style={styles.xp}>
            {xpIntoLevel}/{xpForLevel} XP
          </Text>
        </View>
        <Bar value={xpIntoLevel} max={xpForLevel} color={ink} />
      </View>
    </View>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    main: { flex: 1, gap: 6 },
    line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 8 },
    title: { ...type.title, color: c.onSurface },
    name: { ...type.subtitle, color: c.onSurface },
    xp: { ...type.small, ...type.numeral, color: c.onSurfaceVariant },
  }),
);
