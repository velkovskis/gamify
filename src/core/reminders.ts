import type { Habit, Unit } from './types';

/** One daily local notification for a Habit, at hour:minute local time. */
export interface Reminder {
  habitId: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
}

const SINGULAR: Record<Exclude<Unit, 'done'>, string> = { minutes: 'minute', pages: 'page', reps: 'rep' };

/** The daily reminders the phone should have scheduled: one per active Habit with a reminder time. */
export function reminders(habits: Habit[]): Reminder[] {
  return habits.flatMap((habit) => {
    if (!habit.reminderTime || habit.archived) return [];
    const [hour, minute] = habit.reminderTime.split(':').map(Number);
    return [{ habitId: habit.id, hour, minute, title: 'Just the Minimum', body: `${habit.name}${minimum(habit)}?` }];
  });
}

/** " 1 page", " 5 minutes"; nothing for a "done" Habit, whose Minimum is just doing it. */
function minimum({ unit, minimumAmount: n }: Habit): string {
  if (unit === 'done') return '';
  return ` ${n} ${n === 1 ? SINGULAR[unit] : unit}`;
}
