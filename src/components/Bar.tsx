import { StyleSheet, View } from 'react-native';

import { useColors } from './theme';

/** A progress bar. `flood` draws it for a flooded card. */
export function Bar({ value, max, color, flood }: { value: number; max: number; color?: string; flood?: boolean }) {
  const c = useColors();
  return (
    <View
      // The outline keeps an empty bar visible on paper in daylight.
      style={[styles.track, flood ? { backgroundColor: c.onFloodFaint } : { backgroundColor: c.surfaceVariant, borderWidth: 1, borderColor: c.outline }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max, now: value }}
    >
      <View style={[styles.fill, { width: `${Math.min(100, (100 * value) / max)}%`, backgroundColor: flood ? c.onFlood : (color ?? c.primary) }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});
