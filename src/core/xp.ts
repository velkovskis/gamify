import { applyXp } from './stats';
import type { Activity, Habit, Measure, Millis, Stat, StatShare, XpByStat } from './types';

/** Splits whole XP by percentages; leftovers go to the largest remainders so no XP is created or lost. */
export function splitXp(total: number, shares: StatShare[]): XpByStat {
  const exact = shares.map((s) => (total * s.percent) / 100);
  const xp = exact.map(Math.floor);
  let leftover = total - xp.reduce((sum, x) => sum + x, 0);
  const byRemainder = exact.map((_, i) => i).sort((a, b) => exact[b] - xp[b] - (exact[a] - xp[a]));
  for (const i of byRemainder) {
    if (leftover-- <= 0) break;
    xp[i]++;
  }
  return Object.fromEntries(shares.map((s, i) => [s.statId, xp[i]]));
}

/** Whole minutes a timer ran; partial minutes don't count. */
export function timedMinutes(startedAt: Millis, stoppedAt: Millis): number {
  return Math.floor((stoppedAt - startedAt) / 60_000);
}

/** An entered amount trimmed to at most what the timer measured: trimming can shorten a session, never lengthen it. */
export function trimmedMinutes(entered: number, startedAt: Millis, stoppedAt: Millis): number {
  return Math.min(entered, timedMinutes(startedAt, stoppedAt));
}

/** Any Activity (timer, manual, Minimum) needs an amount above 0. */
export function isLoggableAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount > 0;
}

/** Timed sessions longer than this need an "Are you sure?" before saving (catches forgotten overnight timers). */
export const LONG_SESSION_MINUTES = 180;

export function needsLongSessionConfirmation(minutes: number): boolean {
  return minutes > LONG_SESSION_MINUTES;
}

/** Flat XP for starting the timer, so starting itself pays. Tune here. */
export const TIMER_BONUS_XP = 5;

/** XP per minute of a Timed Habit and per "Done" of an Action. Not editable; tune here. */
export const XP_PER: Record<Measure, number> = { timed: 1, action: 15 };

/** XP = amount × XP_PER[measure] (+ TIMER_BONUS_XP when `timed`), split across its Stats. Throws a RangeError for an amount not above 0. */
export function activityXp(habit: Habit, amount: number, timed = false): XpByStat {
  if (!isLoggableAmount(amount)) throw new RangeError('Log an amount above 0.');
  return splitXp(Math.round(amount * XP_PER[habit.measure]) + (timed ? TIMER_BONUS_XP : 0), habit.stats);
}

/** A new Activity and the Stats its XP changed (see activityXp). */
export function logActivity(
  habit: Habit,
  stats: Stat[],
  {
    id,
    amount,
    occurredAt,
    now,
    timed = false,
  }: { id: string; amount: number; occurredAt: Millis; now: Millis; timed?: boolean },
): { activity: Activity; stats: Stat[] } {
  const xp = activityXp(habit, amount, timed);
  return {
    activity: { id, updatedAt: now, habitId: habit.id, amount, occurredAt, timed, xp },
    stats: applyXp(stats, xp, now),
  };
}

/** All the XP in a per-Stat split. */
export function totalXp(xp: XpByStat): number {
  return Object.values(xp).reduce((sum, n) => sum + n, 0);
}
