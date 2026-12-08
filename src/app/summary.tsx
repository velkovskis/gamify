import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';

import { fromDateKey, markSeen, unseenWeeks } from '../core';
import { useGame } from '../storage/GameStore';

/** Monday summary: every evaluated week not shown yet, in one view. Shown once: the weeks are marked seen on open. */
export default function SummaryScreen() {
  const { state, save } = useGame();
  // Keep the weeks from first render; marking them seen empties `unseenWeeks`.
  const [weeks] = useState(() => unseenWeeks(state.weeks));
  useEffect(() => {
    if (weeks.length) save({ weeks: markSeen(weeks, Date.now()) });
  }, [weeks, save]);

  const statName = (id: string | null) => (id === null ? 'Overall' : (state.stats.find((s) => s.id === id)?.name ?? 'Unknown Stat'));

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: weeks.length > 1 ? `${weeks.length} weeks` : 'Last week' }} />
      {weeks.map((week) => (
        <View key={week.id} style={styles.week}>
          <Text style={styles.heading}>Week of {new Date(fromDateKey(week.week)).toLocaleDateString()}</Text>
          {week.habits.map((h) => (
            <Text key={h.habitId}>
              {state.habits.find((x) => x.id === h.habitId)?.name ?? 'Unknown Habit'}: {h.daysDone}/{h.weeklyTarget} days
              {h.misses ? ` · ${h.forgiven} Miss forgiven, ${h.charged} charged` : ''}
            </Text>
          ))}
          {Object.entries(week.xpLost).map(([statId, xp]) => (
            <Text key={statId}>
              {statName(statId)}: −{xp} XP
            </Text>
          ))}
          {week.levelChanges.map((c) => (
            <Text key={c.statId ?? 'overall'}>
              {statName(c.statId)}: Level {c.from} → {c.to}
            </Text>
          ))}
          {!Object.keys(week.xpLost).length && <Text>No XP lost.</Text>}
        </View>
      ))}
      <Button title="Got it" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 16 },
  week: { gap: 4 },
  heading: { fontSize: 18, fontWeight: '600' },
});
