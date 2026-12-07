import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';

import { celebrateLevelUps } from '../../components/levelUp';
import { daysDone, habitFromTemplate, logActivity, timedMinutes, TEMPLATES, type Habit } from '../../core';
import { useGame } from '../../storage/GameStore';

export default function TodayScreen() {
  const { state, save } = useGame();
  // shortcut: timer lives in memory and dies with the app; ticket #6 persists the start time.
  const [timer, setTimer] = useState<{ habitId: string; startedAt: number } | null>(null);
  const now = Date.now();

  async function stop(habit: Habit, startedAt: number) {
    const now = Date.now();
    const { activity, stats } = logActivity(habit, state.stats, {
      id: randomUUID(),
      amount: timedMinutes(startedAt, now),
      occurredAt: startedAt,
      now,
    });
    setTimer(null);
    await save({ activities: [activity], stats });
    celebrateLevelUps(state.stats, stats);
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      {state.habits
        .filter((h) => !h.archived)
        .map((habit) => {
          const running = timer?.habitId === habit.id ? timer : null;
          return (
            <View key={habit.id} style={styles.card}>
              <Text style={styles.name} onPress={() => router.push(`/habit?id=${habit.id}`)}>
                {habit.name} ✎
              </Text>
              <Text>
                {daysDone(habit.id, state.activities, now)}/{habit.weeklyTarget} this week
              </Text>
              {running && <Text>Timing since {new Date(running.startedAt).toLocaleTimeString()}</Text>}
              <Button
                title={running ? 'Stop' : 'Start'}
                disabled={!!timer && !running}
                onPress={() =>
                  running ? stop(habit, running.startedAt) : setTimer({ habitId: habit.id, startedAt: Date.now() })
                }
              />
            </View>
          );
        })}
      <Text style={styles.heading}>Add a Habit</Text>
      <Button title="+ New Habit" onPress={() => router.push('/habit')} />
      {TEMPLATES.map((template) => (
        <Button
          key={template.id}
          title={`+ ${template.name}`}
          onPress={() => save({ habits: [habitFromTemplate(template, { id: randomUUID(), now: Date.now() })] })}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  card: { padding: 16, gap: 8, borderRadius: 12, backgroundColor: '#f1f3f5' },
  name: { fontSize: 18, fontWeight: '600' },
  heading: { marginTop: 16, fontSize: 16, fontWeight: '600' },
});
