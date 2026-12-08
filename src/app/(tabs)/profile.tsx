import { router } from 'expo-router';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';

import { levelOf, overallXp } from '../../core';
import { useGame } from '../../storage/GameStore';

function LevelRow({ name, xp, big }: { name: string; xp: number; big?: boolean }) {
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

export default function ProfileScreen() {
  const { state } = useGame();
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <LevelRow name="Overall" xp={overallXp(state.stats)} big />
      {state.stats.map((stat) => (
        <LevelRow key={stat.id} name={stat.name} xp={stat.xp} />
      ))}
      <Button title="Add or rename Stats" onPress={() => router.push('/stats')} />
      <Button title="Settings" onPress={() => router.push('/settings')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 16 },
  block: { gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontSize: 22, fontWeight: '700' },
  name: { fontSize: 16, fontWeight: '600' },
  track: { height: 8, borderRadius: 4, backgroundColor: '#e9ecef', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#4c6ef5' },
});
