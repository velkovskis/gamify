import type { LevelChange } from './levels';

/** Epoch milliseconds. "Now" is always passed into the core, never read from the clock. */
export type Millis = number;

/** Every stored record: a UUID plus a last-changed timestamp (ADR 0001, sync-ready). */
export interface Entity {
  id: string;
  updatedAt: Millis;
}

/** How a Habit is done: `timed` in minutes (timer or entered), `action` as one tap "Done". Its XP follows from this. */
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
  /** Minimum: minutes for Timed, 1 for Action. */
  minimumAmount: number;
  /** 1–7 sessions per Monday–Sunday week. */
  weeklyTarget: number;
  stats: StatShare[];
  /** Daily reminder as "HH:MM" local time, or null for none. */
  reminderTime: string | null;
  archived: boolean;
  createdAt: Millis;
  templateId: string | null;
}

export interface Activity extends Entity {
  habitId: string;
  /** Minutes for a Timed Habit, 1 for an Action. */
  amount: number;
  /** When the effort happened (timer start, or the chosen day for manual entries). */
  occurredAt: Millis;
  /** True when logged with the timer (earned the start-timer bonus); an edit should keep the bonus. */
  timed?: boolean;
  /** XP this Activity earned, per Stat; kept so edits/deletes can reverse it exactly. */
  xp: XpByStat;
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
}
