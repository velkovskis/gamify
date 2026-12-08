import { STAT_IDS } from './stats';
import type { Habit, Millis } from './types';

export type Template = Pick<Habit, 'name' | 'measure' | 'sessionAmount' | 'minimumAmount' | 'weeklyTarget' | 'stats'> & {
  id: string;
};

const { fitness, knowledge, creativity, wellbeing, social } = STAT_IDS;

/** A Timed Template: session and Minimum in minutes. */
function timed(sessionAmount: number, minimumAmount: number): Pick<Template, 'measure' | 'sessionAmount' | 'minimumAmount'> {
  return { measure: 'timed', sessionAmount, minimumAmount };
}

// Session sizes and Weekly targets are our defaults; the spec fixes Measures, Minimums and Stats.
export const TEMPLATES: readonly Template[] = [
  {
    id: 'read',
    name: 'Read',
    ...timed(30, 1),
    weeklyTarget: 3,
    stats: [{ statId: knowledge, percent: 100 }],
  },
  { id: 'gym', name: 'Gym workout', ...timed(45, 5), weeklyTarget: 3, stats: [{ statId: fitness, percent: 100 }] },
  {
    id: 'run',
    name: 'Run',
    ...timed(30, 5),
    weeklyTarget: 3,
    stats: [
      { statId: fitness, percent: 80 },
      { statId: wellbeing, percent: 20 },
    ],
  },
  {
    id: 'walk',
    name: 'Walk',
    ...timed(30, 10),
    weeklyTarget: 5,
    stats: [
      { statId: fitness, percent: 50 },
      { statId: wellbeing, percent: 50 },
    ],
  },
  {
    id: 'yoga',
    name: 'Yoga / stretching',
    ...timed(20, 5),
    weeklyTarget: 3,
    stats: [
      { statId: fitness, percent: 50 },
      { statId: wellbeing, percent: 50 },
    ],
  },
  { id: 'meditate', name: 'Meditate', ...timed(10, 2), weeklyTarget: 5, stats: [{ statId: wellbeing, percent: 100 }] },
  {
    id: 'language',
    name: 'Learn a language',
    ...timed(15, 5),
    weeklyTarget: 5,
    stats: [{ statId: knowledge, percent: 100 }],
  },
  {
    id: 'instrument',
    name: 'Practice an instrument',
    ...timed(30, 5),
    weeklyTarget: 3,
    stats: [{ statId: creativity, percent: 100 }],
  },
  { id: 'draw', name: 'Draw / write', ...timed(30, 5), weeklyTarget: 3, stats: [{ statId: creativity, percent: 100 }] },
  {
    id: 'reach-out',
    name: 'Reach out to a friend',
    // An Action has no smaller version: the Minimum is the whole thing.
    measure: 'action',
    sessionAmount: 1,
    minimumAmount: 1,
    weeklyTarget: 2,
    stats: [{ statId: social, percent: 100 }],
  },
];

/** A new Habit copying the Template's settings; the Template itself is never changed. */
export function habitFromTemplate(template: Template, { id, now }: { id: string; now: Millis }): Habit {
  const { id: templateId, stats, ...settings } = template;
  return {
    ...settings,
    stats: stats.map((s) => ({ ...s })),
    id,
    updatedAt: now,
    reminderTime: null,
    archived: false,
    createdAt: now,
    templateId,
  };
}
