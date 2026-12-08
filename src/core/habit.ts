import type { Habit, Unit } from './types';

const isPositive = (n: number) => Number.isFinite(n) && n > 0;

/** Why the Habit can't be saved, as messages for the editor; empty when it's valid. */
export function validateHabit(habit: Habit): string[] {
  const errors: string[] = [];
  if (!habit.name.trim()) errors.push('Give the Habit a name');
  if (!isPositive(habit.xpPerUnit)) errors.push('XP conversion must be a positive number');
  if (!isPositive(habit.sessionAmount)) errors.push('Full session size must be a positive number');
  if (!isPositive(habit.minimumAmount)) errors.push('Minimum must be a positive number');
  else if (habit.minimumAmount > habit.sessionAmount) errors.push('Minimum cannot be bigger than the full session');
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

const SINGULAR: Record<Unit, string> = { minutes: 'minute', pages: 'page', reps: 'rep', done: 'done' };

/** Every way a Habit can be measured. */
export const UNITS = Object.keys(SINGULAR) as Unit[];

/** "minute" for 1, "minutes" otherwise. */
export function unitName(unit: Unit, n: number): string {
  return n === 1 ? SINGULAR[unit] : unit;
}

/** "1 page", "5 minutes"; a "done" amount is just "done". */
export function amountLabel(unit: Unit, n: number): string {
  return unit === 'done' ? 'done' : `${n} ${unitName(unit, n)}`;
}
