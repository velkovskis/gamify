import { reviseWeeks } from './misses';
import { applyXp, negateXp } from './stats';
import { activityXp, logActivity } from './xp';
import { dayStart } from './week';
import type { Activity, EvaluatedWeek, GameState, Habit, Millis, Stat, XpByStat } from './types';

/** How many days back an Activity can be added, edited or deleted. Older weeks stay as they were. */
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

/** What a manual change saves: the changed Stats and any evaluated week whose Misses it corrected. */
export interface Backfill {
  stats: Stat[];
  weeks: EvaluatedWeek[];
}

/** Applies an Activity change's XP (`changed` Stats), then corrects the evaluated weeks of `days` for `activities`. */
function withWeeks(state: GameState, changed: Stat[], activities: Activity[], days: Millis[], now: Millis): Backfill {
  const stats = state.stats.map((s) => changed.find((c) => c.id === s.id) ?? s);
  const revised = reviseWeeks({ ...state, stats, activities }, days, now);
  const byId = new Map([...changed, ...revised.stats].map((s) => [s.id, s]));
  return { stats: [...byId.values()], weeks: revised.weeks };
}

/** A manual Activity (not timed) dated today or up to BACKFILL_DAYS back; anything else throws a RangeError. */
export function logPastActivity(
  habit: Habit,
  state: GameState,
  args: { id: string; amount: number; occurredAt: Millis; now: Millis },
): Backfill & { activity: Activity } {
  assertInWindow(args.occurredAt, args.now);
  const { activity, stats } = logActivity(habit, state.stats, args);
  return { activity, ...withWeeks(state, stats, [...state.activities, activity], [activity.occurredAt], args.now) };
}

/**
 * Changes an Activity's amount and/or day, recomputing its XP with the Habit's current conversion
 * (a timer session keeps its start bonus). Both the old and the new day must be inside the window.
 */
export function editActivity(
  activity: Activity,
  habit: Habit,
  state: GameState,
  { amount, occurredAt, now }: { amount: number; occurredAt: Millis; now: Millis },
): Backfill & { activity: Activity } {
  assertInWindow(activity.occurredAt, now);
  assertInWindow(occurredAt, now);
  const xp = activityXp(habit, amount, activity.timed);
  const delta = negateXp(activity.xp);
  for (const [id, gained] of Object.entries(xp)) delta[id] = (delta[id] ?? 0) + gained;
  const edited = { ...activity, amount, occurredAt, xp, updatedAt: now };
  const activities = state.activities.map((a) => (a.id === activity.id ? edited : a));
  return { activity: edited, ...withWeeks(state, applyXp(state.stats, delta, now), activities, [activity.occurredAt, occurredAt], now) };
}

/** Takes back the XP an Activity earned (floored at 0). The caller removes the Activity. */
export function deleteActivity(activity: Activity, state: GameState, now: Millis): Backfill {
  assertInWindow(activity.occurredAt, now);
  const activities = state.activities.filter((a) => a.id !== activity.id);
  return withWeeks(state, applyXp(state.stats, negateXp(activity.xp), now), activities, [activity.occurredAt], now);
}
