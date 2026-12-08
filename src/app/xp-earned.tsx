import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Button, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../components/Screen';
import { statName, totalXp } from '../core';
import { useGame } from '../storage/GameStore';

/** Shown right after saving an Activity: the XP it earned, per Stat, and its Goal bonus toward the overall Level. */
export default function XpEarnedScreen() {
  const { activityId } = useLocalSearchParams<{ activityId: string }>();
  const { state } = useGame();
  const activity = state.activities.find((a) => a.id === activityId);
  const owner =
    state.habits.find((h) => h.id === activity?.habitId) ?? state.goals.find((g) => g.id === activity?.goalId);
  const goalBonusXp = activity?.goalBonusXp ?? 0;
  const xp = activity?.xp ?? {};

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: 'XP earned' }} />
      <Text style={styles.total}>+{totalXp(xp) + goalBonusXp} XP</Text>
      {owner && <Text style={styles.habit}>{owner.name}</Text>}
      {Object.entries(xp).map(([statId, earned]) => (
        <View key={statId} style={styles.row}>
          <Text style={styles.stat}>{statName(state.stats, statId)}</Text>
          <Text style={styles.stat}>+{earned} XP</Text>
        </View>
      ))}
      {goalBonusXp > 0 && (
        <View style={styles.row}>
          <Text style={styles.stat}>Goal bonus (overall Level)</Text>
          <Text style={styles.stat}>+{goalBonusXp} XP</Text>
        </View>
      )}
      <Button title="Nice" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'center', padding: 32, gap: 16 },
  total: { fontSize: 48, fontWeight: '700', textAlign: 'center' },
  habit: { fontSize: 18, textAlign: 'center', color: '#555' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { fontSize: 18 },
});
