import {
  rewardStatus,
  starterStats,
  STAT_IDS,
  takeReward,
  unlockRewards,
  validateReward,
  type Goal,
  type Reward,
  type XpByStat,
} from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();
const DAY = 864e5;

/** "Fitness level 5: new running shoes", still Locked. */
const shoes: Reward = {
  id: 'r-shoes',
  updatedAt: NOW,
  name: 'New running shoes',
  statId: STAT_IDS.fitness,
  level: 5,
  createdAt: NOW,
  unlockedAt: null,
  takenAt: null,
};

/** A game whose Stats have this XP (others 0), with Goals for their bonus XP. */
const game = (xp: XpByStat, goals: Goal[] = []) => ({
  stats: starterStats(NOW).map((s) => ({ ...s, xp: xp[s.id] ?? 0 })),
  activities: [],
  goals,
});
const fitness = (xp: number) => game({ [STAT_IDS.fitness]: xp });
/** A finished Action Goal and its 50 XP completion bonus. */
const signedUp: Goal = {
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
  completionBonusXp: 50,
};

describe('saving a Reward', () => {
  test('a Fitness Level 5 Reward is valid', () => {
    expect(validateReward(shoes, [])).toEqual([]);
  });

  test('an overall Level Reward is valid', () => {
    expect(validateReward({ ...shoes, statId: null }, [])).toEqual([]);
  });

  test('a Reward needs a name', () => {
    expect(validateReward({ ...shoes, name: '  ' }, [])).toEqual([expect.stringMatching(/name/)]);
  });

  test('a Reward for a Stat that is not one of the five is rejected', () => {
    expect(validateReward({ ...shoes, statId: 'strength' }, [])).toEqual([expect.stringMatching(/Stat/)]);
  });

  test.each([1, 0, -3, 2.5, NaN])('Level %d is rejected', (level) => {
    expect(validateReward({ ...shoes, level }, [])).toEqual([expect.stringMatching(/whole number.*2/)]);
  });

  test('Level 2 is the lowest valid Level', () => {
    expect(validateReward({ ...shoes, level: 2 }, [])).toEqual([]);
  });
});

describe('editing a Reward', () => {
  test('a Locked Reward can be renamed and moved to another Level', () => {
    expect(validateReward({ ...shoes, name: 'Trail shoes', level: 6 }, [shoes])).toEqual([]);
  });

  test.each<[string, Partial<Reward>]>([
    ['Unlocked', { unlockedAt: NOW }],
    ['Taken', { unlockedAt: NOW, takenAt: NOW + DAY }],
  ])('an %s Reward cannot be edited', (_, state) => {
    const stored = { ...shoes, ...state };

    expect(validateReward({ ...stored, name: 'Trail shoes' }, [stored])).toEqual([expect.stringMatching(/Locked/)]);
  });
});

describe('unlocking Rewards', () => {
  // Fitness Level 5 takes 100 + 150 + 200 + 250 = 700 XP.
  test('a Fitness Level 5 Reward stays Locked at 699 Fitness XP', () => {
    expect(unlockRewards([shoes], fitness(699), NOW)).toEqual([]);
  });

  test('a Fitness Level 5 Reward unlocks the moment Fitness reaches Level 5', () => {
    expect(unlockRewards([shoes], fitness(700), NOW + DAY)).toEqual([
      { ...shoes, unlockedAt: NOW + DAY, updatedAt: NOW + DAY },
    ]);
  });

  test('another Stat reaching Level 5 does not unlock a Fitness Reward', () => {
    expect(unlockRewards([shoes], game({ [STAT_IDS.creativity]: 700, [STAT_IDS.social]: 700 }), NOW)).toEqual([]);
  });

  test('a Reward created for Level 2 while Fitness is already Level 3 unlocks straight away', () => {
    const stretch = { ...shoes, id: 'r-stretch', name: 'Massage', level: 2 };

    expect(unlockRewards([stretch], fitness(300), NOW)).toEqual([{ ...stretch, unlockedAt: NOW }]);
  });

  test('an overall Level 2 Reward unlocks from Goal bonus XP alone', () => {
    // 90 Stat XP is overall Level 1; the 5k Goal's 50 bonus XP makes it 140, Level 2.
    const dinner = { ...shoes, id: 'r-dinner', name: 'Dinner out', statId: null, level: 2 };

    expect(unlockRewards([dinner], fitness(90), NOW)).toEqual([]);
    expect(unlockRewards([dinner], game({ [STAT_IDS.fitness]: 90 }, [signedUp]), NOW)).toEqual([
      { ...dinner, unlockedAt: NOW },
    ]);
  });

  test('a Reward never unlocks twice after a Level drop and recovery', () => {
    const [unlocked] = unlockRewards([shoes], fitness(700), NOW);
    // Misses take Fitness back to Level 4, then it's earned again.
    expect(unlockRewards([unlocked], fitness(600), NOW + DAY)).toEqual([]);
    expect(unlockRewards([unlocked], fitness(720), NOW + 2 * DAY)).toEqual([]);
  });

  test('a Taken Reward is never unlocked again', () => {
    const taken = { ...shoes, unlockedAt: NOW, takenAt: NOW + DAY };

    expect(unlockRewards([taken], fitness(2000), NOW + 2 * DAY)).toEqual([]);
  });
});

describe('taking a Reward', () => {
  const unlocked = { ...shoes, unlockedAt: NOW };

  test('Done on an Unlocked Reward marks it Taken', () => {
    const taken = takeReward(unlocked, NOW + DAY);

    expect(taken).toEqual({ ...unlocked, takenAt: NOW + DAY, updatedAt: NOW + DAY });
    expect(rewardStatus(taken)).toBe('taken');
  });

  test('a Locked Reward cannot be taken', () => {
    expect(() => takeReward(shoes, NOW)).toThrow(RangeError);
  });

  test('Taken is final: it cannot be taken again', () => {
    const taken = takeReward(unlocked, NOW + DAY);

    expect(() => takeReward(taken, NOW + 2 * DAY)).toThrow(RangeError);
  });
});
