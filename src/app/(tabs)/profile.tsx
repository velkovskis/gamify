import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { LevelRow } from '../../components/LevelRow';
import { Stamp, type Slot } from '../../components/Stamps';
import { confirmDeleteReward, confirmTakeReward } from '../../components/alerts';
import { inkOf, themed, type, useColors } from '../../components/theme';
import { overallXp, rewardStatus, statName, takeReward, type Reward, type RewardStatus } from '../../core';
import { useGame } from '../../storage/GameStore';

export default function ProfileScreen() {
  const c = useColors();
  const styles = useStyles();
  const { state, save, deleteReward } = useGame();
  const target = (r: Reward) => `${statName(state.stats, r.statId)} Level ${r.level}`;
  const listed = (status: RewardStatus) => state.rewards.filter((r) => rewardStatus(r) === status);
  const [locked, unlocked, taken] = [listed('locked'), listed('unlocked'), listed('taken')];

  function take(reward: Reward) {
    confirmTakeReward(reward.name, () =>
      save((s) => ({ rewards: [takeReward(s.rewards.find((r) => r.id === reward.id)!, Date.now())] })),
    );
  }

  // A Reward is the slot of the Level it waits for: open while Locked, stamped once Unlocked, pale when Taken.
  const slot = (reward: Reward, kind: Slot['kind']) => (
    <Stamp kind={kind} size={40} ink={inkOf(c, reward.statId)} label={String(reward.level)} />
  );
  const deleteButton = (reward: Reward) => (
    <Button
      title="Delete"
      variant="danger"
      accessibilityLabel={`Delete ${reward.name}`}
      onPress={() => confirmDeleteReward(reward.name, () => deleteReward(reward.id))}
    />
  );

  return (
    <Screen>
      <LevelRow name="Overall" xp={overallXp(state)} statId={null} big />
      {state.stats.map((stat) => (
        <LevelRow key={stat.id} name={stat.name} xp={stat.xp} statId={stat.id} />
      ))}

      <Text style={styles.title} accessibilityRole="header">
        Rewards
      </Text>
      <Text style={styles.heading} accessibilityRole="header">
        Next up
      </Text>
      {locked.length === 0 && <Text style={styles.detail}>Nothing waiting. Reward yourself for leveling up.</Text>}
      {locked.map((r) => (
        <Pressable
          key={r.id}
          onPress={() => router.push({ pathname: '/reward', params: { id: r.id } })}
          android_ripple={{ color: c.ripple }}
          style={styles.row}
          accessibilityRole="button"
          accessibilityHint="Opens the Reward editor"
        >
          {slot(r, 'open')}
          <View style={styles.text}>
            <Text style={styles.name}>{r.name}</Text>
            <Text style={styles.detail}>Locked · {target(r)}</Text>
          </View>
        </Pressable>
      ))}
      <Button title="Add Reward" variant="tonal" onPress={() => router.push('/reward')} />

      {unlocked.length > 0 && (
        <Text style={styles.heading} accessibilityRole="header">
          Unlocked
        </Text>
      )}
      {unlocked.map((r) => (
        <View key={r.id} style={styles.card}>
          <View style={styles.row}>
            {slot(r, 'done')}
            <View style={styles.text}>
              <Text style={styles.name}>{r.name}</Text>
              <Text style={styles.detail}>{target(r)}</Text>
            </View>
          </View>
          <View style={styles.actions}>
            {deleteButton(r)}
            <Button title="Done" accessibilityLabel={`Done: ${r.name}`} onPress={() => take(r)} />
          </View>
        </View>
      ))}

      {taken.length > 0 && (
        <Text style={styles.heading} accessibilityRole="header">
          Taken
        </Text>
      )}
      {taken.map((r) => (
        <View key={r.id} style={styles.row}>
          {slot(r, 'pale')}
          <Text style={[styles.text, styles.detail]}>
            {r.name} · {target(r)}
          </Text>
          {deleteButton(r)}
        </View>
      ))}
    </Screen>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    title: { ...type.title, marginTop: 24, color: c.onSurface },
    heading: { ...type.subtitle, marginTop: 8, color: c.onSurface },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
    text: { flex: 1 },
    name: { ...type.body, color: c.onSurface },
    detail: { ...type.small, color: c.onSurfaceVariant },
    card: { padding: 16, paddingBottom: 12, gap: 8, borderRadius: 16, backgroundColor: c.surface },
    actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  }),
);
