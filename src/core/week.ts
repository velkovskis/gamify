import type { Activity, Millis } from './types';

/** Local midnight of the day containing `t`. */
export function dayStart(t: Millis): Millis {
  return new Date(t).setHours(0, 0, 0, 0);
}

/** Monday 00:00 local time of the week containing `t`. */
export function weekStart(t: Millis): Millis {
  const d = new Date(dayStart(t));
  return d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
}

/** The days (local midnights, oldest first) in the week containing `weekOf` with at least one Activity of the Habit. */
export function doneDays(habitId: string, activities: Activity[], weekOf: Millis): Millis[] {
  const week = weekStart(weekOf);
  const days = new Set<Millis>();
  for (const a of activities) {
    if (a.habitId === habitId && weekStart(a.occurredAt) === week) days.add(dayStart(a.occurredAt));
  }
  return [...days].sort((a, b) => a - b);
}

/** How many days `doneDays` finds: what counts toward the Habit's Weekly target. */
export function daysDone(habitId: string, activities: Activity[], weekOf: Millis): number {
  return doneDays(habitId, activities, weekOf).length;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" of the local day containing `t`: a day's identity that survives time-zone changes. */
export function dateKey(t: Millis): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local midnight of a `dateKey` day, in the phone's current time zone. */
export function fromDateKey(key: string): Millis {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}
