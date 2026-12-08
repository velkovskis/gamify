import { applyXp } from './stats';
import type { Activity, Habit, Millis, Stat, StatShare, XpByStat } from './types';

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

/** XP = amount × the Habit's conversion (+ TIMER_BONUS_XP when `timed`), split across its Stats. */
export function activityXp(habit: Habit, amount: number, timed = false): XpByStat {
  return splitXp(Math.round(amount * habit.xpPerUnit) + (timed ? TIMER_BONUS_XP : 0), habit.stats);
}

/** A new Activity and the Stats its XP changed. Throws a RangeError for an amount that isn't above 0. */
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
  if (!isLoggableAmount(amount)) throw new RangeError('Log an amount above 0.');
  const xp = activityXp(habit, amount, timed);
  return {
    activity: { id, updatedAt: now, habitId: habit.id, amount, occurredAt, timed, xp },
    stats: applyXp(stats, xp, now),
  };
}
