import type { LevelChange } from './levels';

/** Epoch milliseconds. "Now" is always passed into the core, never read from the clock. */
export type Millis = number;

/** Every stored record: a UUID plus a last-changed timestamp (ADR 0001, sync-ready). */
export interface Entity {
  id: string;
  updatedAt: Millis;
}

export type Unit = 'minutes' | 'pages' | 'reps' | 'done';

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
  unit: Unit;
  /** XP per unit: 1 per minute, e.g. 2 per page, 15 per "done". */
  xpPerUnit: number;
  /** Full session size, in units. */
  sessionAmount: number;
  /** Minimum, in units. */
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
  /** Measured amount in the Habit's unit (1 for "done"). */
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
