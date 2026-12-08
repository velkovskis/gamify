import { router } from 'expo-router';
import { Button, ScrollView, StyleSheet } from 'react-native';

import { LevelRow } from '../../components/LevelRow';
import { overallXp } from '../../core';
import { useGame } from '../../storage/GameStore';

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
});
