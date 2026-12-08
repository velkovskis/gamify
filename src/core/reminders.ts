import { amountLabel } from './habit';
import type { Habit } from './types';

/** One daily local notification for a Habit, at hour:minute local time. */
export interface Reminder {
  habitId: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
}

/** The daily reminders the phone should have scheduled: one per active Habit with a reminder time. */
export function reminders(habits: Habit[]): Reminder[] {
  return habits.flatMap((habit) => {
    if (!habit.reminderTime || habit.archived) return [];
    const [hour, minute] = habit.reminderTime.split(':').map(Number);
    return [{ habitId: habit.id, hour, minute, title: 'Just the Minimum', body: `${habit.name}${minimum(habit)}?` }];
  });
}

/** " 5 minutes"; nothing for an Action, whose Minimum is just doing it. */
function minimum({ measure, minimumAmount }: Habit): string {
  return measure === 'action' ? '' : ` ${amountLabel(measure, minimumAmount)}`;
}
