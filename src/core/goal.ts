import type { Activity, GameState, Goal, Habit, Millis } from './types';
import { dateKey, dayStart, fromDateKey } from './week';
import { ACTION_GOAL_COMPLETION_BONUS_XP, TIMED_GOAL_COMPLETION_BONUS, XP_PER } from './xp';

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
    const others = { habits: game.habits, goals: game.goals.filter((g) => g.id !== goal.id) };
    if (goal.measure === 'action') errors.push("An Action Goal can't link to a Habit");
    else if (!linkableHabits(others).some((h) => h.id === goal.habitId)) {
      errors.push('Pick a Timed Habit that feeds no other open Goal');
    }
  }
  const { deadline } = goal;
  if (deadline !== null && !(/^\d{4}-\d{2}-\d{2}$/.test(deadline) && dateKey(fromDateKey(deadline)) === deadline)) {
    errors.push('Deadline must be a date like 2027-03-01');
  }
  return errors;
}

/** The open (not finished, not removed) Goal the Habit feeds, or null. A Habit feeds at most one. */
export function openLinkedGoal(habitId: string, goals: Goal[]): Goal | null {
  return goals.find((g) => g.habitId === habitId && g.finishedAt === null && !g.removed) ?? null;
}

/** The Habits a Timed Goal can link to: active Timed Habits that feed no open Goal. */
export function linkableHabits({ habits, goals }: Pick<GameState, 'habits' | 'goals'>): Habit[] {
  return habits.filter((h) => !h.archived && h.measure === 'timed' && !openLinkedGoal(h.id, goals));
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
