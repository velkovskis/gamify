import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../components/Screen';
import { fromDateKey, markSeen, statName, unseenWeeks } from '../core';
import { useGame } from '../storage/GameStore';

/** Monday summary: every evaluated week not shown yet, in one view. Shown once: the weeks are marked seen on open. */
export default function SummaryScreen() {
  const { state, save } = useGame();
  // Keep the weeks from first render; marking them seen empties `unseenWeeks`.
  const [weeks] = useState(() => unseenWeeks(state.weeks));
  useEffect(() => {
    const ids = new Set(weeks.map((w) => w.id));
    // Mark the stored records (a late fix may have revised one since this render), not the snapshot.
    if (weeks.length) save((s) => ({ weeks: markSeen(s.weeks.filter((w) => ids.has(w.id)), Date.now()) }));
  }, [weeks, save]);

  return (
    <Screen contentContainerStyle={styles.screen}>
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
              {statName(state.stats, statId)}: −{xp} XP
            </Text>
          ))}
          {week.levelChanges.map((c) => (
            <Text key={c.statId ?? 'overall'}>
              {statName(state.stats, c.statId)}: Level {c.from} → {c.to}
            </Text>
          ))}
          {!Object.keys(week.xpLost).length && <Text>No XP lost.</Text>}
        </View>
      ))}
      <Button title="Got it" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 16 },
  week: { gap: 4 },
  heading: { fontSize: 18, fontWeight: '600' },
});
