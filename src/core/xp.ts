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

/** XP = amount × the Habit's conversion, split across its Stats. Returns the new Activity and the changed Stats. */
export function logActivity(
  habit: Habit,
  stats: Stat[],
  { id, amount, occurredAt, now }: { id: string; amount: number; occurredAt: Millis; now: Millis },
): { activity: Activity; stats: Stat[] } {
  const xp = splitXp(Math.round(amount * habit.xpPerUnit), habit.stats);
  return {
    activity: { id, updatedAt: now, habitId: habit.id, amount, occurredAt, xp },
    stats: applyXp(stats, xp, now),
  };
}
