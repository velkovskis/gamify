import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { Stamp } from '../components/Stamps';
import { TemplateDetails } from '../components/TemplateDetails';
import { habitInk, themed, type, useColors } from '../components/theme';
import { habitFromTemplate, STARTER_HABIT_LIMIT, templatesToAdd, TEMPLATES } from '../core';
import { useGame } from '../storage/GameStore';

/** First launch: pick 1–3 Templates; each picked one becomes a Habit. Picking one stamps its slot. */
export default function OnboardingScreen() {
  const c = useColors();
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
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
    <Screen
      contentContainerStyle={{ paddingTop: 24 + top }}
      footer={<Button title={`Start with ${picks.size}`} disabled={picks.size === 0} onPress={start} />}
    >
      <Text style={styles.title} accessibilityRole="header">
        Pick 1–{STARTER_HABIT_LIMIT} Habits to start with
      </Text>
      {templatesToAdd(state.habits).map((template) => {
        // The stamp carries the pick's number, so it reads as a stamp and counts toward the limit.
        const order = [...picks].indexOf(template.id) + 1;
        const picked = order > 0;
        return (
          <Pressable
            key={template.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: picked }}
            onPress={() => toggle(template.id)}
            android_ripple={{ color: c.ripple }}
            style={[styles.card, picked && styles.picked]}
          >
            <View style={styles.text}>
              <Text style={styles.name}>{template.name}</Text>
              <TemplateDetails template={template} stats={state.stats} />
            </View>
            <Stamp kind={picked ? 'done' : 'open'} size={40} ink={habitInk(c, template.stats)} label={picked ? String(order) : undefined} />
          </Pressable>
        );
      })}
    </Screen>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    title: { ...type.headline, marginBottom: 4, color: c.onSurface },
    // The border is always there, so picking a card doesn't shift it.
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 16,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: c.surface,
      backgroundColor: c.surface,
      overflow: 'hidden',
    },
    picked: { borderColor: c.primary, backgroundColor: c.primaryContainer },
    text: { flex: 1, gap: 4 },
    name: { ...type.title, color: c.onSurface },
  }),
);
