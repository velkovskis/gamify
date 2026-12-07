import { STAT_IDS } from './stats';
import type { Habit, Millis } from './types';

export type Template = Pick<
  Habit,
  'name' | 'unit' | 'xpPerUnit' | 'sessionAmount' | 'minimumAmount' | 'weeklyTarget' | 'stats'
> & { id: string };

// shortcut: only Read, timed in minutes; ticket #5 adds the other 9 and Read's pages option.
export const TEMPLATES: readonly Template[] = [
  {
    id: 'read',
    name: 'Read',
    unit: 'minutes',
    xpPerUnit: 1,
    sessionAmount: 30,
    minimumAmount: 1,
    weeklyTarget: 3,
    stats: [{ statId: STAT_IDS.knowledge, percent: 100 }],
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
