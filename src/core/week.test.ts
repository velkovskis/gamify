import { daysDone, doneDays, habitFromTemplate, logActivity, starterStats, TEMPLATES, type Activity, type Millis } from '.';

// Mon 7 Dec 2026 – Sun 13 Dec 2026, local time.
const at = (day: number, hour: number, minute = 0): Millis => new Date(2026, 11, day, hour, minute).getTime();
const NOW = at(10, 18); // Thursday evening

const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: at(1, 9) });
const stats = starterStats(at(1, 9));
const game = { stats, activities: [], goals: [] };

function logRead(id: string, amount: number, occurredAt: Millis, habit = read): Activity {
  return logActivity(habit, game, { id, amount, occurredAt, now: occurredAt }).activity;
}

describe("this week's progress toward the Weekly target", () => {
  test('three Read sessions on Tuesday count once toward 3×/week', () => {
    const activities = [logRead('a1', 30, at(8, 7)), logRead('a2', 1, at(8, 12)), logRead('a3', 45, at(8, 22))];

    expect(daysDone(read.id, activities, NOW)).toBe(1);
  });

  test('a short Activity on Monday and a full session on Wednesday make 2', () => {
    const activities = [logRead('a1', 1, at(7, 8)), logRead('a2', 30, at(9, 20))];

    expect(daysDone(read.id, activities, NOW)).toBe(2);
  });

  test('Sunday 23:59 belongs to last week, Monday 00:00 to this week', () => {
    const activities = [logRead('a1', 30, at(6, 23, 59)), logRead('a2', 30, at(7, 0, 0))];

    expect(daysDone(read.id, activities, NOW)).toBe(1);
    expect(daysDone(read.id, activities, at(6, 12))).toBe(1);
  });

  test('on Monday 00:00 the new week starts at 0', () => {
    const activities = [logRead('a1', 30, at(13, 23, 59))];

    expect(daysDone(read.id, activities, at(13, 23, 59))).toBe(1);
    expect(daysDone(read.id, activities, at(14, 0, 0))).toBe(0);
  });

  test("another Habit's Activities don't count", () => {
    const run = { ...read, id: 'h-run', name: 'Run' };
    const activities = [logRead('a1', 30, at(8, 7), run)];

    expect(daysDone(read.id, activities, NOW)).toBe(0);
  });

  test('the days done come back oldest first, whatever order they were logged in', () => {
    const activities = [logRead('a1', 30, at(9, 20)), logRead('a2', 30, at(7, 8)), logRead('a3', 5, at(9, 22))];

    expect(doneDays(read.id, activities, NOW)).toEqual([at(7, 0), at(9, 0)]);
  });
});
