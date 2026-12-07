import { randomUUID } from 'expo-crypto';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { newStat, type Stat } from '../core';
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

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ headerShown: true, title: 'Stats' }} />
      <Text style={styles.label}>Tap a name to rename it</Text>
      {state.stats.map((stat) => (
        <StatName key={stat.id} stat={stat} onRename={(n) => save({ stats: [{ ...stat, name: n, updatedAt: Date.now() }] })} />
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

function StatName({ stat, onRename }: { stat: Stat; onRename(name: string): void }) {
  const [draft, setDraft] = useState(stat.name);
  function commit() {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== stat.name) onRename(trimmed);
    else setDraft(stat.name); // an empty name falls back to the current one
  }
  return (
    <View style={styles.row}>
      <TextInput style={[styles.input, styles.grow]} value={draft} onChangeText={setDraft} onEndEditing={commit} />
      <Text>{stat.xp} XP</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 8 },
  label: { marginTop: 8, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
});
