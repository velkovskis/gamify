import { Alert } from 'react-native';

import { levelChanges, LONG_SESSION_MINUTES, needsLongSessionConfirmation, statName } from '../core';
import type { Saved } from '../storage/GameStore';

/**
 * The moments after a save that earned XP, in order: Level-up, then Goal complete. Plain Alerts popping over the
 * XP-earned screen, each shown after the previous one is closed so the order holds.
 */
export function celebrate({ before, after }: Saved) {
  const moments: [title: string, message: string][] = [];
  const ups = levelChanges(before, after).filter((c) => c.to > c.from);
  if (ups.length) {
    moments.push(['Level up!', ups.map((c) => `${statName(before.stats, c.statId)}: Level ${c.to}`).join('\n')]);
  }
  for (const goal of after.goals) {
    if (goal.finishedAt !== null && !before.goals.some((g) => g.id === goal.id && g.finishedAt !== null)) {
      moments.push(['Goal complete!', `${goal.name}\n+${goal.completionBonusXp} bonus XP`]);
    }
  }
  showInTurn(moments);
}

function showInTurn([first, ...rest]: [string, string][]) {
  if (first) Alert.alert(first[0], first[1], [{ text: 'OK', onPress: () => showInTurn(rest) }]);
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

/** "Remove" = archive: the Habit leaves the Habits tab and stops counting Misses; its XP stays. Runs `remove` after a confirm. */
export function confirmRemoveHabit(habitName: string, remove: () => void) {
  Alert.alert(`Remove ${habitName}?`, 'It leaves Habits and stops counting Misses. The XP it earned stays on your Stats.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: remove },
  ]);
}
