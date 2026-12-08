import { levelChanges } from './levels';
import { applyXp } from './stats';
import type { EvaluatedWeek, GameState, HabitWeek, Millis, Stat, XpByStat } from './types';
import { dateKey, daysDone, weekStart } from './week';
import { splitXp } from './xp';

function nextWeek(week: Millis): Millis {
  const d = new Date(week);
  return d.setDate(d.getDate() + 7);
}

/**
 * Evaluates every completed week not yet in `state.weeks`, oldest first, from the first Habit's creation week.
 * Misses = Weekly target − days done; the first is forgiven, each other costs ⅓ of a full session's XP split by
 * the Habit's Stat shares. Returns the new week records and the changed Stats; saving both makes a rerun a no-op.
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
    const charge: XpByStat = {};
    for (const h of state.habits) {
      if (h.archived || h.createdAt >= end) continue;
      const done = daysDone(h.id, state.activities, week);
      const misses = h.createdAt < week ? Math.max(0, h.weeklyTarget - done) : 0;
      const forgiven = Math.min(1, misses);
      const charged = misses - forgiven;
      const xpLost = charged ? splitXp(Math.round((charged * h.sessionAmount * h.xpPerUnit) / 3), h.stats) : {};
      for (const [statId, xp] of Object.entries(xpLost)) charge[statId] = (charge[statId] ?? 0) - xp;
      habits.push({ habitId: h.id, weeklyTarget: h.weeklyTarget, daysDone: done, misses, forgiven, charged, xpLost });
    }

    const before = new Map(stats.map((s) => [s.id, s.xp]));
    const hit = applyXp(stats, charge, now).filter((s) => s.xp < before.get(s.id)!);
    weeks.push({
      id: newId(),
      updatedAt: now,
      week: dateKey(week),
      habits,
      xpLost: Object.fromEntries(hit.map((s) => [s.id, before.get(s.id)! - s.xp])),
      levelChanges: levelChanges(stats, hit),
    });
    stats = stats.map((s) => hit.find((c) => c.id === s.id) ?? s);
    for (const s of hit) changed.set(s.id, s);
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
