import { upgradeActivityRecord } from './activity';
import { validateGoal } from './goal';
import { MEASURES, upgradeHabitRecord, validateHabit } from './habit';
import { upgradeWeekRecord } from './misses';
import { validateReward } from './rewards';
import type { Activity, EvaluatedWeek, GameState, Goal, Habit, Millis, Reward, Stat, StatShare } from './types';
import { isLoggableAmount } from './xp';

/** Backup file format version. Bump it when a stored record changes shape in a way old Imports can't read. */
export const BACKUP_VERSION = 2;

// A Record so TypeScript forces every new GameState key (= table) into the backup.
const KINDS: Record<keyof GameState, true> = {
  stats: true,
  habits: true,
  activities: true,
  weeks: true,
  goals: true,
  rewards: true,
};

export type ImportResult = { ok: true; state: GameState } | { ok: false; error: string };

/** The whole GameState as one versioned JSON document. `app` comes first so a cut-off file is still recognisable. */
export function exportBackup(state: GameState, { now }: { now: Millis }): string {
  return JSON.stringify({ app: 'gamify', version: BACKUP_VERSION, exportedAt: now, data: state });
}

const NOT_BACKUP = 'This file is not a gamify backup.';
const DAMAGED = 'This backup is damaged or incomplete.';

/** Parses and checks a backup: the full state, or an error and nothing else. */
export function importBackup(text: string): ImportResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: /^\s*\{\s*"app"\s*:\s*"gamify"/.test(text) ? DAMAGED : NOT_BACKUP };
  }
  if (!isObject(file) || file.app !== 'gamify') return { ok: false, error: NOT_BACKUP };
  if (typeof file.version === 'number' && file.version > BACKUP_VERSION) {
    return { ok: false, error: 'This backup was made by a newer version of gamify. Update the app, then import it.' };
  }
  if ((file.version !== 1 && file.version !== BACKUP_VERSION) || !isObject(file.data)) return { ok: false, error: DAMAGED };

  const v1 = file.version === 1;
  // Version 1 backups predate Goals and Rewards.
  const data = v1 ? { ...file.data, goals: [], rewards: [] } : file.data;
  const tables = Object.keys(KINDS) as (keyof GameState)[];
  if (!tables.every((kind) => Array.isArray(data[kind]) && (data[kind] as unknown[]).every(isEntity))) {
    return { ok: false, error: DAMAGED };
  }
  // Backups from before Measures carry `unit`; convert them like storage migration v4 does.
  const habits = (data.habits as Parameters<typeof upgradeHabitRecord>[0][]).map(upgradeHabitRecord);
  // Backups from before weeks were keyed by local date carry `weekStart`; convert them like the storage migration does.
  const weeks = (data.weeks as Record<string, unknown>[]).map((w) =>
    typeof w.weekStart === 'number' && !('week' in w) ? upgradeWeekRecord(w as never) : w,
  );
  // Version 1 Activities have no Goal; convert them like storage migration v5 does.
  const activities = v1 ? (data.activities as Activity[]).map(upgradeActivityRecord) : data.activities;
  const state = { ...data, habits, weeks, activities } as unknown as GameState;
  const statIds = new Set(state.stats.map((s) => s.id));
  const habitsById = new Map(state.habits.map((h) => [h.id, h]));
  const goalIds = new Set(state.goals.map((g) => g.id));
  const valid =
    tables.every((kind) => new Set(state[kind].map((r) => r.id)).size === state[kind].length) &&
    state.stats.every(isStat) &&
    state.habits.every((h) => isHabit(h) && h.stats.every((s) => statIds.has(s.statId))) &&
    state.activities.every(
      (a) =>
        isActivity(a) &&
        (a.habitId !== null || a.goalId !== null) &&
        (a.habitId === null || habitsById.has(a.habitId)) &&
        (a.goalId === null || goalIds.has(a.goalId)),
    ) &&
    state.weeks.every(isWeek) &&
    state.goals.every((g) => isGoal(g, statIds, state)) &&
    state.rewards.every((r) => isReward(r) && (r.statId === null || statIds.has(r.statId)));
  return valid ? { ok: true, state } : { ok: false, error: DAMAGED };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isEntity(v: unknown): v is { id: string; updatedAt: number } {
  return isObject(v) && typeof v.id === 'string' && v.id !== '' && Number.isFinite(v.updatedAt);
}

const isTime = (v: unknown): v is number => Number.isFinite(v);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isXp = (v: unknown) => isObject(v) && Object.values(v).every(isCount);

function isStat(s: Stat): boolean {
  return typeof s.name === 'string' && isCount(s.xp);
}

function isHabit(h: Habit): boolean {
  const shaped =
    typeof h.name === 'string' &&
    MEASURES.includes(h.measure) &&
    [h.sessionAmount, h.weeklyTarget].every(isTime) &&
    Array.isArray(h.stats) &&
    h.stats.every((s) => isObject(s) && typeof s.statId === 'string' && isTime(s.percent)) &&
    (h.reminderTime === null || typeof h.reminderTime === 'string') &&
    typeof h.archived === 'boolean' &&
    isTime(h.createdAt) &&
    (h.templateId === null || typeof h.templateId === 'string');
  // No duplicate-name check: older versions allowed two active Habits with one name.
  return shaped && validateHabit(h, []).length === 0;
}

function isActivity(a: Activity): boolean {
  return (
    (a.habitId === null || typeof a.habitId === 'string') &&
    (a.goalId === null || typeof a.goalId === 'string') &&
    isLoggableAmount(a.amount) &&
    isTime(a.occurredAt) &&
    (a.timed === undefined || typeof a.timed === 'boolean') &&
    isXp(a.xp) &&
    isCount(a.goalBonusXp)
  );
}

function isWeek(w: EvaluatedWeek): boolean {
  return (
    isDateKey(w.week) &&
    Array.isArray(w.habits) &&
    w.habits.every(
      (h) =>
        isObject(h) &&
        typeof h.habitId === 'string' &&
        [h.weeklyTarget, h.daysDone, h.misses, h.forgiven, h.charged].every(isCount) &&
        isXp(h.xpLost),
    ) &&
    isXp(w.xpLost) &&
    Array.isArray(w.levelChanges) &&
    w.levelChanges.every(
      (c) => isObject(c) && (c.statId === null || typeof c.statId === 'string') && isCount(c.from) && isCount(c.to),
    ) &&
    (w.seenAt === undefined || w.seenAt === null || isTime(w.seenAt))
  );
}

const isDateKey = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** 1–2 distinct known Stats with positive percentages adding up to 100. */
function isShares(shares: StatShare[], statIds: Set<string>): boolean {
  return (
    Array.isArray(shares) &&
    shares.length >= 1 &&
    shares.length <= 2 &&
    shares.every((s) => isObject(s) && statIds.has(s.statId) && isTime(s.percent) && s.percent > 0) &&
    new Set(shares.map((s) => s.statId)).size === shares.length &&
    shares.reduce((sum, s) => sum + s.percent, 0) === 100
  );
}

function isGoal(g: Goal, statIds: Set<string>, state: GameState): boolean {
  const shaped =
    typeof g.name === 'string' &&
    MEASURES.includes(g.measure) &&
    (g.measure === 'timed' ? isTime(g.targetMinutes) : g.targetMinutes === null) &&
    (g.deadline === null || typeof g.deadline === 'string') &&
    Array.isArray(g.stats) &&
    (g.habitId === null ? isShares(g.stats, statIds) : state.habits.some((h) => h.id === g.habitId)) &&
    isTime(g.createdAt) &&
    (g.finishedAt === null || isTime(g.finishedAt)) &&
    typeof g.removed === 'boolean' &&
    isCount(g.completionBonusXp);
  // Checked like a new Goal against the others, so a finished one isn't refused as an edit; the link rules then also
  // refuse one Habit feeding two open Goals, or an open Goal fed by a removed Habit.
  const others = { habits: state.habits, goals: state.goals.filter((o) => o.id !== g.id) };
  return shaped && validateGoal(g, others).length === 0;
}

function isReward(r: Reward): boolean {
  const shaped =
    typeof r.name === 'string' &&
    (r.statId === null || typeof r.statId === 'string') &&
    isTime(r.createdAt) &&
    (r.unlockedAt === null || isTime(r.unlockedAt)) &&
    // Taken comes only after Unlocked.
    (r.takenAt === null || (isTime(r.takenAt) && r.unlockedAt !== null));
  return shaped && validateReward(r, []).length === 0;
}
