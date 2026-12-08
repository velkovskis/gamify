import { router } from 'expo-router';
import { Button, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../../components/Screen';
import { LevelRow } from '../../components/LevelRow';
import { confirmDeleteReward, confirmTakeReward } from '../../components/alerts';
import { overallXp, rewardStatus, statName, takeReward, type Reward, type RewardStatus } from '../../core';
import { useGame } from '../../storage/GameStore';

export default function ProfileScreen() {
  const { state, save, deleteReward } = useGame();
  const target = (r: Reward) => `${statName(state.stats, r.statId)} Level ${r.level}`;
  const listed = (status: RewardStatus) => state.rewards.filter((r) => rewardStatus(r) === status);
  const [locked, unlocked, taken] = [listed('locked'), listed('unlocked'), listed('taken')];

  function take(reward: Reward) {
    confirmTakeReward(reward.name, () =>
      save((s) => ({ rewards: [takeReward(s.rewards.find((r) => r.id === reward.id)!, Date.now())] })),
    );
  }

  const deleteButton = (reward: Reward) => (
    <Button title="Delete" color="#c92a2a" onPress={() => confirmDeleteReward(reward.name, () => deleteReward(reward.id))} />
  );

  return (
    <Screen contentContainerStyle={styles.screen}>
      <LevelRow name="Overall" xp={overallXp(state)} big />
      {state.stats.map((stat) => (
        <LevelRow key={stat.id} name={stat.name} xp={stat.xp} />
      ))}

      <Text style={styles.title}>Rewards</Text>
      <Text style={styles.heading}>Next up</Text>
      {locked.map((r) => (
        <Pressable
          key={r.id}
          onPress={() => router.push({ pathname: '/reward', params: { id: r.id } })}
          style={styles.row}
          accessibilityRole="button"
        >
          <Text style={styles.name}>{r.name}</Text>
          <Text>Locked · {target(r)}</Text>
        </Pressable>
      ))}
      <Button title="Add Reward" onPress={() => router.push('/reward')} />

      {unlocked.length > 0 && <Text style={styles.heading}>Unlocked</Text>}
      {unlocked.map((r) => (
        <View key={r.id} style={styles.row}>
          <Text style={styles.name}>{r.name}</Text>
          <Button title="Done" onPress={() => take(r)} />
          {deleteButton(r)}
        </View>
      ))}

      {taken.length > 0 && <Text style={styles.heading}>Taken</Text>}
      {taken.map((r) => (
        <View key={r.id} style={styles.row}>
          <Text style={[styles.name, styles.taken]}>
            {r.name} · {target(r)}
          </Text>
          {deleteButton(r)}
        </View>
      ))}

      <Button title="Settings" onPress={() => router.push('/settings')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 16 },
  title: { fontSize: 22, fontWeight: '700', marginTop: 8 },
  heading: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontSize: 16 },
  taken: { color: '#adb5bd' },
});
