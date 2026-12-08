import { levelChanges } from './levels';
import { applyXp, negateXp } from './stats';
import type { Activity, EvaluatedWeek, GameState, Habit, HabitWeek, Millis, Stat, XpByStat } from './types';
import { dateKey, daysDone, fromDateKey, weekStart } from './week';
import { splitXp, XP_PER } from './xp';

/** Stat XP as it was at `t`: today's Stats minus what Activities from `t` on earned (Miss charges after `t` aren't applied yet). */
function statsAt(stats: Stat[], activities: Activity[], t: Millis): Stat[] {
  const later: XpByStat = {};
  for (const a of activities) {
    if (a.occurredAt < t) continue;
    for (const [id, xp] of Object.entries(a.xp)) later[id] = (later[id] ?? 0) + xp;
  }
  return stats.map((s) => ({ ...s, xp: Math.max(0, s.xp - (later[s.id] ?? 0)) }));
}

function nextWeek(week: Millis): Millis {
  const d = new Date(week);
  return d.setDate(d.getDate() + 7);
}

/**
 * One Habit's week: Misses = Weekly target − days done (none in its creation week, `exempt`); the first is forgiven,
 * each other costs ⅓ of a full session's XP split by the Habit's Stat shares.
 */
function habitWeek(habit: Habit, weeklyTarget: number, days: number, exempt: boolean): HabitWeek {
  const misses = exempt ? 0 : Math.max(0, weeklyTarget - days);
  const forgiven = Math.min(1, misses);
  const charged = misses - forgiven;
  const xpLost = charged ? splitXp(Math.round((charged * habit.sessionAmount * XP_PER[habit.measure]) / 3), habit.stats) : {};
  return { habitId: habit.id, weeklyTarget, daysDone: days, misses, forgiven, charged, xpLost };
}

/**
 * Evaluates every completed week not yet in `state.weeks`, oldest first, from the first Habit's creation week.
 * Returns the new week records and the changed Stats; saving both makes a rerun a no-op.
 */
export function evaluateWeeks(
  state: GameState,
  { now, newId }: { now: Millis; newId: () => string },
): { weeks: EvaluatedWeek[]; stats: Stat[] } {
  const evaluated = new Set(state.weeks.map((w) => w.week));
  const weeks: EvaluatedWeek[] = [];
  const changed = new Map<string, Stat>();
  let stats = state.stats;
  if (!state.habits.length) return { weeks, stats: [] };

  const thisWeek = weekStart(now);
  for (let week = weekStart(Math.min(...state.habits.map((h) => h.createdAt))); week < thisWeek; week = nextWeek(week)) {
    if (evaluated.has(dateKey(week))) continue;
    const end = nextWeek(week);
    const habits: HabitWeek[] = [];
    const toLose: XpByStat = {};
    for (const h of state.habits) {
      if (h.archived || h.createdAt >= end) continue;
      const result = habitWeek(h, h.weeklyTarget, daysDone(h.id, state.activities, week), h.createdAt >= week);
      for (const [statId, xp] of Object.entries(result.xpLost)) toLose[statId] = (toLose[statId] ?? 0) + xp;
      habits.push(result);
    }

    const before = new Map(stats.map((s) => [s.id, s.xp]));
    const lost = applyXp(stats, negateXp(toLose), now).filter((s) => s.xp < before.get(s.id)!);
    const after = stats.map((s) => lost.find((c) => c.id === s.id) ?? s);
    weeks.push({
      id: newId(),
      updatedAt: now,
      week: dateKey(week),
      habits,
      xpLost: Object.fromEntries(lost.map((s) => [s.id, before.get(s.id)! - s.xp])),
      // Monday 00:00 vs Sunday 24:00 after the charge: Levels gained from the week's Activities and lost to Misses.
      levelChanges: levelChanges(statsAt(stats, state.activities, week), statsAt(after, state.activities, end)),
    });
    stats = after;
    for (const s of lost) changed.set(s.id, s);
  }
  return { weeks, stats: [...changed.values()] };
}

/**
 * After an Activity was added, edited or deleted (`state` already holds the result), re-counts the evaluated weeks
 * containing `days` and charges or refunds the difference in charged Misses, so each week stays evaluated once but
 * matches its Activities. A refund gives back at most what the week really took. The week's Level changes stay as
 * first shown.
 */
export function reviseWeeks(state: GameState, days: Millis[], now: Millis): { weeks: EvaluatedWeek[]; stats: Stat[] } {
  const keys = new Set(days.map((t) => dateKey(weekStart(t))));
  const weeks: EvaluatedWeek[] = [];
  const changed = new Map<string, Stat>();
  let stats = state.stats;
  for (const w of state.weeks) {
    if (!keys.has(w.week)) continue;
    const start = fromDateKey(w.week);
    const refund: XpByStat = {};
    const habits = w.habits.map((old) => {
      const habit = state.habits.find((h) => h.id === old.habitId);
      if (!habit) return old;
      const next = habitWeek(habit, old.weeklyTarget, daysDone(habit.id, state.activities, start), habit.createdAt >= start);
      // Same charge: keep what was charged even if the Habit's conversion changed since.
      if (next.charged === old.charged) return { ...next, xpLost: old.xpLost };
      for (const [id, xp] of Object.entries(old.xpLost)) refund[id] = (refund[id] ?? 0) + xp;
      for (const [id, xp] of Object.entries(next.xpLost)) refund[id] = (refund[id] ?? 0) - xp;
      return next;
    });
    if (habits.every((h, i) => h.daysDone === w.habits[i].daysDone)) continue;

    const xpLost = { ...w.xpLost };
    for (const [id, amount] of Object.entries(refund)) {
      const stat = stats.find((s) => s.id === id);
      if (!amount || !stat) continue;
      const xp = Math.max(0, stat.xp + (amount > 0 ? Math.min(amount, xpLost[id] ?? 0) : amount));
      xpLost[id] = (xpLost[id] ?? 0) - (xp - stat.xp);
      if (!xpLost[id]) delete xpLost[id];
      if (xp === stat.xp) continue;
      const updated = { ...stat, xp, updatedAt: now };
      stats = stats.map((s) => (s.id === id ? updated : s));
      changed.set(id, updated);
    }
    weeks.push({ ...w, habits, xpLost, updatedAt: now });
  }
  return { weeks, stats: [...changed.values()] };
}

/** Weeks the Monday summary hasn't shown yet, oldest first. */
export function unseenWeeks(weeks: EvaluatedWeek[]): EvaluatedWeek[] {
  return weeks.filter((w) => !w.seenAt).sort((a, b) => a.week.localeCompare(b.week));
}

/** Marks weeks as shown in the Monday summary; save the result so they don't show again. */
export function markSeen(weeks: EvaluatedWeek[], now: Millis): EvaluatedWeek[] {
  return weeks.map((w) => ({ ...w, seenAt: now, updatedAt: now }));
}

/** Week records saved before weeks were keyed by local date carried `weekStart` (epoch ms); converts them in the current zone. */
export function upgradeWeekRecord(record: EvaluatedWeek | (Omit<EvaluatedWeek, 'week'> & { weekStart: Millis })): EvaluatedWeek {
  if (!('weekStart' in record)) return record;
  const { weekStart: start, ...rest } = record;
  return { ...rest, week: dateKey(start) };
}
