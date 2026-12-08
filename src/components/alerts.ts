import { Alert } from 'react-native';

import { goalStatus, levelChanges, LONG_SESSION_MINUTES, needsLongSessionConfirmation, statName } from '../core';
import type { Saved } from '../storage/GameStore';

/** One Alert after another, each opening when the previous one is closed, so the order holds. */
function showInOrder([first, ...rest]: [title: string, message: string][]) {
  if (first) Alert.alert(first[0], first[1], [{ text: 'OK', onPress: () => showInOrder(rest) }]);
}

/** The moments right after a save, in order: Level-up, Goal complete, then Reward unlocked. Plain Alerts, popping over the XP-earned screen. */
export function celebrate({ before, after, unlocked }: Saved) {
  const moments: [string, string][] = [];
  const ups = levelChanges(before, after).filter((c) => c.to > c.from);
  if (ups.length) moments.push(['Level up!', ups.map((c) => `${statName(before.stats, c.statId)}: Level ${c.to}`).join('\n')]);
  for (const goal of after.goals) {
    if (goalStatus(goal) === 'finished' && !before.goals.some((g) => g.id === goal.id && goalStatus(g) === 'finished')) {
      moments.push(['Goal complete!', `${goal.name}\n+${goal.completionBonusXp} bonus XP`]);
    }
  }
  if (unlocked.length) moments.push(['Reward unlocked!', unlocked.map((r) => r.name).join('\n')]);
  showInOrder(moments);
}

/** Done on an Unlocked Reward: "Took your reward?", then `take` marks it Taken (final). */
export function confirmTakeReward(rewardName: string, take: () => void) {
  Alert.alert('Took your reward?', `${rewardName} moves to Taken. This can't be undone.`, [
    { text: 'Not yet', style: 'cancel' },
    { text: 'Yes', onPress: take },
  ]);
}

/** Deleting a Reward (in any state) is permanent, so it asks first. */
export function confirmDeleteReward(rewardName: string, remove: () => void) {
  Alert.alert(`Delete ${rewardName}?`, 'The Reward is gone for good.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: remove },
  ]);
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
  const message = 'It leaves Habits and stops counting Misses. The XP it earned stays on your Stats. A Goal it feeds stays open on its own.';
  Alert.alert(`Remove ${habitName}?`, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: remove },
  ]);
}

/** Removing a Goal: it disappears from the Goals tab; the XP it already gave stays. Runs `remove` after a confirm. */
export function confirmRemoveGoal(goalName: string, remove: () => void) {
  Alert.alert(`Remove ${goalName}?`, 'It leaves Goals for good. The XP it already gave stays.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: remove },
  ]);
}
