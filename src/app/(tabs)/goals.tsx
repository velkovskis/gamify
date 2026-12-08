import { router } from 'expo-router';
import { Button, StyleSheet, Text, View } from 'react-native';

import { GoalCard, hours } from '../../components/GoalCard';
import { Screen } from '../../components/Screen';
import { useLogActivity } from '../../components/useLogActivity';
import { goalProgress } from '../../core';
import { useGame } from '../../storage/GameStore';
import { useTimer } from '../../storage/timer';

/** Open Goals with their progress and timers, then the Finished list. */
export default function GoalsScreen() {
  const { state } = useGame();
  const [timer, setTimer] = useTimer();
  const onLog = useLogActivity();
  const goals = state.goals.filter((g) => !g.removed);
  const open = goals.filter((g) => g.finishedAt === null);
  const finished = goals.filter((g) => g.finishedAt !== null).sort((a, b) => b.finishedAt! - a.finishedAt!);
  const now = Date.now();

  return (
    <Screen contentContainerStyle={styles.screen}>
      {open.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          progress={goalProgress(goal, state.activities)}
          habitName={state.habits.find((h) => h.id === goal.habitId)?.name ?? null}
          now={now}
          startedAt={timer?.goalId === goal.id ? timer.startedAt : null}
          blocked={!!timer && timer.goalId !== goal.id}
          onStart={() => setTimer({ goalId: goal.id, startedAt: Date.now() })}
          onDiscard={() => setTimer(null)}
          onLog={(amount, startedAt) => onLog(goal, amount, startedAt)}
          onDone={() => onLog(goal, 1)}
          onEdit={() => router.push(`/goal?id=${goal.id}`)}
        />
      ))}
      <Button title="+ New Goal" onPress={() => router.push('/goal')} />
      {finished.length > 0 && <Text style={styles.heading}>Finished</Text>}
      {finished.map((goal) => (
        <View key={goal.id} style={styles.finished}>
          <Text style={styles.name}>{goal.name}</Text>
          <Text>
            {goal.measure === 'timed' && `${hours(goal.targetMinutes!)} hours, `}
            {`finished ${new Date(goal.finishedAt!).toLocaleDateString()}, `}
            {`+${goal.completionBonusXp} bonus XP`}
          </Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  heading: { marginTop: 16, fontSize: 16, fontWeight: '600' },
  finished: { padding: 16, gap: 4, borderRadius: 12, backgroundColor: '#f8f9fa' },
  name: { fontSize: 16, fontWeight: '600', color: '#555' },
});
