import { StyleSheet, View, type ColorValue } from 'react-native';

import { useColors } from './theme';

/** Navigation bar icons, drawn in one 2dp stroke: a ticked circle, a flag, a person. The active one sits on an indigo pill. */
export function TabIcon({ name, focused, color: tint }: { name: 'habits' | 'goals' | 'profile'; focused: boolean; color: ColorValue }) {
  const c = useColors();
  const color = focused ? c.onPrimary : tint;
  return (
    <View style={[styles.pill, focused && { backgroundColor: c.primary }]}>
      {name === 'habits' ? (
        <View style={[styles.circle, { borderColor: color }]}>
          <View style={[styles.tick, { borderColor: color }]} />
        </View>
      ) : name === 'goals' ? (
        <View style={styles.flag}>
          <View style={[styles.pole, { backgroundColor: color }]} />
          <View style={[styles.cloth, { borderColor: color }]} />
        </View>
      ) : (
        <View style={styles.person}>
          <View style={[styles.head, { borderColor: color }]} />
          <View style={[styles.shoulders, { borderColor: color }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { width: 64, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  // Two sides of a box turned 45 degrees make the tick; nudged up so it sits optically centred.
  tick: { width: 5, height: 9, marginTop: -2, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }] },
  flag: { width: 16, height: 20, flexDirection: 'row' },
  pole: { width: 2, height: 20, borderRadius: 1 },
  cloth: { width: 14, height: 11, borderWidth: 2, borderLeftWidth: 0, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  person: { height: 20, alignItems: 'center', justifyContent: 'space-between' },
  head: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  shoulders: { width: 18, height: 8, borderTopLeftRadius: 9, borderTopRightRadius: 9, borderWidth: 2, borderBottomWidth: 0 },
});
