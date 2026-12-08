import { Alert } from 'react-native';

import { levelChanges, LONG_SESSION_MINUTES, needsLongSessionConfirmation, statName } from '../core';
import type { Saved } from '../storage/GameStore';

/** The Level-up moment: call right after a save that earned XP. A plain Alert, popping over the XP-earned screen. */
export function celebrateLevelUps({ before, changes }: Saved) {
  const ups = levelChanges(before.stats, changes.stats ?? []).filter((c) => c.to > c.from);
  if (!ups.length) return;
  Alert.alert('Level up!', ups.map((c) => `${statName(before.stats, c.statId)}: Level ${c.to}`).join('\n'));
}

/** Runs `save` for a minutes amount, after an "Are you sure?" when it's long enough to be a forgotten timer. */
export function confirmLongActivity(minutes: number, save: () => void) {
  if (!needsLongSessionConfirmation(minutes)) return save();
  const hours = LONG_SESSION_MINUTES / 60;
  Alert.alert('Are you sure?', `Save ${minutes} minutes? That's over ${hours} hours.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Save', onPress: save },
  ]);
}

/** Onboarding's soft starter limit: the Habit is still created, this only nudges. */
export function warnFewerHabits(habitName: string) {
  Alert.alert(`${habitName} added`, 'Starting with fewer Habits makes them stick.');
}
