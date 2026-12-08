import {
  evaluateWeeks,
  markSeen,
  unseenWeeks,
  habitFromTemplate,
  levelOf,
  logActivity,
  starterStats,
  STAT_IDS,
  TEMPLATES,
  overallXp,
  type Activity,
  type GameState,
  type Goal,
  type Habit,
  type Millis,
  type Stat,
} from '.';

// Week 1: Mon 30 Nov – Sun 6 Dec 2026. Week 2: Mon 7 – Sun 13 Dec. Week 3: Mon 14 – Sun 20 Dec. Local time.
const at = (day: number, hour: number, minute = 0): Millis => new Date(2026, 11, day, hour, minute).getTime();
const WEEK_1 = new Date(2026, 10, 30).getTime();

let ids = 0;
const newId = () => `week-${++ids}`;

const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: WEEK_1 - 1 });
// 3×/week, 30-minute session at 1 XP/min: a full session is 30 XP, so each charged Miss costs 10.
const run: Habit = {
  ...read,
  id: 'h-run',
  name: 'Run',
  weeklyTarget: 3,
  sessionAmount: 30,
  stats: [
    { statId: STAT_IDS.fitness, percent: 70 },
    { statId: STAT_IDS.wellbeing, percent: 30 },
  ],
};

function withXp(xp: Partial<Record<keyof typeof STAT_IDS, number>>): Stat[] {
  return starterStats(WEEK_1 - 1).map((s) => {
    const key = (Object.keys(STAT_IDS) as (keyof typeof STAT_IDS)[]).find((k) => STAT_IDS[k] === s.id)!;
    return { ...s, xp: xp[key] ?? 0 };
  });
}

function done(habit: Habit, occurredAt: Millis, id = `a-${occurredAt}`): Activity {
  return logActivity(habit, { stats: withXp({}), activities: [], goals: [] }, { id, amount: 30, occurredAt, now: occurredAt }).activity;
}

// 1 minute: 1 XP, all to Fitness (70/30 largest remainder).
const oneMinute = (habit: Habit, occurredAt: Millis) =>
  logActivity(habit, { stats: withXp({}), activities: [], goals: [] }, { id: `m-${occurredAt}`, amount: 1, occurredAt, now: occurredAt }).activity;

// Read and Run were created the Sunday before Week 1, and that creation week is already evaluated.
function game(state: Partial<GameState>): GameState {
  const evaluated = { id: 'week-0', updatedAt: WEEK_1, week: '2026-11-23', habits: [], xpLost: {}, levelChanges: [] };
  return { stats: withXp({}), habits: [], activities: [], weeks: [evaluated], goals: [], rewards: [], ...state };
}

const xpOf = (stats: Stat[]) => Object.fromEntries(stats.map((s) => [s.id, s.xp]));

describe('when a week ends, Misses pull down Stats', () => {
  test('3×/week Run, one Activity → 2 Misses, 1 forgiven, 1 charges ⅓ of a session split 70/30, Fitness ends the week from Level 6 to 5', () => {
    // Fitness 1003 on Monday (Level 6), +1 from a 1-minute Run → 1004, −7 for the Miss → 997 (Level 5).
    const state = game({ stats: withXp({ fitness: 1004 }), habits: [run], activities: [oneMinute(run, at(2, 7))] });
    expect(levelOf(1003).level).toBe(6);

    const { weeks, stats } = evaluateWeeks(state, { now: at(7, 9), newId });

    expect(weeks).toHaveLength(1);
    expect(weeks[0]).toMatchObject({
      week: '2026-11-30',
      updatedAt: at(7, 9),
      habits: [
        {
          habitId: 'h-run',
          weeklyTarget: 3,
          daysDone: 1,
          misses: 2,
          forgiven: 1,
          charged: 1,
          xpLost: { [STAT_IDS.fitness]: 7, [STAT_IDS.wellbeing]: 3 },
        },
      ],
      xpLost: { [STAT_IDS.fitness]: 7 },
      levelChanges: [
        { statId: STAT_IDS.fitness, from: 6, to: 5 },
        { statId: null, from: 6, to: 5 },
      ],
    });
    expect(xpOf(stats)).toEqual({ [STAT_IDS.fitness]: 997 });
  });

  test('a single Miss is forgiven and costs nothing', () => {
    const activities = [done(run, at(1, 7)), done(run, at(3, 7))];

    const { weeks, stats } = evaluateWeeks(game({ stats: withXp({ fitness: 500 }), habits: [run], activities }), {
      now: at(7, 9),
      newId,
    });

    expect(weeks[0].habits[0]).toMatchObject({ daysDone: 2, misses: 1, forgiven: 1, charged: 0, xpLost: {} });
    expect(weeks[0].xpLost).toEqual({});
    expect(stats).toEqual([]);
  });

  test('meeting the Weekly target means no Misses', () => {
    const activities = [done(run, at(1, 7)), done(run, at(3, 7)), done(run, at(6, 7))];

    const { weeks, stats } = evaluateWeeks(game({ habits: [run], activities }), { now: at(7, 9), newId });

    expect(weeks[0].habits[0]).toMatchObject({ daysDone: 3, misses: 0, forgiven: 0, charged: 0 });
    expect(stats).toEqual([]);
  });

  test('three Runs on one day count once: 2 Misses, 1 charged', () => {
    const activities = [done(run, at(2, 7), 'a1'), done(run, at(2, 12), 'a2'), done(run, at(2, 20), 'a3')];

    const { weeks } = evaluateWeeks(game({ stats: withXp({ fitness: 500 }), habits: [run], activities }), {
      now: at(7, 9),
      newId,
    });

    expect(weeks[0].habits[0]).toMatchObject({ daysDone: 1, misses: 2, charged: 1 });
  });

  test('an empty week of a 7×/week Read charges 6 Misses: 60 Knowledge XP', () => {
    const daily = { ...read, weeklyTarget: 7 };

    const { weeks, stats } = evaluateWeeks(game({ stats: withXp({ knowledge: 300 }), habits: [daily] }), {
      now: at(7, 9),
      newId,
    });

    expect(weeks[0].habits[0]).toMatchObject({ misses: 7, forgiven: 1, charged: 6 });
    expect(xpOf(stats)).toEqual({ [STAT_IDS.knowledge]: 240 });
  });

  test('Stat XP never goes below 0, and the summary shows only what was really lost', () => {
    const { weeks, stats } = evaluateWeeks(game({ stats: withXp({ fitness: 4, wellbeing: 1 }), habits: [run] }), {
      now: at(7, 9),
      newId,
    });

    // 3 Misses, 2 charged: 20 XP → 14 Fitness, 6 Wellbeing asked for.
    expect(weeks[0].habits[0].xpLost).toEqual({ [STAT_IDS.fitness]: 14, [STAT_IDS.wellbeing]: 6 });
    expect(weeks[0].xpLost).toEqual({ [STAT_IDS.fitness]: 4, [STAT_IDS.wellbeing]: 1 });
    expect(xpOf(stats)).toEqual({ [STAT_IDS.fitness]: 0, [STAT_IDS.wellbeing]: 0 });
  });
});

describe('Habits that cause no Misses', () => {
  test('a Habit created mid-week has no Misses that week, only its progress', () => {
    const fresh = { ...run, createdAt: at(2, 18) };

    const { weeks, stats } = evaluateWeeks(game({ stats: withXp({ fitness: 500 }), habits: [fresh] }), {
      now: at(7, 9),
      newId,
    });

    expect(weeks).toHaveLength(1);
    expect(weeks[0].habits).toEqual([
      { habitId: 'h-run', weeklyTarget: 3, daysDone: 0, misses: 0, forgiven: 0, charged: 0, xpLost: {} },
    ]);
    expect(stats).toEqual([]);
  });

  test('a Habit created on Monday 00:00 is also exempt that week, but not the next', () => {
    const fresh = { ...run, createdAt: WEEK_1 };

    const { weeks } = evaluateWeeks(game({ stats: withXp({ fitness: 500 }), habits: [fresh] }), {
      now: at(14, 9),
      newId,
    });

    expect(weeks.map((w) => w.habits[0].misses)).toEqual([0, 3]);
  });

  test('an archived Habit causes no Misses and is left out of the summary', () => {
    const archived = { ...run, archived: true };

    const stats500 = withXp({ fitness: 500, knowledge: 500 });
    const { weeks, stats } = evaluateWeeks(game({ stats: stats500, habits: [archived, read] }), {
      now: at(7, 9),
      newId,
    });

    expect(weeks[0].habits.map((h) => h.habitId)).toEqual(['h-read']);
    expect(stats.map((s) => s.id)).toEqual([STAT_IDS.knowledge]);
  });

  test('a Habit created after a week ended is not part of that week', () => {
    const later = { ...run, id: 'h-later', createdAt: at(9, 12) };

    const { weeks } = evaluateWeeks(game({ habits: [read, later] }), { now: at(14, 9), newId });

    expect(weeks.map((w) => w.habits.map((h) => h.habitId))).toEqual([['h-read'], ['h-read', 'h-later']]);
  });
});

describe('catching up and evaluating each week exactly once', () => {
  test('three weeks away are evaluated in order, each from where the last left Stats', () => {
    // Fitness 260 (Level 3) on the first Monday; the Week 2 Run earns 21. Empty weeks: 2 charged, 14 Fitness lost.
    const state = game({ stats: withXp({ fitness: 281 }), habits: [run], activities: [done(run, at(8, 7))] });

    const { weeks, stats } = evaluateWeeks(state, { now: at(21, 9), newId });

    expect(weeks.map((w) => w.week)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14']);
    expect(weeks.map((w) => w.habits[0].charged)).toEqual([2, 1, 2]);
    expect(weeks.map((w) => w.xpLost[STAT_IDS.fitness])).toEqual([14, 7, 14]);
    // Monday → Sunday: 260 → 246 (Level 2), 246 → 260 with the Run (Level 3), 260 → 246.
    const drop = [
      { statId: STAT_IDS.fitness, from: 3, to: 2 },
      { statId: null, from: 3, to: 2 },
    ];
    const gain = drop.map((c) => ({ ...c, from: 2, to: 3 }));
    expect(weeks.map((w) => w.levelChanges)).toEqual([drop, gain, drop]);
    expect(new Set(weeks.map((w) => w.id)).size).toBe(3);
    expect(xpOf(stats)).toEqual({ [STAT_IDS.fitness]: 246 });
  });

  test('evaluating again after saving the result charges nothing more', () => {
    const state = game({ stats: withXp({ fitness: 500 }), habits: [run] });
    const first = evaluateWeeks(state, { now: at(14, 9), newId });
    const saved = {
      ...state,
      weeks: [...state.weeks, ...first.weeks],
      stats: state.stats.map((s) => first.stats.find((c) => c.id === s.id) ?? s),
    };

    expect(evaluateWeeks(saved, { now: at(14, 9), newId })).toEqual({ weeks: [], stats: [] });
    expect(evaluateWeeks(saved, { now: at(20, 23, 59), newId })).toEqual({ weeks: [], stats: [] });
  });

  test('a week already evaluated is skipped while a later one is caught up', () => {
    const state = game({ stats: withXp({ fitness: 500 }), habits: [run] });
    const first = evaluateWeeks(state, { now: at(7, 9), newId });

    const { weeks } = evaluateWeeks({ ...state, weeks: [...state.weeks, ...first.weeks] }, { now: at(14, 9), newId });

    expect(weeks.map((w) => w.week)).toEqual(['2026-12-07']);
  });

  test('the week is not over on Sunday 23:59 and is evaluated from Monday 00:00', () => {
    const state = game({ stats: withXp({ fitness: 500 }), habits: [run] });

    expect(evaluateWeeks(state, { now: at(6, 23, 59), newId }).weeks).toEqual([]);
    expect(evaluateWeeks(state, { now: at(7, 0), newId }).weeks.map((w) => w.week)).toEqual(['2026-11-30']);
  });

  test('a Run on Sunday 23:59 counts for the week ending, one on Monday 00:00 for the next', () => {
    const activities = [done(run, at(6, 23, 59)), done(run, at(7, 0))];

    const { weeks } = evaluateWeeks(game({ habits: [run], activities }), { now: at(14, 9), newId });

    expect(weeks.map((w) => w.habits[0].daysDone)).toEqual([1, 1]);
  });

  test('with no Habits there is nothing to evaluate', () => {
    expect(evaluateWeeks(game({}), { now: at(14, 9), newId })).toEqual({ weeks: [], stats: [] });
  });
});

describe('Monday summary shows each evaluated week once', () => {
  test('two weeks ended while away: both are pending together, oldest first, with all four kinds of data; once marked seen, none are pending', () => {
    const state = game({ stats: withXp({ fitness: 1004 }), habits: [run], activities: [oneMinute(run, at(2, 7))] });
    const { weeks } = evaluateWeeks(state, { now: at(15, 9), newId });
    const saved = [...state.weeks.map((w) => ({ ...w, seenAt: WEEK_1 })), ...weeks];

    const pending = unseenWeeks(saved);
    expect(pending.map((w) => w.week)).toEqual(['2026-11-30', '2026-12-07']);
    expect(pending[0]).toMatchObject({
      habits: [{ habitId: 'h-run', weeklyTarget: 3, daysDone: 1, forgiven: 1, charged: 1 }],
      xpLost: { [STAT_IDS.fitness]: 7 },
      levelChanges: [{ statId: STAT_IDS.fitness, from: 6, to: 5 }, { statId: null }],
    });

    const seen = markSeen(pending, at(15, 9));
    expect(seen.map((w) => w.seenAt)).toEqual([at(15, 9), at(15, 9)]);
    const after = saved.map((w) => seen.find((s) => s.id === w.id) ?? w);
    expect(unseenWeeks(after)).toEqual([]);
  });
});

describe('weeks are identified by their local date, so a time-zone change never charges a week again', () => {
  test('a week recorded on a phone one hour off (other time zone) is not evaluated again', () => {
    const state = game({ stats: withXp({ fitness: 500 }), habits: [run] });
    expect(evaluateWeeks(state, { now: at(7, 9), newId }).weeks[0].week).toBe('2026-11-30');
    // Recorded on a phone in another zone: its Monday 00:00 was a different instant, but the same local date.
    const recordedElsewhere = { id: 'w', updatedAt: 0, week: '2026-11-30', habits: [], xpLost: {}, levelChanges: [] };

    expect(evaluateWeeks({ ...state, weeks: [...state.weeks, recordedElsewhere] }, { now: at(7, 9), newId }).weeks).toEqual([]);
  });
});

describe('the Monday summary shows Levels gained and lost over the week', () => {
  test('Runs during the week lift Fitness from Level 1 to 2; the Miss charge after does not undo it', () => {
    // Fitness 90 on Monday; one Run (+21 Fitness, +9 Wellbeing) → 111; 1 charged Miss −7 → 104, still Level 2.
    const state = game({ stats: withXp({ fitness: 111, wellbeing: 9 }), habits: [run], activities: [done(run, at(2, 7))] });

    const { weeks } = evaluateWeeks(state, { now: at(7, 9), newId });

    expect(weeks[0].levelChanges).toEqual([
      { statId: STAT_IDS.fitness, from: 1, to: 2 },
      { statId: null, from: 1, to: 2 },
    ]);
  });
});

describe('a change made after the week ended does not rewrite it (the store evaluates before every save)', () => {
  test('archiving Run on Monday still charges last week, because the week is evaluated before the archive is applied', () => {
    const state = game({ stats: withXp({ fitness: 500 }), habits: [run] });

    const due = evaluateWeeks(state, { now: at(7, 9), newId });
    const archived = { ...state, weeks: [...state.weeks, ...due.weeks], habits: [{ ...run, archived: true }] };

    expect(due.weeks[0].habits.map((h) => h.habitId)).toEqual(['h-run']);
    expect(xpOf(due.stats)).toEqual({ [STAT_IDS.fitness]: 486 });
    expect(evaluateWeeks(archived, { now: at(7, 9), newId }).weeks).toEqual([]);
  });
});

describe('Goals and Misses', () => {
  // A standalone Goal's 30-minute guitar session: Creativity XP and a Goal bonus, but no Habit.
  const guitar = (occurredAt: Millis, goalBonusXp = 6): Activity => ({
    id: `g-${occurredAt}`,
    updatedAt: occurredAt,
    habitId: null,
    goalId: 'g-guitar',
    amount: 30,
    occurredAt,
    xp: { [STAT_IDS.creativity]: 30 },
    goalBonusXp,
  });
  const finished5k: Goal = {
    id: 'g-5k',
    updatedAt: WEEK_1 - 1,
    name: 'Sign up for a 5k',
    measure: 'action',
    targetMinutes: null,
    deadline: null,
    habitId: null,
    stats: [{ statId: STAT_IDS.fitness, percent: 100 }],
    createdAt: WEEK_1 - 1,
    finishedAt: WEEK_1 - 1,
    removed: false,
    completionBonusXp: 450,
  };

  test("an Activity without a Habit never counts toward any Habit's Weekly target or Misses", () => {
    const activities = [done(run, at(1, 7)), guitar(at(2, 7)), guitar(at(3, 7)), guitar(at(4, 7))];

    const { weeks } = evaluateWeeks(game({ stats: withXp({ fitness: 500 }), habits: [run], activities }), {
      now: at(7, 9),
      newId,
    });

    expect(weeks[0].habits).toEqual([
      expect.objectContaining({ habitId: 'h-run', daysDone: 1, misses: 2, charged: 1 }),
    ]);
  });

  test('a Miss lowers Stat XP but never Goal bonus XP, and the overall Level can still drop', () => {
    // Monday: 1003 Fitness + 250 Creativity + 500 bonus (450 completion, 50 from an earlier session) = 1753, Level 8.
    // A 1-minute Run → 1754; the Miss charges 7 Fitness → 1747, Level 7. The 500 bonus stays.
    const state = game({
      stats: withXp({ fitness: 1004, creativity: 250 }),
      habits: [run],
      activities: [guitar(WEEK_1 - 2, 50), oneMinute(run, at(2, 7))],
      goals: [finished5k],
    });

    const { weeks, stats } = evaluateWeeks(state, { now: at(7, 9), newId });
    const after = { ...state, stats: state.stats.map((s) => stats.find((c) => c.id === s.id) ?? s) };

    expect(xpOf(stats)).toEqual({ [STAT_IDS.fitness]: 997 });
    expect(overallXp(after)).toBe(1747);
    expect(weeks[0].levelChanges).toEqual([
      { statId: STAT_IDS.fitness, from: 6, to: 5 },
      { statId: null, from: 8, to: 7 },
    ]);
  });

  test("Goal bonus XP earned during the week shows in the summary's overall Level change", () => {
    // Monday 60 Creativity (Level 1); a session during the week: +30 → 90 and +10 bonus → overall 100, Level 2.
    // Read (1×/week, not done) only has a forgiven Miss.
    const state = game({ stats: withXp({ creativity: 90 }), habits: [{ ...read, weeklyTarget: 1 }], activities: [guitar(at(2, 7), 10)] });

    const { weeks, stats } = evaluateWeeks(state, { now: at(7, 9), newId });

    expect(stats).toEqual([]);
    expect(weeks[0].levelChanges).toContainEqual({ statId: null, from: 1, to: 2 });
  });
});
