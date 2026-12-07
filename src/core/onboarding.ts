import type { Habit } from './types';

/** Onboarding lets the user pick this many Templates; adding Habits beyond it shows a soft warning. */
export const STARTER_HABIT_LIMIT = 3;

/** First launch: no Habit was ever created. Archived Habits count, so onboarding never returns. */
export function needsOnboarding(habits: Habit[]): boolean {
  return habits.length === 0;
}

/** True when the Habit about to be added would exceed the starter limit of active Habits (warn, don't block). */
export function warnsOnNewHabit(habits: Habit[]): boolean {
  return habits.filter((h) => !h.archived).length >= STARTER_HABIT_LIMIT;
}
