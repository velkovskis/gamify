import { applyXp, levelChanges, levelOf, overallXp, starterStats, STAT_IDS, type Activity, type Goal, type Stat } from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();

/** A game with these Stats, Activities and Goals. */
const game = (stats: Stat[], activities: Activity[] = [], goals: Goal[] = []) => ({ stats, activities, goals });
/** `stats` with `changed` merged in, as after a save. */
const merged = (stats: Stat[], changed: Stat[]) => stats.map((s) => changed.find((c) => c.id === s.id) ?? s);

/** A standalone Goal's Activity: 30 Creativity XP plus its Goal bonus. */
const goalActivity = (goalBonusXp: number): Activity => ({
  id: `a-${goalBonusXp}`,
  updatedAt: NOW,
  habitId: null,
  goalId: 'g-guitar',
  amount: 30,
  occurredAt: NOW,
  xp: { [STAT_IDS.creativity]: 30 },
  goalBonusXp,
});
const finishedGoal = (completionBonusXp: number): Goal => ({
  id: 'g-5k',
  updatedAt: NOW,
  name: 'Sign up for a 5k',
  measure: 'action',
  targetMinutes: null,
  deadline: null,
  habitId: null,
  stats: [{ statId: STAT_IDS.fitness, percent: 100 }],
  createdAt: NOW,
  finishedAt: NOW,
  removed: false,
  completionBonusXp,
});

describe('the Level curve', () => {
  test('a fresh Stat is Level 1 with 100 XP to go', () => {
    expect(levelOf(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForLevel: 100 });
  });

  test.each([
    [99, { level: 1, xpIntoLevel: 99, xpForLevel: 100 }],
    [100, { level: 2, xpIntoLevel: 0, xpForLevel: 150 }],
    [101, { level: 2, xpIntoLevel: 1, xpForLevel: 150 }],
    [249, { level: 2, xpIntoLevel: 149, xpForLevel: 150 }],
    [250, { level: 3, xpIntoLevel: 0, xpForLevel: 200 }],
    [251, { level: 3, xpIntoLevel: 1, xpForLevel: 200 }],
    [449, { level: 3, xpIntoLevel: 199, xpForLevel: 200 }],
    [450, { level: 4, xpIntoLevel: 0, xpForLevel: 250 }],
  ])('%i XP', (xp, expected) => {
    expect(levelOf(xp)).toEqual(expected);
  });

  test('overall XP is the sum of all Stat XP, on the same curve', () => {
    const stats = starterStats(NOW).map((s, i) => ({ ...s, xp: [60, 50, 0, 0, 0][i] }));

    expect(overallXp(game(stats))).toBe(110);
    expect(levelOf(overallXp(game(stats))).level).toBe(2);
  });

  test('overall XP adds every Goal bonus: per-Activity bonuses and completion bonuses, even of removed Goals', () => {
    const stats = starterStats(NOW).map((s, i) => ({ ...s, xp: [60, 50, 0, 0, 0][i] }));
    const goals = [finishedGoal(600), { ...finishedGoal(50), id: 'g-old', removed: true }];

    // 110 Stat XP + 7 + 6 + 600 + 50 = 773: Level 5 (700–999), where Stat XP alone is Level 2.
    expect(overallXp(game(stats, [goalActivity(7), goalActivity(6)], goals))).toBe(773);
    expect(levelOf(773).level).toBe(5);
  });
});

describe('Level-ups after an Activity', () => {
  const stats = starterStats(NOW).map((s) => (s.id === STAT_IDS.knowledge ? { ...s, xp: 90 } : s));

  test('crossing 100 Knowledge XP levels up Knowledge and the overall Level', () => {
    const changed = applyXp(stats, { [STAT_IDS.knowledge]: 15 }, NOW);

    expect(levelChanges(game(stats), game(merged(stats, changed)))).toEqual([
      { statId: STAT_IDS.knowledge, from: 1, to: 2 },
      { statId: null, from: 1, to: 2 },
    ]);
  });

  test('staying inside a Level reports nothing', () => {
    const changed = applyXp(stats, { [STAT_IDS.knowledge]: 9 }, NOW);

    expect(levelChanges(game(stats), game(merged(stats, changed)))).toEqual([]);
  });

  test('the overall Level can go up while no single Stat does', () => {
    const spread = starterStats(NOW).map((s) => ({ ...s, xp: 30 })); // 150 overall: Level 2
    const changed = applyXp(spread, { [STAT_IDS.fitness]: 60, [STAT_IDS.social]: 40 }, NOW); // 250: Level 3, Fitness 90, Social 70

    expect(levelChanges(game(spread), game(merged(spread, changed)))).toEqual([{ statId: null, from: 2, to: 3 }]);
  });

  test('Goal bonus XP alone can level up the overall Level', () => {
    // 90 Stat XP + 5 bonus = 95 (Level 1); a finished Goal's 50 bonus brings it to 145 (Level 2). No Stat changes.
    const before = game(stats, [goalActivity(5)]);

    expect(levelChanges(before, { ...before, goals: [finishedGoal(50)] })).toEqual([{ statId: null, from: 1, to: 2 }]);
  });

  test('losing XP can drop a Level', () => {
    const high = stats.map((s) => (s.id === STAT_IDS.knowledge ? { ...s, xp: 260 } : s));
    const changed = applyXp(high, { [STAT_IDS.knowledge]: -20 }, NOW);

    expect(levelChanges(game(high), game(merged(high, changed)))).toEqual([
      { statId: STAT_IDS.knowledge, from: 3, to: 2 },
      { statId: null, from: 3, to: 2 },
    ]);
  });
});
