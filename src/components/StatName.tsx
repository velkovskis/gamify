import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { Stat } from '../core';

/** A Stat's name as an inline rename field, with its XP. An empty name falls back to the current one. */
export function StatName({ stat, onRename }: { stat: Stat; onRename(name: string): void }) {
  const [draft, setDraft] = useState(stat.name);
  function commit() {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== stat.name) onRename(trimmed);
    else setDraft(stat.name);
  }
  return (
    <View style={styles.row}>
      <TextInput style={styles.input} value={draft} onChangeText={setDraft} onEndEditing={commit} />
      <Text>{stat.xp} XP</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 8 },
});
