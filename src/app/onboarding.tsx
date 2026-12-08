import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { Button, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../components/Screen';
import { TemplateDetails } from '../components/TemplateDetails';
import { habitFromTemplate, STARTER_HABIT_LIMIT, TEMPLATES, type Unit } from '../core';
import { useGame } from '../storage/GameStore';

/** First launch: pick 1–3 Templates; each picked one becomes a Habit. */
export default function OnboardingScreen() {
  const { state, save } = useGame();
  // Picked Template id -> chosen unit.
  const [picks, setPicks] = useState<Map<string, Unit>>(new Map());

  function toggle(id: string, unit: Unit) {
    const next = new Map(picks);
    if (next.get(id) === unit) next.delete(id);
    else if (next.has(id) || next.size < STARTER_HABIT_LIMIT) next.set(id, unit);
    setPicks(next);
  }

  async function start() {
    const now = Date.now();
    await save({
      habits: [...picks].map(([id, unit]) =>
        habitFromTemplate(TEMPLATES.find((t) => t.id === id)!, { id: randomUUID(), now, unit }),
      ),
    });
    router.replace('/');
  }

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Pick 1–{STARTER_HABIT_LIMIT} Habits to start with</Text>
      {TEMPLATES.map((template) =>
        [template, ...(template.alternatives ?? [])].map((measure) => {
          const picked = picks.get(template.id) === measure.unit;
          return (
            <Pressable
              key={`${template.id}-${measure.unit}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: picked }}
              onPress={() => toggle(template.id, measure.unit)}
              style={[styles.card, picked && styles.picked]}
            >
              <Text style={styles.name}>
                {template.name}
                {template.alternatives ? ` (${measure.unit})` : ''}
              </Text>
              <TemplateDetails measure={measure} shares={template.stats} stats={state.stats} />
            </Pressable>
          );
        }),
      )}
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
