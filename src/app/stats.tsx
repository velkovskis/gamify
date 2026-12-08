import { randomUUID } from 'expo-crypto';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { StatName } from '../components/StatName';
import { newStat } from '../core';
import { useGame } from '../storage/GameStore';

/** Add Stats and rename any Stat. Habits point at Stats by id, so a rename carries over everywhere. */
export default function StatsScreen() {
  const { state, save } = useGame();
  const [name, setName] = useState('');

  async function add() {
    if (!name.trim()) return;
    await save({ stats: [newStat(name, { id: randomUUID(), now: Date.now() })] });
    setName('');
  }

  // From the latest state: a stale `stat` would write back old XP.
  function rename(id: string, name: string) {
    save((s) => ({ stats: s.stats.filter((x) => x.id === id).map((x) => ({ ...x, name, updatedAt: Date.now() })) }));
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ headerShown: true, title: 'Stats' }} />
      <Text style={styles.label}>Tap a name to rename it</Text>
      {state.stats.map((stat) => (
        <StatName key={stat.id} stat={stat} onRename={(name) => rename(stat.id, name)} />
      ))}
      <Text style={styles.label}>New Stat</Text>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.grow]}
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
          placeholder="e.g. Crafts"
        />
        <Button title="Add" onPress={add} disabled={!name.trim()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 8 },
  label: { marginTop: 8, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
});
