import type { Habit, Measure, StatShare } from './types';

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

/** The picked Stats sharing XP evenly (100, or 50/50); a leftover percent goes to the first. */
export function evenShares(statIds: string[]): StatShare[] {
  const each = Math.floor(100 / statIds.length);
  return statIds.map((statId, i) => ({ statId, percent: each + (i === 0 ? 100 - each * statIds.length : 0) }));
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

/** A Habit as stored before Measures replaced units (minutes/pages/reps/done, each with its own XP conversion). */
type UnitHabit = Omit<Habit, 'measure'> & { unit: string; xpPerUnit: number };

/** Converts a pre-Measure Habit (storage migration v4 and old backups): minutes/pages → Timed, done/reps → Action. Others pass through. */
export function upgradeHabitRecord(record: Habit | UnitHabit): Habit {
  if (!('unit' in record)) return record;
  const { unit, xpPerUnit: _, ...rest } = record;
  if (unit === 'minutes') return { ...rest, measure: 'timed' };
  if (unit === 'pages') return { ...rest, measure: 'timed', minimumAmount: 5, sessionAmount: 30 };
  return { ...rest, measure: 'action', minimumAmount: 1, sessionAmount: 1 };
}
