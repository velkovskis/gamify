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

/** Days in the week containing `weekOf` with at least one Activity of the Habit: what counts toward its Weekly target. */
export function daysDone(habitId: string, activities: Activity[], weekOf: Millis): number {
  const week = weekStart(weekOf);
  const days = new Set<Millis>();
  for (const a of activities) {
    if (a.habitId === habitId && weekStart(a.occurredAt) === week) days.add(dayStart(a.occurredAt));
  }
  return days.size;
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

/** Settings text for when the data was last exported, counted in local days. */
export function lastExportLabel(lastExportAt: Millis | null, now: Millis): string {
  if (lastExportAt === null) return 'Never exported';
  const days = Math.round((dayStart(now) - dayStart(lastExportAt)) / 86_400_000);
  return days <= 0 ? 'Last export: today' : `Last export: ${days} day${days === 1 ? '' : 's'} ago`;
}
