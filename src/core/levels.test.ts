import { applyXp, levelChanges, levelOf, overallXp, starterStats, STAT_IDS } from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();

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

    expect(overallXp(stats)).toBe(110);
    expect(levelOf(overallXp(stats)).level).toBe(2);
  });
});

describe('Level-ups after an Activity', () => {
  const stats = starterStats(NOW).map((s) => (s.id === STAT_IDS.knowledge ? { ...s, xp: 90 } : s));

  test('crossing 100 Knowledge XP levels up Knowledge and the overall Level', () => {
    const changed = applyXp(stats, { [STAT_IDS.knowledge]: 15 }, NOW);

    expect(levelChanges(stats, changed)).toEqual([
      { statId: STAT_IDS.knowledge, from: 1, to: 2 },
      { statId: null, from: 1, to: 2 },
    ]);
  });

  test('staying inside a Level reports nothing', () => {
    const changed = applyXp(stats, { [STAT_IDS.knowledge]: 9 }, NOW);

    expect(levelChanges(stats, changed)).toEqual([]);
  });

  test('the overall Level can go up while no single Stat does', () => {
    const spread = starterStats(NOW).map((s) => ({ ...s, xp: 30 })); // 150 overall: Level 2
    const changed = applyXp(spread, { [STAT_IDS.fitness]: 60, [STAT_IDS.social]: 40 }, NOW); // 250: Level 3, Fitness 90, Social 70

    expect(levelChanges(spread, changed)).toEqual([{ statId: null, from: 2, to: 3 }]);
  });

  test('losing XP can drop a Level', () => {
    const high = stats.map((s) => (s.id === STAT_IDS.knowledge ? { ...s, xp: 260 } : s));
    const changed = applyXp(high, { [STAT_IDS.knowledge]: -20 }, NOW);

    expect(levelChanges(high, changed)).toEqual([
      { statId: STAT_IDS.knowledge, from: 3, to: 2 },
      { statId: null, from: 3, to: 2 },
    ]);
  });
});
