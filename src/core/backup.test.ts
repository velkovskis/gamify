import {
  evaluateWeeks,
  exportBackup,
  habitFromTemplate,
  importBackup,
  logActivity,
  starterStats,
  STAT_IDS,
  TEMPLATES,
  type Activity,
  type GameState,
  type Goal,
  type Reward,
} from '.';

const MON = new Date(2026, 10, 30, 9).getTime();
const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: MON });
const logged = logActivity(read, { stats: starterStats(MON), activities: [], goals: [] }, { id: 'a-1', amount: 20, occurredAt: MON, now: MON, timed: true });
const before: GameState = {
  stats: starterStats(MON).map((s) => logged.stats.find((c) => c.id === s.id) ?? s),
  habits: [read, { ...read, id: 'h-old', name: 'Old', archived: true, reminderTime: '07:30' }],
  activities: [logged.activity],
  weeks: [],
  goals: [],
  rewards: [],
};
// Two weeks later the completed weeks are evaluated with Misses; the Monday summary has shown the first.
const v1State: GameState = (() => {
  let n = 0;
  const evaluated = evaluateWeeks(before, { now: MON + 14 * 864e5, newId: () => `w-${++n}` });
  const weeks = evaluated.weeks.map((w, i) => ({ ...w, seenAt: i === 0 ? MON + 7 * 864e5 : null }));
  return { ...before, stats: before.stats.map((s) => evaluated.stats.find((c) => c.id === s.id) ?? s), weeks };
})();

const guitar: Goal = {
  id: 'g-guitar',
  updatedAt: MON,
  name: 'Play guitar 50 hours',
  measure: 'timed',
  targetMinutes: 3000,
  deadline: '2027-03-01',
  habitId: null,
  stats: [{ statId: STAT_IDS.creativity, percent: 100 }],
  createdAt: MON,
  finishedAt: null,
  removed: false,
  completionBonusXp: 0,
};
const goals: Goal[] = [
  guitar,
  { ...guitar, id: 'g-read', name: 'Read 20 hours', targetMinutes: 1200, deadline: null, habitId: 'h-read', stats: [] },
  {
    ...guitar,
    id: 'g-5k',
    name: 'Sign up for a 5k',
    measure: 'action',
    targetMinutes: null,
    deadline: null,
    stats: [{ statId: STAT_IDS.fitness, percent: 100 }],
    finishedAt: MON + 864e5,
    removed: true,
    completionBonusXp: 50,
  },
];
// A standalone Goal's timed Activity: no Habit.
const guitarActivity: Activity = {
  id: 'a-guitar',
  updatedAt: MON,
  habitId: null,
  goalId: 'g-guitar',
  amount: 30,
  occurredAt: MON,
  timed: true,
  xp: { [STAT_IDS.creativity]: 35 },
  goalBonusXp: 7,
};
const rewards: Reward[] = [
  {
    id: 'r-shoes',
    updatedAt: MON,
    name: 'New running shoes',
    statId: STAT_IDS.fitness,
    level: 5,
    createdAt: MON,
    unlockedAt: null,
    takenAt: null,
  },
  { id: 'r-dinner', updatedAt: MON, name: 'Dinner out', statId: null, level: 2, createdAt: MON, unlockedAt: MON, takenAt: MON + 864e5 },
];
const state: GameState = { ...v1State, activities: [...v1State.activities, guitarActivity], goals, rewards };

test('Export → Import round trip with Goals and Rewards returns identical state', () => {
  expect(state.weeks.map((w) => w.seenAt)).toEqual([MON + 7 * 864e5, null]);
  expect(importBackup(exportBackup(state, { now: MON }))).toEqual({ ok: true, state });
});

test('Export writes backup version 2 with Goals and Rewards, even when there are none', () => {
  const file = JSON.parse(exportBackup(v1State, { now: MON }));

  expect(file).toMatchObject({ app: 'gamify', version: 2, data: { goals: [], rewards: [] } });
});

test('a version 1 backup imports with no Goals and no Rewards, its Activities without a Goal', () => {
  const { goals: _, rewards: __, ...data } = structuredClone(v1State);
  const activities = data.activities.map(({ goalId: _, goalBonusXp: __, ...a }) => a);
  const v1 = JSON.stringify({ app: 'gamify', version: 1, exportedAt: MON, data: { ...data, activities } });

  expect(importBackup(v1)).toEqual({ ok: true, state: v1State });
});

describe('Import rejects files that are not a usable backup', () => {
  const file = exportBackup(state, { now: MON });
  const rejected = (text: string) => {
    const result = importBackup(text);
    expect(result.ok).toBe(false);
    return result.ok ? '' : result.error;
  };

  test('garbage', () => {
    expect(rejected('not json at all')).toMatch(/not a gamify backup/i);
    expect(rejected('')).toMatch(/not a gamify backup/i);
    expect(rejected('[1, 2, 3]')).toMatch(/not a gamify backup/i);
    expect(rejected(JSON.stringify({ hello: 'world' }))).toMatch(/not a gamify backup/i);
  });

  test('a cut-off file', () => {
    expect(rejected(file.slice(0, file.length / 2))).toMatch(/damaged or incomplete/i);
    expect(rejected(file.slice(0, -1))).toMatch(/damaged or incomplete/i);
  });

  test('a backup from a newer app version', () => {
    const newer = { ...JSON.parse(file), version: 3 };
    expect(rejected(JSON.stringify(newer))).toMatch(/newer version/i);
  });

  test('a backup with an unknown version', () => {
    expect(rejected(JSON.stringify({ ...JSON.parse(file), version: 0 }))).toMatch(/damaged/i);
    expect(rejected(JSON.stringify({ ...JSON.parse(file), version: '1' }))).toMatch(/damaged/i);
  });

  test('a backup missing a kind of data or with broken records', () => {
    const parsed = JSON.parse(file);
    const { weeks: _, ...noWeeks } = parsed.data;
    expect(rejected(JSON.stringify({ ...parsed, data: noWeeks }))).toMatch(/damaged/i);
    expect(rejected(JSON.stringify({ ...parsed, data: { ...parsed.data, habits: [{ name: 'no id' }] } }))).toMatch(
      /damaged/i,
    );
    expect(rejected(JSON.stringify({ ...parsed, data: { ...parsed.data, stats: 'oops' } }))).toMatch(/damaged/i);
  });
});

describe('Import checks every field of every record and refuses the whole file on any bad one', () => {
  const parsed = JSON.parse(exportBackup(state, { now: MON }));
  /** The backup with one record of `kind` changed by `edit`. */
  const broken = (kind: keyof GameState, edit: (r: any) => unknown) => {
    const data = structuredClone(parsed.data);
    data[kind][0] = edit(data[kind][0]);
    return JSON.stringify({ ...parsed, data });
  };

  test.each<[string, keyof GameState, (r: any) => unknown]>([
    ['Stat XP as text', 'stats', (s) => ({ ...s, xp: '5' })],
    ['negative Stat XP', 'stats', (s) => ({ ...s, xp: -1 })],
    ['Stat without a name', 'stats', ({ name: _, ...s }) => s],
    ['unknown Measure', 'habits', (h) => ({ ...h, measure: 'pages' })],
    ['Weekly target 8', 'habits', (h) => ({ ...h, weeklyTarget: 8 })],
    ['percentages adding up to 90', 'habits', (h) => ({ ...h, stats: [{ ...h.stats[0], percent: 90 }] })],
    ['a share of an unknown Stat', 'habits', (h) => ({ ...h, stats: [{ statId: 'nope', percent: 100 }] })],
    ['reminder 25:00', 'habits', (h) => ({ ...h, reminderTime: '25:00' })],
    ['archived as text', 'habits', (h) => ({ ...h, archived: 'no' })],
    ['no createdAt', 'habits', ({ createdAt: _, ...h }) => h],
    ['templateId a number', 'habits', (h) => ({ ...h, templateId: 5 })],
    ['Activity of an unknown Habit', 'activities', (a) => ({ ...a, habitId: 'nope' })],
    ['Activity amount 0', 'activities', (a) => ({ ...a, amount: 0 })],
    ['Activity XP as text', 'activities', (a) => ({ ...a, xp: { [Object.keys(a.xp)[0]]: '5' } })],
    ['timed as text', 'activities', (a) => ({ ...a, timed: 'yes' })],
    ['Activity of an unknown Goal', 'activities', (a) => ({ ...a, goalId: 'nope' })],
    ['Activity without a Goal reference', 'activities', ({ goalId: _, ...a }) => a],
    ['Activity of neither a Habit nor a Goal', 'activities', (a) => ({ ...a, habitId: null, goalId: null })],
    ['Goal bonus XP not whole', 'activities', (a) => ({ ...a, goalBonusXp: 1.5 })],
    ['Goal bonus XP missing', 'activities', ({ goalBonusXp: _, ...a }) => a],
    ['Goal without a name', 'goals', (g) => ({ ...g, name: ' ' })],
    ['Goal with an unknown Measure', 'goals', (g) => ({ ...g, measure: 'pages' })],
    ['Timed Goal with target 0', 'goals', (g) => ({ ...g, targetMinutes: 0 })],
    ['Timed Goal without a target', 'goals', (g) => ({ ...g, targetMinutes: null })],
    ['Action Goal with a target', 'goals', (g) => ({ ...g, measure: 'action', targetMinutes: 60 })],
    ['deadline not a date', 'goals', (g) => ({ ...g, deadline: 'March' })],
    ['Goal linked to an unknown Habit', 'goals', (g) => ({ ...g, habitId: 'nope', stats: [] })],
    ['Action Goal linked to a Habit', 'goals', (g) => ({ ...g, measure: 'action', targetMinutes: null, habitId: 'h-read', stats: [] })],
    ['standalone Goal without Stats', 'goals', (g) => ({ ...g, stats: [] })],
    [
      'standalone Goal with three Stats',
      'goals',
      (g) => ({
        ...g,
        stats: [
          { statId: STAT_IDS.fitness, percent: 34 },
          { statId: STAT_IDS.social, percent: 33 },
          { statId: STAT_IDS.knowledge, percent: 33 },
        ],
      }),
    ],
    ['Goal share of an unknown Stat', 'goals', (g) => ({ ...g, stats: [{ statId: 'nope', percent: 100 }] })],
    ['Goal shares adding up to 90', 'goals', (g) => ({ ...g, stats: [{ ...g.stats[0], percent: 90 }] })],
    ['linked Goal with its own Stats', 'goals', (g) => ({ ...g, habitId: 'h-read' })],
    ['Goal without createdAt', 'goals', ({ createdAt: _, ...g }) => g],
    ['finishedAt as text', 'goals', (g) => ({ ...g, finishedAt: 'today' })],
    ['removed as text', 'goals', (g) => ({ ...g, removed: 'no' })],
    ['negative completion bonus', 'goals', (g) => ({ ...g, completionBonusXp: -5 })],
    ['Reward without a name', 'rewards', (r) => ({ ...r, name: '' })],
    ['Reward for an unknown Stat', 'rewards', (r) => ({ ...r, statId: 'nope' })],
    ['Reward at Level 1', 'rewards', (r) => ({ ...r, level: 1 })],
    ['Reward at Level 2.5', 'rewards', (r) => ({ ...r, level: 2.5 })],
    ['Reward without createdAt', 'rewards', ({ createdAt: _, ...r }) => r],
    ['unlockedAt as text', 'rewards', (r) => ({ ...r, unlockedAt: 'yes' })],
    ['Taken but never unlocked', 'rewards', (r) => ({ ...r, takenAt: MON })],
    ['week without Habits', 'weeks', ({ habits: _, ...w }) => w],
    ['week not a date', 'weeks', (w) => ({ ...w, week: 'monday' })],
    ['seenAt as text', 'weeks', (w) => ({ ...w, seenAt: 'yesterday' })],
    ['xpLost null', 'weeks', (w) => ({ ...w, xpLost: null })],
    ['broken Level change', 'weeks', (w) => ({ ...w, levelChanges: [{}] })],
    ['Habit week without days done', 'weeks', (w) => ({ ...w, habits: [{ ...w.habits[0], daysDone: undefined }] })],
  ])('%s', (_, kind, edit) => {
    expect(importBackup(broken(kind, edit))).toEqual({ ok: false, error: 'This backup is damaged or incomplete.' });
  });

  describe('the link rules across records', () => {
    const readGoal = goals[1]; // open, fed by the active Read Habit
    const withGoals = (changed: Goal[]) => exportBackup({ ...state, goals: [...goals, ...changed] }, { now: MON });

    test('a Habit feeding two open Goals is refused', () => {
      expect(importBackup(withGoals([{ ...readGoal, id: 'g-read-2' }]))).toEqual({ ok: false, error: 'This backup is damaged or incomplete.' });
    });

    test('an open Goal fed by a removed Habit is refused', () => {
      expect(importBackup(withGoals([{ ...readGoal, id: 'g-old', habitId: 'h-old' }]))).toEqual({
        ok: false,
        error: 'This backup is damaged or incomplete.',
      });
    });

    test('a finished Goal keeps its link even to a removed Habit or one feeding a newer Goal', () => {
      const finished = { ...readGoal, finishedAt: MON + 864e5, completionBonusXp: 240 };
      const changed = [
        { ...finished, id: 'g-old', habitId: 'h-old' },
        { ...finished, id: 'g-read-before' },
      ];

      expect(importBackup(withGoals(changed))).toEqual({ ok: true, state: { ...state, goals: [...goals, ...changed] } });
    });
  });

  test('a backup made before weeks were keyed by date still imports, with its weeks converted', () => {
    const old = broken('weeks', ({ week, ...w }) => ({ ...w, weekStart: new Date(2026, 10, 30).getTime() }));

    const result = importBackup(old);

    expect(result.ok && result.state.weeks[0].week).toBe('2026-11-30');
    expect(result.ok && 'weekStart' in result.state.weeks[0]).toBe(false);
  });
});

test('a backup made before Measures still imports, with pages Habits converted to Timed and the old Minimum dropped', () => {
  const parsed = JSON.parse(exportBackup(state, { now: MON }));
  const { measure: _, ...rest } = parsed.data.habits[0];
  parsed.data.habits[0] = { ...rest, unit: 'pages', xpPerUnit: 2, sessionAmount: 15, minimumAmount: 1 };

  const result = importBackup(JSON.stringify(parsed));

  expect(result.ok && result.state.habits[0]).toEqual({ ...read, measure: 'timed', sessionAmount: 30 });
  expect(result.ok && 'minimumAmount' in result.state.habits[0]).toBe(false);
});

test('a backup whose active Habits share a name still imports (older versions allowed it)', () => {
  const parsed = JSON.parse(exportBackup(state, { now: MON }));
  parsed.data.habits[1].archived = false;
  parsed.data.habits[1].name = 'Read';

  expect(importBackup(JSON.stringify(parsed)).ok).toBe(true);
});
