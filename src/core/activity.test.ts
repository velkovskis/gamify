import { habitFromTemplate, logActivity, starterStats, STAT_IDS, TEMPLATES, type Habit } from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();

function xpOf(stats: { id: string; xp: number }[]) {
  return Object.fromEntries(stats.map((s) => [s.id, s.xp]));
}

describe('logging an Activity earns XP', () => {
  const stats = starterStats(NOW - 1000);
  const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: NOW });

  test('34 minutes of Read lands 34 XP on Knowledge only', () => {
    const { activity, stats: changed } = logActivity(read, stats, {
      id: 'a1',
      amount: 34,
      occurredAt: NOW,
      now: NOW,
    });

    expect(activity).toMatchObject({ id: 'a1', habitId: 'h-read', amount: 34, updatedAt: NOW });
    expect(activity.xp).toEqual({ [STAT_IDS.knowledge]: 34 });
    expect(xpOf(changed)).toEqual({ [STAT_IDS.knowledge]: 34 });
    expect(changed[0].updatedAt).toBe(NOW);
  });

  test('XP adds to what the Stat already has', () => {
    const first = logActivity(read, stats, { id: 'a1', amount: 20, occurredAt: NOW, now: NOW });
    const after = stats.map((s) => first.stats.find((c) => c.id === s.id) ?? s);
    const second = logActivity(read, after, { id: 'a2', amount: 15, occurredAt: NOW, now: NOW });

    expect(xpOf(second.stats)).toEqual({ [STAT_IDS.knowledge]: 35 });
  });

  describe('a Habit feeding Fitness 70% and Wellbeing 30%', () => {
    const run: Habit = {
      ...read,
      id: 'h-run',
      name: 'Run',
      stats: [
        { statId: STAT_IDS.fitness, percent: 70 },
        { statId: STAT_IDS.wellbeing, percent: 30 },
      ],
    };

    test('40 minutes splits into 28 Fitness and 12 Wellbeing', () => {
      const { activity, stats: changed } = logActivity(run, stats, {
        id: 'a1',
        amount: 40,
        occurredAt: NOW,
        now: NOW,
      });

      expect(activity.xp).toEqual({ [STAT_IDS.fitness]: 28, [STAT_IDS.wellbeing]: 12 });
      expect(xpOf(changed)).toEqual({ [STAT_IDS.fitness]: 28, [STAT_IDS.wellbeing]: 12 });
    });

    test('an uneven split never creates or loses XP (5 minutes → 4 + 1)', () => {
      const { activity } = logActivity(run, stats, { id: 'a1', amount: 5, occurredAt: NOW, now: NOW });

      expect(activity.xp).toEqual({ [STAT_IDS.fitness]: 4, [STAT_IDS.wellbeing]: 1 });
    });
  });

  test('pages convert through the Habit XP conversion (12 pages × 2 XP = 24)', () => {
    const pages: Habit = { ...read, unit: 'pages', xpPerUnit: 2 };

    const { activity } = logActivity(pages, stats, { id: 'a1', amount: 12, occurredAt: NOW, now: NOW });

    expect(activity.xp).toEqual({ [STAT_IDS.knowledge]: 24 });
  });
});

test('the app starts with the five starter Stats at 0 XP', () => {
  expect(starterStats(NOW).map((s) => [s.name, s.xp])).toEqual([
    ['Fitness', 0],
    ['Knowledge', 0],
    ['Creativity', 0],
    ['Wellbeing', 0],
    ['Social', 0],
  ]);
});
