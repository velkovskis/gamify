import { STAT_IDS } from './stats';
import type { Habit, Millis, Unit } from './types';

/** How a Habit is measured and how that converts into XP. */
export type Measure = Pick<Habit, 'unit' | 'xpPerUnit' | 'sessionAmount' | 'minimumAmount'>;

export type Template = Pick<Habit, 'name' | 'weeklyTarget' | 'stats'> &
  Measure & {
    id: string;
    /** Other ways to measure it (Read in pages). The Template's own Measure is the default. */
    alternatives?: Measure[];
  };

const { fitness, knowledge, creativity, wellbeing, social } = STAT_IDS;

/** Measured in minutes at 1 XP per minute. */
function inMinutes(sessionAmount: number, minimumAmount: number): Measure {
  return { unit: 'minutes', xpPerUnit: 1, sessionAmount, minimumAmount };
}

// Session sizes and Weekly targets are our defaults; the spec fixes units, conversions, Minimums and Stats.
export const TEMPLATES: readonly Template[] = [
  {
    id: 'read',
    name: 'Read',
    ...inMinutes(30, 1),
    alternatives: [{ unit: 'pages', xpPerUnit: 2, sessionAmount: 15, minimumAmount: 1 }],
    weeklyTarget: 3,
    stats: [{ statId: knowledge, percent: 100 }],
  },
  { id: 'gym', name: 'Gym workout', ...inMinutes(45, 5), weeklyTarget: 3, stats: [{ statId: fitness, percent: 100 }] },
  {
    id: 'run',
    name: 'Run',
    ...inMinutes(30, 5),
    weeklyTarget: 3,
    stats: [
      { statId: fitness, percent: 80 },
      { statId: wellbeing, percent: 20 },
    ],
  },
  {
    id: 'walk',
    name: 'Walk',
    ...inMinutes(30, 10),
    weeklyTarget: 5,
    stats: [
      { statId: fitness, percent: 50 },
      { statId: wellbeing, percent: 50 },
    ],
  },
  {
    id: 'yoga',
    name: 'Yoga / stretching',
    ...inMinutes(20, 5),
    weeklyTarget: 3,
    stats: [
      { statId: fitness, percent: 50 },
      { statId: wellbeing, percent: 50 },
    ],
  },
  { id: 'meditate', name: 'Meditate', ...inMinutes(10, 2), weeklyTarget: 5, stats: [{ statId: wellbeing, percent: 100 }] },
  {
    id: 'language',
    name: 'Learn a language',
    ...inMinutes(15, 5),
    weeklyTarget: 5,
    stats: [{ statId: knowledge, percent: 100 }],
  },
  {
    id: 'instrument',
    name: 'Practice an instrument',
    ...inMinutes(30, 5),
    weeklyTarget: 3,
    stats: [{ statId: creativity, percent: 100 }],
  },
  { id: 'draw', name: 'Draw / write', ...inMinutes(30, 5), weeklyTarget: 3, stats: [{ statId: creativity, percent: 100 }] },
  {
    id: 'reach-out',
    name: 'Reach out to a friend',
    // "done" has no smaller version: the Minimum is the whole thing.
    unit: 'done',
    xpPerUnit: 15,
    sessionAmount: 1,
    minimumAmount: 1,
    weeklyTarget: 2,
    stats: [{ statId: social, percent: 100 }],
  },
];

/** A new Habit copying the Template's settings, measured in `unit` if the Template offers it; the Template itself is never changed. */
export function habitFromTemplate(
  template: Template,
  { id, now, unit }: { id: string; now: Millis; unit?: Unit },
): Habit {
  const { id: templateId, stats, alternatives, ...settings } = template;
  const measure = alternatives?.find((m) => m.unit === unit);
  return {
    ...settings,
    ...measure,
    stats: stats.map((s) => ({ ...s })),
    id,
    updatedAt: now,
    reminderTime: null,
    archived: false,
    createdAt: now,
    templateId,
  };
}
