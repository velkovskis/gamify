import { finishIfReached, openLinkedGoal } from './goal';
import type { XpSources } from './levels';
import { applyXp } from './stats';
import type { Activity, Goal, Habit, Millis, Stat } from './types';
import { activityXp, GOAL_ACTIVITY_BONUS, totalXp } from './xp';

/** What logging an Activity changed. */
export interface Logged {
  activity: Activity;
  /** Only the Stats its XP changed. */
  stats: Stat[];
  /** Bonus XP toward the overall Level for moving a Goal (also on the Activity); 0 without a Goal. */
  goalBonusXp: number;
  /** The Goal this Activity finished, with its completion bonus set; null when no Goal finished. */
  finishedGoal: Goal | null;
}

/**
 * Logs an Activity for a Habit or a standalone Goal, earning Stat XP through its Stats (see activityXp).
 * A Habit's Activity also carries the Habit's open linked Goal, if any (so only Activities after the link count).
 * An Activity toward a Goal adds the Goal bonus and finishes the Goal when it reaches its target.
 * Throws a RangeError for an amount not above 0, and an Error for a finished or removed Goal, or a linked Goal logged directly.
 */
export function logActivity(
  owner: Habit | Goal,
  game: XpSources,
  {
    id,
    amount,
    occurredAt,
    now,
    timed = false,
  }: { id: string; amount: number; occurredAt: Millis; now: Millis; timed?: boolean },
): Logged {
  const goal = 'targetMinutes' in owner ? owner : openLinkedGoal(owner.id, game.goals);
  if (goal?.removed) throw new Error('This Goal was removed');
  if (goal && goal.finishedAt !== null) throw new Error('This Goal is finished');
  if (goal === owner && goal.habitId !== null) throw new Error('Log this Goal through its Habit');
  const xp = activityXp(owner, amount, timed);
  const goalBonusXp = goal ? Math.round(totalXp(xp) * GOAL_ACTIVITY_BONUS) : 0;
  const activity: Activity = {
    id,
    updatedAt: now,
    habitId: goal === owner ? null : owner.id,
    goalId: goal?.id ?? null,
    amount,
    occurredAt,
    timed,
    xp,
    goalBonusXp,
  };
  return {
    activity,
    stats: applyXp(game.stats, xp, now),
    goalBonusXp,
    finishedGoal: goal && finishIfReached(goal, [...game.activities, activity], now),
  };
}
