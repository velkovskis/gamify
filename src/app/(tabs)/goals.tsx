import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { GoalCard } from '../../components/GoalCard';
import { Screen } from '../../components/Screen';
import { themed, type } from '../../components/theme';
import { useLogActivity } from '../../components/useLogActivity';
import { goalProgress, goalStatus, hours } from '../../core';
import { useGame } from '../../storage/GameStore';
import { useTimer } from '../../storage/timer';

/** Open Goals with their progress and timers, then the Finished list. */
export default function GoalsScreen() {
  const styles = useStyles();
  const { state } = useGame();
  const [timer, setTimer] = useTimer();
  const onLog = useLogActivity();
  const open = state.goals.filter((g) => goalStatus(g) === 'open');
  const finished = state.goals.filter((g) => goalStatus(g) === 'finished').sort((a, b) => b.finishedAt! - a.finishedAt!);
  const now = Date.now();

  return (
    <Screen>
      {open.length === 0 && (
        <Text style={styles.empty}>You have no goals. A goal is a one-off target with a finish line, like reading a certain book.</Text>
      )}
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
      <Button title="New Goal" variant="tonal" onPress={() => router.push('/goal')} />
      {finished.length > 0 && (
        <Text style={styles.heading} accessibilityRole="header">
          Finished
        </Text>
      )}
      {finished.map((goal) => (
        <View key={goal.id} style={styles.finished}>
          <Text style={styles.name}>{goal.name}</Text>
          <Text style={styles.detail}>
            {goal.measure === 'timed' && `${hours(goal.targetMinutes!)} hours, `}
            {`Finished ${new Date(goal.finishedAt!).toLocaleDateString()}, `}
            {`+${goal.completionBonusXp} bonus XP`}
          </Text>
        </View>
      ))}
    </Screen>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    heading: { ...type.subtitle, marginTop: 16, color: c.onSurface },
    empty: { ...type.body, color: c.onSurfaceVariant },
    finished: { padding: 16, gap: 4, borderRadius: 16, backgroundColor: c.surfaceVariant },
    name: { ...type.subtitle, color: c.onSurface },
    detail: { ...type.small, color: c.onSurfaceVariant },
  }),
);
