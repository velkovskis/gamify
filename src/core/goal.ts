import { pickedShares } from './habit';
import type { Activity, GameState, Goal, Habit, Millis, StatShare } from './types';
import { dateKey, dayStart, fromDateKey } from './week';
import { ACTION_GOAL_COMPLETION_BONUS_XP, TIMED_GOAL_COMPLETION_BONUS, XP_PER } from './xp';

/** Open: on the Goals tab, taking Activities. Finished: target reached, final. Removed: gone from the Goals tab. */
export type GoalStatus = 'open' | 'finished' | 'removed';

export function goalStatus(goal: Goal): GoalStatus {
  return goal.removed ? 'removed' : goal.finishedAt !== null ? 'finished' : 'open';
}

/** Tells a Goal from a Habit where either can be logged. */
export function isGoal(owner: Habit | Goal): owner is Goal {
  return 'targetMinutes' in owner;
}

/** Whether the Goal takes Activities of its own (its timer or Done): open and standalone. A linked Goal is logged through its Habit. */
export function logsOnItsOwn(goal: Goal): boolean {
  return goalStatus(goal) === 'open' && goal.habitId === null;
}

/** Why the Goal can't be saved, as messages for the editor; empty when it's valid. `game` is the saved state, for the link rules and edits. */
export function validateGoal(goal: Goal, game: Pick<GameState, 'habits' | 'goals'>): string[] {
  const stored = game.goals.find((g) => g.id === goal.id);
  // Its bonus is earned exactly once, and its progress always means the same thing.
  if (stored && stored.finishedAt !== null) return ["A finished Goal can't be edited"];
  if (stored && stored.measure !== goal.measure) return ["The Measure can't be changed"];
  const errors: string[] = [];
  if (!goal.name.trim()) errors.push('Give the Goal a name');
  const target = goal.targetMinutes ?? NaN;
  if (goal.measure === 'timed' && !(Number.isFinite(target) && target > 0)) {
    errors.push('Target must be a positive number of hours');
  }
  if (goal.habitId === null && (goal.stats.length < 1 || goal.stats.length > 2)) errors.push('Pick 1 or 2 Stats');
  if (goal.habitId !== null) {
    if (goal.measure === 'action') errors.push("An Action Goal can't link to a Habit");
    else if (goal.stats.length) errors.push('A linked Goal earns Stat XP through its Habit, not Stats of its own');
    // A finished or removed Goal keeps its link as it was: the Habit may since be removed or feed a newer Goal.
    else if (goalStatus(goal) === 'open' && !linkableHabits(game, goal).some((h) => h.id === goal.habitId)) {
      errors.push('Pick a Timed Habit that feeds no other open Goal');
    }
  }
  const { deadline } = goal;
  if (deadline !== null && !(/^\d{4}-\d{2}-\d{2}$/.test(deadline) && dateKey(fromDateKey(deadline)) === deadline)) {
    errors.push('Deadline must be a date like 2027-03-01');
  }
  return errors;
}

/** The open Goal the Habit feeds, or null. A Habit feeds at most one. */
export function openLinkedGoal(habitId: string, goals: Goal[]): Goal | null {
  return goals.find((g) => g.habitId === habitId && goalStatus(g) === 'open') ?? null;
}

/**
 * The Habits a Goal can link to: active Timed Habits that feed no other open Goal; none for an Action Goal (only Timed
 * Goals link). The `goal`'s own Habit stays offered, so it can be kept or switched.
 */
export function linkableHabits(
  { habits, goals }: Pick<GameState, 'habits' | 'goals'>,
  goal: Pick<Goal, 'measure'> & { id?: string } = { measure: 'timed' },
): Habit[] {
  if (goal.measure === 'action') return [];
  const others = goals.filter((g) => g.id !== goal.id);
  return habits.filter((h) => !h.archived && h.measure === 'timed' && !openLinkedGoal(h.id, others));
}

/** A Goal's Stat shares from the editor's picks (see pickedShares); none while linked, as its Stat XP goes through the Habit. */
export function goalShares(habitId: string | null, statIds: string[], stored?: StatShare[]): StatShare[] {
  return habitId === null ? pickedShares(statIds, stored) : [];
}

/** Minutes as hours for screens, to one decimal: 90 → "1.5". */
export function hours(minutes: number): string {
  return String(Math.round(minutes / 6) / 10);
}

/** Typed hours as whole minutes: "1.5" → 90. Empty or not a number is NaN, so validateGoal refuses it rather than reading 0. */
export function minutesFromHours(typed: string): number {
  return typed.trim() ? Math.round(Number(typed) * 60) : NaN;
}

/** What the Goal has done: minutes (Timed) or Dones (Action) of the Activities carrying it. */
export function goalProgress(goal: Goal, activities: Activity[]): number {
  return activities.reduce((sum, a) => (a.goalId === goal.id ? sum + a.amount : sum), 0);
}

/** The one-time bonus for finishing: a share of the target's XP (Timed), or a flat bonus (Action). */
export function completionBonusXp(goal: Goal): number {
  return goal.measure === 'action'
    ? ACTION_GOAL_COMPLETION_BONUS_XP
    : Math.round(goal.targetMinutes! * XP_PER.timed * TIMED_GOAL_COMPLETION_BONUS);
}

/** The open Goal finished with its completion bonus once `activities` reach its target (an Action Goal: once done); else null. */
export function finishIfReached(goal: Goal, activities: Activity[], now: Millis): Goal | null {
  if (goal.finishedAt !== null) return null;
  const progress = goalProgress(goal, activities);
  const reached = goal.measure === 'action' ? progress > 0 : progress >= goal.targetMinutes!;
  return reached ? { ...goal, finishedAt: now, completionBonusXp: completionBonusXp(goal), updatedAt: now } : null;
}

/** Goals tab text for a deadline ("YYYY-MM-DD"), counted in local days. Past it, a Goal is overdue but stays open. */
export function deadlineLabel(deadline: string, now: Millis): string {
  const days = Math.round((fromDateKey(deadline) - dayStart(now)) / 86_400_000);
  if (days < 0) return 'Overdue';
  if (days === 0) return 'Due today';
  return `${days} day${days === 1 ? '' : 's'} left`;
}
