import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { Button, Pressable, StyleSheet, Text } from 'react-native';

import { Screen } from '../components/Screen';
import { TemplateDetails } from '../components/TemplateDetails';
import { habitFromTemplate, STARTER_HABIT_LIMIT, templatesToAdd, TEMPLATES } from '../core';
import { useGame } from '../storage/GameStore';

/** First launch: pick 1–3 Templates; each picked one becomes a Habit. */
export default function OnboardingScreen() {
  const { state, save } = useGame();
  // Picked Template ids.
  const [picks, setPicks] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    const next = new Set(picks);
    if (next.has(id)) next.delete(id);
    else if (next.size < STARTER_HABIT_LIMIT) next.add(id);
    setPicks(next);
  }

  async function start() {
    const now = Date.now();
    await save({
      habits: [...picks].map((id) => habitFromTemplate(TEMPLATES.find((t) => t.id === id)!, { id: randomUUID(), now })),
    });
    router.replace('/');
  }

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Pick 1–{STARTER_HABIT_LIMIT} Habits to start with</Text>
      {templatesToAdd(state.habits).map((template) => {
        const picked = picks.has(template.id);
        return (
          <Pressable
            key={template.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: picked }}
            onPress={() => toggle(template.id)}
            style={[styles.card, picked && styles.picked]}
          >
            <Text style={styles.name}>{template.name}</Text>
            <TemplateDetails template={template} stats={state.stats} />
          </Pressable>
        );
      })}
      <Button title={`Start with ${picks.size}`} disabled={picks.size === 0} onPress={start} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: 48, gap: 12 },
  title: { fontSize: 22, fontWeight: '700' },
  card: { padding: 16, gap: 4, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#f1f3f5' },
  picked: { borderColor: '#228be6', backgroundColor: '#e7f5ff' },
  name: { fontSize: 18, fontWeight: '600' },
});
