import { openLinkedGoal } from './goal';
import type { GameState, Goal, Habit, Measure, Millis, StatShare } from './types';

const isPositive = (n: number) => Number.isFinite(n) && n > 0;

/** Names compare trimmed and case-insensitively: "Read" and " read" are the same Habit. */
export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Why the Habit can't be saved, as messages for the editor; empty when it's valid. `habits` are the others it must not duplicate. */
export function validateHabit(habit: Habit, habits: Habit[]): string[] {
  const errors: string[] = [];
  if (!habit.name.trim()) errors.push('Give the Habit a name');
  else if (habits.some((h) => h.id !== habit.id && !h.archived && sameName(h.name, habit.name))) {
    errors.push(`You already have a Habit called ${habit.name.trim()}`);
  }
  if (!isPositive(habit.sessionAmount)) errors.push('Full session size must be a positive number');
  if (!(Number.isInteger(habit.weeklyTarget) && habit.weeklyTarget >= 1 && habit.weeklyTarget <= 7)) {
    errors.push('Weekly target must be a whole number from 1 to 7');
  }
  if (!habit.stats.every((s) => isPositive(s.percent))) errors.push('Each Stat percentage must be above 0');
  if (new Set(habit.stats.map((s) => s.statId)).size < habit.stats.length) errors.push('Use each Stat only once');
  const total = habit.stats.reduce((sum, s) => sum + s.percent, 0);
  if (total !== 100) errors.push(`Stat percentages must add up to 100 (now ${total})`);
  if (habit.reminderTime !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(habit.reminderTime)) {
    errors.push('Reminder time must be HH:MM, e.g. 07:30');
  }
  return errors;
}

/** The picked Stats sharing XP evenly (100, or 50/50); a leftover percent goes to the first. */
export function evenShares(statIds: string[]): StatShare[] {
  const each = Math.floor(100 / statIds.length);
  return statIds.map((statId, i) => ({ statId, percent: each + (i === 0 ? 100 - each * statIds.length : 0) }));
}

/** A Habit or standalone Goal holds at most this many Stats. */
export const MAX_STATS = 2;

/** The editor's Stat picks after tapping `statId`: off if picked, on while fewer than MAX_STATS are picked. */
export function toggleStat(statIds: string[], statId: string): string[] {
  if (statIds.includes(statId)) return statIds.filter((s) => s !== statId);
  return statIds.length < MAX_STATS ? [...statIds, statId] : statIds;
}

/** The shares for the picked Stats: an unchanged selection keeps the `stored` split (e.g. a Template's 80/20); a new one splits evenly. */
export function pickedShares(statIds: string[], stored: StatShare[] = []): StatShare[] {
  const same = statIds.length === stored.length && stored.every((s) => statIds.includes(s.statId));
  return same ? stored : evenShares(statIds);
}

/**
 * Removing (archiving) a Habit: it leaves the Habits tab and stops its Misses; its XP stays. The open Goal it fed
 * becomes standalone with the Habit's Stat shares, so the Goal's own Start works right away. Returns the changes to save.
 */
export function removeHabit(habit: Habit, goals: Goal[], now: Millis): Pick<GameState, 'habits' | 'goals'> {
  const goal = openLinkedGoal(habit.id, goals);
  return {
    habits: [{ ...habit, archived: true, updatedAt: now }],
    goals: goal ? [{ ...goal, habitId: null, stats: habit.stats, updatedAt: now }] : [],
  };
}

/** Every way a Habit can be measured. */
export const MEASURES: readonly Measure[] = ['timed', 'action'];

/** "Timed" / "Action", for screens. */
export function measureName(measure: Measure): string {
  return measure === 'timed' ? 'Timed' : 'Action';
}

/** "1 minute", "5 minutes"; an Action amount is just "done". */
export function amountLabel(measure: Measure, n: number): string {
  return measure === 'action' ? 'done' : `${n} ${n === 1 ? 'minute' : 'minutes'}`;
}

/** A Habit as stored by older versions: a unit with its own XP conversion (before Measures), and/or a Minimum. */
type OldHabit = Omit<Habit, 'measure'> & { measure?: Measure; unit?: string; xpPerUnit?: number; minimumAmount?: number };

/** Brings an older Habit record (storage load and old backups) up to date: minutes/pages → Timed, done/reps → Action; drops the removed Minimum. */
export function upgradeHabitRecord(record: OldHabit): Habit {
  const { unit, xpPerUnit: _, minimumAmount: __, ...rest } = record;
  if (unit === undefined) return rest as Habit;
  if (unit === 'minutes') return { ...rest, measure: 'timed' };
  if (unit === 'pages') return { ...rest, measure: 'timed', sessionAmount: 30 };
  return { ...rest, measure: 'action', sessionAmount: 1 };
}
