import { applyXp } from './stats';
import { logActivity } from './xp';
import { dayStart } from './week';
import type { Activity, Habit, Millis, Stat, XpByStat } from './types';

/** How many days back an Activity can be added, edited or deleted. Older weeks stay as they were (no erasing Misses). */
export const BACKFILL_DAYS = 2;

/** Local midnights of today and the BACKFILL_DAYS before it, newest first: the days manual entry offers. */
export function backfillDays(now: Millis): Millis[] {
  return Array.from({ length: BACKFILL_DAYS + 1 }, (_, i) => {
    const d = new Date(dayStart(now));
    return d.setDate(d.getDate() - i);
  });
}

/** True when `t` falls on today or one of the BACKFILL_DAYS before it (local days). */
export function inBackfillWindow(t: Millis, now: Millis): boolean {
  return t >= backfillDays(now)[BACKFILL_DAYS] && dayStart(t) <= dayStart(now);
}

function assertInWindow(t: Millis, now: Millis): void {
  if (!inBackfillWindow(t, now)) {
    throw new RangeError(`Only Activities from today or the last ${BACKFILL_DAYS} days can be added, edited or deleted.`);
  }
}

/** A manual entry (not timed) dated today or up to BACKFILL_DAYS back; anything else throws. */
export function logPastActivity(
  habit: Habit,
  stats: Stat[],
  args: { id: string; amount: number; occurredAt: Millis; now: Millis },
): { activity: Activity; stats: Stat[] } {
  assertInWindow(args.occurredAt, args.now);
  return logActivity(habit, stats, args);
}

/**
 * Changes an Activity's amount and/or day, recomputing its XP with the Habit's current conversion
 * (a timer session keeps its start bonus). Both the old and the new day must be inside the window.
 * Returns the updated Activity and the Stats changed by the XP difference.
 */
export function editActivity(
  activity: Activity,
  habit: Habit,
  stats: Stat[],
  { amount, occurredAt, now }: { amount: number; occurredAt: Millis; now: Millis },
): { activity: Activity; stats: Stat[] } {
  assertInWindow(activity.occurredAt, now);
  assertInWindow(occurredAt, now);
  const { xp } = logActivity(habit, [], { id: activity.id, amount, occurredAt, now, timed: activity.timed }).activity;
  const delta: XpByStat = Object.fromEntries(Object.entries(activity.xp).map(([id, old]) => [id, -old]));
  for (const [id, gained] of Object.entries(xp)) delta[id] = (delta[id] ?? 0) + gained;
  return { activity: { ...activity, amount, occurredAt, xp, updatedAt: now }, stats: applyXp(stats, delta, now) };
}

/** Takes back the XP an Activity earned (floored at 0). Returns the changed Stats; the caller removes the Activity. */
export function deleteActivity(activity: Activity, stats: Stat[], now: Millis): Stat[] {
  assertInWindow(activity.occurredAt, now);
  return applyXp(stats, Object.fromEntries(Object.entries(activity.xp).map(([id, xp]) => [id, -xp])), now);
}
