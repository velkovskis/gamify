import { habitFromTemplate, reminders, TEMPLATES, type Habit } from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();
const readTemplate = TEMPLATES.find((t) => t.id === 'read')!;
const read: Habit = { ...habitFromTemplate(readTemplate, { id: 'h-read', now: NOW }), reminderTime: '07:30' };

describe('Habit reminders', () => {
  test('a reminder fires daily at its local time and suggests the Minimum', () => {
    expect(reminders([read])).toEqual([
      { habitId: 'h-read', hour: 7, minute: 30, title: 'Just the Minimum', body: 'Read 1 minute?' },
    ]);
  });

  test.each<[Partial<Habit>, string]>([
    [{ name: 'Read', measure: 'timed', minimumAmount: 5 }, 'Read 5 minutes?'],
    [{ name: 'Call mum', measure: 'action', minimumAmount: 1 }, 'Call mum?'],
  ])('%o suggests "%s"', (change, body) => {
    expect(reminders([{ ...read, ...change }])[0].body).toBe(body);
  });

  test('a Habit with the reminder off, or archived, gets no reminder', () => {
    const off = { ...read, id: 'off', reminderTime: null };
    const archived = { ...read, id: 'archived', archived: true };
    expect(reminders([off, archived, read]).map((r) => r.habitId)).toEqual(['h-read']);
  });
});
