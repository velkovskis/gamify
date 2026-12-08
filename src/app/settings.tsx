import { File, Paths } from 'expo-file-system';
import { Stack } from 'expo-router';
import { shareAsync } from 'expo-sharing';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { themed, type } from '../components/theme';
import { exportBackup, goalStatus, importBackup, lastExportLabel, type GameState } from '../core';
import { useGame } from '../storage/GameStore';
import { loadLastExport, saveLastExport } from '../storage/lastExport';

/** Export all data to one file through the share dialog; Import a file after confirmation (replaces everything). */
export default function SettingsScreen() {
  const styles = useStyles();
  const { state, replace } = useGame();
  const [lastExportAt, setLastExportAt] = useState(loadLastExport);

  async function exportData() {
    try {
      const now = Date.now();
      const file = new File(Paths.cache, `gamify-backup-${new Date(now).toISOString().slice(0, 10)}.json`);
      await file.write(exportBackup(state, { now }));
      await shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your gamify backup' });
      // shortcut: expo-sharing resolves the same way when the share dialog is cancelled, so a cancel still counts as an export.
      saveLastExport(now);
      setLastExportAt(now);
    } catch (e) {
      Alert.alert('Export failed', String(e));
    }
  }

  async function importData() {
    let text: string;
    try {
      const picked = await File.pickFileAsync();
      if (picked.canceled) return;
      text = await picked.result.text();
    } catch (e) {
      Alert.alert('Could not read the file', String(e));
      return;
    }
    const result = importBackup(text);
    if (!result.ok) {
      Alert.alert('Import failed', `${result.error}\n\nYour data was not changed.`);
      return;
    }
    Alert.alert('Replace all your data?', `${summary(result.state)}\n\nEverything currently in the app is replaced. This can't be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Replace',
        style: 'destructive',
        onPress: () =>
          replace(result.state).then(
            () => Alert.alert('Backup imported'),
            (e) => Alert.alert('Import failed', `${String(e)}\n\nYour data was not changed.`),
          ),
      },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: 'Settings' }} />
      <Text style={styles.label} accessibilityRole="header">
        Backup
      </Text>
      <Text style={styles.body}>Your data lives only on this phone. Export it to Drive or email to keep it safe.</Text>
      <Button title="Export data" onPress={exportData} />
      <Text style={styles.detail}>{lastExportLabel(lastExportAt, Date.now())}</Text>
      <Button title="Import backup" variant="tonal" onPress={importData} />
    </Screen>
  );
}

function summary(s: GameState): string {
  const active = s.habits.filter((h) => !h.archived).length;
  const goals = s.goals.filter((g) => goalStatus(g) !== 'removed').length;
  return `The backup has ${active} Habits, ${goals} Goals, ${s.rewards.length} Rewards, ${s.stats.length} Stats and ${s.activities.length} Activities.`;
}

const useStyles = themed((c) =>
  StyleSheet.create({
    label: { ...type.title, color: c.onSurface },
    body: { ...type.body, color: c.onSurface },
    detail: { ...type.small, textAlign: 'center', marginBottom: 12, color: c.onSurfaceVariant },
  }),
);
