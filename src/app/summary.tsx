import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { Stamps, type Slot } from '../components/Stamps';
import { habitInk, themed, type, useColors } from '../components/theme';
import { fromDateKey, markSeen, statName, unseenWeeks, type HabitWeek } from '../core';
import { useGame } from '../storage/GameStore';

/** A past week's card: a numbered stamp per day done, a pale stamp for the forgiven Miss, and the slots left open. */
function weekSlots({ weeklyTarget, daysDone, forgiven }: HabitWeek): Slot[] {
  const slots = (kind: Slot['kind'], length: number) =>
    Array.from({ length: Math.max(0, length) }, (_, i): Slot => ({ kind, label: kind === 'done' ? String(i + 1) : undefined }));
  return [...slots('done', daysDone), ...slots('pale', forgiven), ...slots('open', weeklyTarget - daysDone - forgiven)];
}

/** Monday summary: every evaluated week not shown yet, in one view. Shown once: the weeks are marked seen on open. */
export default function SummaryScreen() {
  const c = useColors();
  const styles = useStyles();
  const { state, save } = useGame();
  // Keep the weeks from first render; marking them seen empties `unseenWeeks`.
  const [weeks] = useState(() => unseenWeeks(state.weeks));
  useEffect(() => {
    const ids = new Set(weeks.map((w) => w.id));
    // Mark the stored records (a late fix may have revised one since this render), not the snapshot.
    if (weeks.length) save((s) => ({ weeks: markSeen(s.weeks.filter((w) => ids.has(w.id)), Date.now()) }));
  }, [weeks, save]);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: weeks.length > 1 ? `${weeks.length} weeks` : 'Last week' }} />
      {weeks.map((week) => (
        <View key={week.id} style={styles.week}>
          <Text style={styles.heading} accessibilityRole="header">
            Week of {new Date(fromDateKey(week.week)).toLocaleDateString()}
          </Text>
          {week.habits.map((h) => {
            const habit = state.habits.find((x) => x.id === h.habitId);
            return (
              <View key={h.habitId} style={styles.habit}>
                <Text style={styles.line}>
                  {habit?.name ?? 'Unknown Habit'}: {h.daysDone}/{h.weeklyTarget} days
                  {h.misses ? ` · ${h.forgiven} Miss forgiven, ${h.charged} charged` : ''}
                </Text>
                <Stamps slots={weekSlots(h)} ink={habitInk(c, habit?.stats)} />
              </View>
            );
          })}
          <View style={styles.changes}>
            {Object.entries(week.xpLost).map(([statId, xp]) => (
              <Text key={statId} style={styles.line}>
                {statName(state.stats, statId)}: −{xp} XP
              </Text>
            ))}
            {week.levelChanges.map((change) => (
              <Text key={change.statId ?? 'overall'} style={styles.line}>
                {statName(state.stats, change.statId)}: Level {change.from} → {change.to}
              </Text>
            ))}
            {!Object.keys(week.xpLost).length && <Text style={styles.line}>No XP lost.</Text>}
          </View>
        </View>
      ))}
      <Button title="Got it" onPress={() => router.back()} />
    </Screen>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    week: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: c.surface },
    heading: { ...type.title, color: c.onSurface },
    habit: { gap: 4 },
    changes: { gap: 4 },
    line: { ...type.body, color: c.onSurface },
  }),
);
