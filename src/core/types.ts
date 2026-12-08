import type { LevelChange } from './levels';

/** Epoch milliseconds. "Now" is always passed into the core, never read from the clock. */
export type Millis = number;

/** Every stored record: a UUID plus a last-changed timestamp (ADR 0001, sync-ready). */
export interface Entity {
  id: string;
  updatedAt: Millis;
}

/** How a Habit or Goal is done: `timed` in minutes (with the timer), `action` as one tap "Done". Its XP follows from this. */
export type Measure = 'timed' | 'action';

/** One slice of a Habit's XP going to a Stat. A Habit's shares add up to 100. */
export interface StatShare {
  statId: string;
  percent: number;
}

/** Whole XP per Stat id. */
export type XpByStat = Record<string, number>;

export interface Stat extends Entity {
  name: string;
  xp: number;
}

export interface Habit extends Entity {
  name: string;
  measure: Measure;
  /** Full session size: minutes for Timed, 1 for Action. Not editable: the Template default, or 30 for a custom Timed Habit. */
  sessionAmount: number;
  /** 1–7 sessions per Monday–Sunday week. */
  weeklyTarget: number;
  stats: StatShare[];
  /** Daily reminder as "HH:MM" local time, or null for none. */
  reminderTime: string | null;
  archived: boolean;
  createdAt: Millis;
  templateId: string | null;
}

/** Tied to a Habit, a standalone Goal, or a linked Habit and its Goal together: at least one of `habitId`/`goalId` is set. */
export interface Activity extends Entity {
  /** null for a standalone Goal's Activity: it never counts toward any Habit's Weekly target or Misses. */
  habitId: string | null;
  /** The Goal it moved forward, or null. */
  goalId: string | null;
  /** Minutes for Timed, 1 for an Action. */
  amount: number;
  /** When the effort happened (timer start, or the moment "Done" was tapped). */
  occurredAt: Millis;
  /** True when logged with the timer (earned the start-timer bonus). */
  timed?: boolean;
  /** XP this Activity earned, per Stat. */
  xp: XpByStat;
  /** Whole bonus XP it earned toward the overall Level for moving a Goal (0 without a Goal). Never lost to Misses. */
  goalBonusXp: number;
}

/** A one-off target with a finish line. Never missed; finished Goals are immutable. */
export interface Goal extends Entity {
  name: string;
  /** Fixed at creation. */
  measure: Measure;
  /** Timed only (entered in hours on screen); null for Action. */
  targetMinutes: number | null;
  /** Optional local date "YYYY-MM-DD" (`dateKey`). */
  deadline: string | null;
  /** The Timed Habit feeding it, or null when standalone. */
  habitId: string | null;
  /** Standalone only: 1–2 Stats split evenly, like Habits. Empty while linked (XP goes through the Habit). */
  stats: StatShare[];
  createdAt: Millis;
  /** null while open. */
  finishedAt: Millis | null;
  removed: boolean;
  /** The one-time completion bonus XP it awarded; 0 until finished. */
  completionBonusXp: number;
}

/** A real-life treat tied to a Level. Locked (unlockedAt null) → Unlocked → Taken (takenAt set, final). */
export interface Reward extends Entity {
  name: string;
  /** The Stat whose Level unlocks it; null = the overall Level (as in LevelChange). */
  statId: string | null;
  /** Whole Level ≥ 2. */
  level: number;
  createdAt: Millis;
  /** Set once when its Level is first reached, never cleared. */
  unlockedAt: Millis | null;
  takenAt: Millis | null;
}

/** One Habit's result in an evaluated week. */
export interface HabitWeek {
  habitId: string;
  weeklyTarget: number;
  /** Days with at least one Activity: what counted toward the Weekly target. */
  daysDone: number;
  /** 0 in the Habit's creation week. */
  misses: number;
  forgiven: number;
  charged: number;
  /** XP charged per Stat for this Habit's Misses, before the 0 floor. */
  xpLost: XpByStat;
}

/** A completed Monday–Sunday week that has been evaluated for Misses; recorded so it is never charged twice. */
export interface EvaluatedWeek extends Entity {
  /** The week's Monday as a local `dateKey` ("YYYY-MM-DD"), so a time-zone change doesn't make it a new week. */
  week: string;
  /** Every Habit that existed that week and isn't archived. */
  habits: HabitWeek[];
  /** XP the Stats really lost (after the 0 floor), only Stats that lost some. */
  xpLost: XpByStat;
  levelChanges: LevelChange[];
  /** When the Monday summary showed this week; null/missing = not shown yet. */
  seenAt?: Millis | null;
}

/** Everything the app stores. Storage tables and Export both mirror these keys. */
export interface GameState {
  stats: Stat[];
  habits: Habit[];
  activities: Activity[];
  weeks: EvaluatedWeek[];
  goals: Goal[];
  rewards: Reward[];
}
