import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';

import { logActivity, type Goal, type Habit } from '../core';
import { useGame } from '../storage/GameStore';
import { useTimer } from '../storage/timer';
import { celebrate, confirmLongActivity } from './alerts';

/**
 * Logging for a Habit or a standalone Goal: the "Are you sure?" for long timer sessions, the save, then the XP-earned
 * screen and the moments. `startedAt` is set for timer sessions (start-timer bonus); saving one clears the timer.
 */
export function useLogActivity(): (owner: Habit | Goal, amount: number, startedAt?: number) => void {
  const { save } = useGame();
  const [, setTimer] = useTimer();

  async function log(owner: Habit | Goal, amount: number, startedAt?: number) {
    const id = randomUUID();
    const saved = await save((s) => {
      const now = Date.now();
      // The latest Goal, so a Goal finished by an earlier save refuses this one instead of finishing twice.
      const current = 'targetMinutes' in owner ? s.goals.find((g) => g.id === owner.id)! : owner;
      const { activity, stats, finishedGoal } = logActivity(current, s, {
        id,
        amount,
        occurredAt: startedAt ?? now,
        now,
        timed: startedAt !== undefined,
      });
      return { activities: [activity], stats, goals: finishedGoal ? [finishedGoal] : [] };
    });
    if (startedAt !== undefined) setTimer(null);
    router.push({ pathname: '/xp-earned', params: { activityId: id } });
    celebrate(saved);
  }

  return (owner, amount, startedAt) => {
    const go = () => log(owner, amount, startedAt);
    if (startedAt !== undefined) confirmLongActivity(amount, go);
    else go();
  };
}
