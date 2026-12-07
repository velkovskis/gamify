import { habitFromTemplate, reminders, TEMPLATES, type Habit } from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();
const readTemplate = TEMPLATES.find((t) => t.id === 'read')!;
const readPages: Habit = { ...habitFromTemplate(readTemplate, { id: 'h-read', now: NOW, unit: 'pages' }), reminderTime: '07:30' };

describe('Habit reminders', () => {
  test('a reminder fires daily at its local time and suggests the Minimum', () => {
    expect(reminders([readPages])).toEqual([
      { habitId: 'h-read', hour: 7, minute: 30, title: 'Just the Minimum', body: 'Read 1 page?' },
    ]);
  });

  test.each<[Partial<Habit>, string]>([
    [{ name: 'Read', unit: 'minutes', minimumAmount: 5 }, 'Read 5 minutes?'],
    [{ name: 'Push-ups', unit: 'reps', minimumAmount: 1 }, 'Push-ups 1 rep?'],
    [{ name: 'Meditate', unit: 'done', minimumAmount: 1 }, 'Meditate?'],
  ])('%o suggests "%s"', (change, body) => {
    expect(reminders([{ ...readPages, ...change }])[0].body).toBe(body);
  });

  test('a Habit with the reminder off, or archived, gets no reminder', () => {
    const off = { ...readPages, id: 'off', reminderTime: null };
    const archived = { ...readPages, id: 'archived', archived: true };
    expect(reminders([off, archived, readPages]).map((r) => r.habitId)).toEqual(['h-read']);
  });
});
