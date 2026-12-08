import { StyleSheet, Text, View } from 'react-native';

import { levelOf } from '../core';

/** A Level with its progress bar toward the next one. */
export function LevelRow({ name, xp, big }: { name: string; xp: number; big?: boolean }) {
  const { level, xpIntoLevel, xpForLevel } = levelOf(xp);
  return (
    <View style={styles.block}>
      <View style={styles.row}>
        <Text style={big ? styles.title : styles.name}>
          {name} · Level {level}
        </Text>
        <Text>
          {xpIntoLevel}/{xpForLevel} XP
        </Text>
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: xpForLevel, now: xpIntoLevel }}
      >
        <View style={[styles.fill, { width: `${(100 * xpIntoLevel) / xpForLevel}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontSize: 22, fontWeight: '700' },
  name: { fontSize: 16, fontWeight: '600' },
  track: { height: 8, borderRadius: 4, backgroundColor: '#e9ecef', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#4c6ef5' },
});
