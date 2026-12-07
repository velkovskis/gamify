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

/** Everything the app stores. Storage tables and Export both mirror these keys. */
export interface GameState {
  stats: Stat[];
  habits: Habit[];
  activities: Activity[];
}
