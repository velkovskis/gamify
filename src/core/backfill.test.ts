import {
  backfillDays,
  deleteActivity,
  editActivity,
  evaluateWeeks,
  habitFromTemplate,
  logActivity,
  logPastActivity,
  starterStats,
  STAT_IDS,
  TIMER_BONUS_XP,
  TEMPLATES,
  type Activity,
  type EvaluatedWeek,
  type GameState,
  type Habit,
  type Stat,
} from '.';

// Tuesday 8 Dec 2026, 18:30 local.
const NOW = new Date(2026, 11, 8, 18, 30).getTime();
const at = (day: number, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute).getTime();

const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: at(1) });
const stats = starterStats(at(1));

/** Logs an Activity the normal way and returns the Stats after it, as the app would hold them. */
function logged(habit: Habit, amount: number, occurredAt: number, timed = false): { activity: Activity; stats: Stat[] } {
  const result = logActivity(habit, stats, { id: 'a1', amount, occurredAt, now: occurredAt, timed });
  return { activity: result.activity, stats: stats.map((s) => result.stats.find((c) => c.id === s.id) ?? s) };
}

const xpOf = (list: Stat[]) => Object.fromEntries(list.map((s) => [s.id, s.xp]));
const merge = (list: Stat[], changed: Stat[]) => list.map((s) => changed.find((c) => c.id === s.id) ?? s);
const stateOf = (list: Stat[], activities: Activity[] = []): GameState => ({ stats: list, habits: [read], activities, weeks: [] });

test('manual entry offers today, yesterday and the day before, nothing else', () => {
  expect(backfillDays(NOW)).toEqual([at(8), at(7), at(6)]);
});

describe('adding an Activity by hand', () => {
  test('20 minutes of Read for the day before yesterday earns 20 Knowledge XP, dated that day', () => {
    const { activity, stats: changed } = logPastActivity(read, stateOf(stats), {
      id: 'a1',
      amount: 20,
      occurredAt: at(6),
      now: NOW,
    });

    expect(activity).toMatchObject({ habitId: 'h-read', amount: 20, occurredAt: at(6), timed: false });
    expect(activity.xp).toEqual({ [STAT_IDS.knowledge]: 20 });
    expect(changed.map((s) => [s.id, s.xp])).toEqual([[STAT_IDS.knowledge, 20]]);
  });

  test.each([
    ['3 days back at 23:59', at(5, 23, 59)],
    ['a week back', at(1, 12)],
    ['tomorrow', at(9)],
  ])('is refused for %s', (_, occurredAt) => {
    expect(() => logPastActivity(read, stateOf(stats), { id: 'a1', amount: 20, occurredAt, now: NOW })).toThrow(
      /last 2 days/,
    );
  });

  test('just after midnight, the window still reaches back to the start of the day before yesterday', () => {
    const justAfterMidnight = at(8, 0, 1);

    expect(() =>
      logPastActivity(read, stateOf(stats), { id: 'a1', amount: 1, occurredAt: at(6), now: justAfterMidnight }),
    ).not.toThrow();
    expect(() =>
      logPastActivity(read, stateOf(stats), { id: 'a1', amount: 1, occurredAt: at(5, 23, 59), now: justAfterMidnight }),
    ).toThrow();
  });
});

describe('editing an Activity', () => {
  test('cutting yesterday’s 30 minutes of Read to 10 takes 20 XP back off Knowledge', () => {
    const before = logged(read, 30, at(7, 20));

    const { activity, stats: changed } = editActivity(before.activity, read, stateOf(before.stats, [before.activity]), {
      amount: 10,
      occurredAt: at(7, 20),
      now: NOW,
    });

    expect(activity).toMatchObject({ id: 'a1', amount: 10, updatedAt: NOW, xp: { [STAT_IDS.knowledge]: 10 } });
    expect(xpOf(changed)).toEqual({ [STAT_IDS.knowledge]: 10 });
  });

  test('a timer session keeps its start bonus when its minutes are corrected', () => {
    const before = logged(read, 50, at(8, 9), true);

    const { activity, stats: changed } = editActivity(before.activity, read, stateOf(before.stats, [before.activity]), {
      amount: 40,
      occurredAt: at(8, 9),
      now: NOW,
    });

    expect(activity.xp).toEqual({ [STAT_IDS.knowledge]: 40 + TIMER_BONUS_XP });
    expect(xpOf(changed)).toEqual({ [STAT_IDS.knowledge]: 40 + TIMER_BONUS_XP });
  });

  test('a 70/30 Habit recalculates both Stats (40 → 20 minutes: Fitness 28 → 14, Wellbeing 12 → 6)', () => {
    const run: Habit = {
      ...read,
      stats: [
        { statId: STAT_IDS.fitness, percent: 70 },
        { statId: STAT_IDS.wellbeing, percent: 30 },
      ],
    };
    const before = logged(run, 40, at(6, 7));

    const { stats: changed } = editActivity(before.activity, run, stateOf(before.stats, [before.activity]), {
      amount: 20,
      occurredAt: at(6, 7),
      now: NOW,
    });

    expect(xpOf(changed)).toEqual({ [STAT_IDS.fitness]: 14, [STAT_IDS.wellbeing]: 6 });
  });

  test('moving an entry to another day inside the window re-dates it', () => {
    const before = logged(read, 30, at(8, 9));

    const { activity } = editActivity(before.activity, read, stateOf(before.stats, [before.activity]), { amount: 30, occurredAt: at(6), now: NOW });

    expect(activity.occurredAt).toBe(at(6));
  });

  test('an Activity from 3 days back can no longer be edited', () => {
    const old = logged(read, 30, at(5, 23, 59));

    expect(() =>
      editActivity(old.activity, read, stateOf(old.stats, [old.activity]), { amount: 10, occurredAt: at(5, 23, 59), now: NOW }),
    ).toThrow(/last 2 days/);
  });

  test('an Activity can’t be moved out of the window', () => {
    const before = logged(read, 30, at(6));

    expect(() =>
      editActivity(before.activity, read, stateOf(before.stats, [before.activity]), { amount: 30, occurredAt: at(5, 12), now: NOW }),
    ).toThrow(/last 2 days/);
  });
});

describe('deleting an Activity', () => {
  test('deleting yesterday’s 40 minutes of a 70/30 Habit takes back exactly what it earned', () => {
    const run: Habit = {
      ...read,
      stats: [
        { statId: STAT_IDS.fitness, percent: 70 },
        { statId: STAT_IDS.wellbeing, percent: 30 },
      ],
    };
    const { activity } = logged(run, 40, at(7, 18));
    const earlier = stats.map((s) => ({ ...s, xp: 100 }));
    const after = earlier.map((s) => ({ ...s, xp: s.xp + (activity.xp[s.id] ?? 0) }));

    expect(xpOf(deleteActivity(activity, stateOf(after, [activity]), NOW).stats)).toEqual({ [STAT_IDS.fitness]: 100, [STAT_IDS.wellbeing]: 100 });
  });

  test('a Stat that has since lost XP to Misses stops at 0', () => {
    const { activity } = logged(read, 30, at(7, 18));
    const afterMisses = stats.map((s) => ({ ...s, xp: 10 }));

    expect(xpOf(deleteActivity(activity, stateOf(afterMisses, [activity]), NOW).stats)).toEqual({ [STAT_IDS.knowledge]: 0 });
  });

  test('an Activity from 3 days back can no longer be deleted', () => {
    const old = logged(read, 30, at(5, 23, 59));

    expect(() => deleteActivity(old.activity, stateOf(old.stats, [old.activity]), NOW)).toThrow(/last 2 days/);
  });

  test('the day before yesterday at 00:00 is still deletable', () => {
    const edge = logged(read, 30, at(6));

    expect(xpOf(deleteActivity(edge.activity, stateOf(edge.stats, [edge.activity]), NOW).stats)).toEqual({ [STAT_IDS.knowledge]: 0 });
  });
});

describe('fixing a day in a week already evaluated corrects its Misses', () => {
  // Read since 20 Nov: 3×/week, a Miss beyond the forgiven one costs 10 Knowledge. Both empty weeks (23 Nov, 30 Nov)
  // were evaluated on Monday 7 Dec: 2 charged each, Knowledge 100 → 60.
  const old: Habit = { ...read, createdAt: new Date(2026, 10, 20).getTime() };
  const start: GameState = {
    stats: stats.map((s) => (s.id === STAT_IDS.knowledge ? { ...s, xp: 100 } : s)),
    habits: [old],
    activities: [],
    weeks: [],
  };
  const evaluated = evaluateWeeks(start, { now: at(7, 9), newId: () => `w-${Math.random()}` });
  const game: GameState = { ...start, weeks: evaluated.weeks, stats: merge(start.stats, evaluated.stats) };
  const lastWeek = (weeks: EvaluatedWeek[]) => weeks.find((w) => w.week === '2026-11-30')!;

  test('a forgotten Sunday added on Tuesday earns its XP and refunds one charged Miss', () => {
    expect(xpOf(game.stats)[STAT_IDS.knowledge]).toBe(60);

    const { stats: changed, weeks } = logPastActivity(old, game, { id: 'a1', amount: 20, occurredAt: at(6, 10), now: NOW });

    // +20 for the Activity, +10 back: 2 Misses now, 1 forgiven, 1 charged.
    expect(xpOf(changed)).toEqual({ [STAT_IDS.knowledge]: 90 });
    expect(weeks).toHaveLength(1);
    expect(lastWeek(weeks)).toMatchObject({
      updatedAt: NOW,
      habits: [{ habitId: 'h-read', daysDone: 1, misses: 2, forgiven: 1, charged: 1, xpLost: { [STAT_IDS.knowledge]: 10 } }],
      xpLost: { [STAT_IDS.knowledge]: 10 },
    });
  });

  test('deleting that Sunday again charges the Miss again', () => {
    const added = logPastActivity(old, game, { id: 'a1', amount: 20, occurredAt: at(6, 10), now: NOW });
    const after: GameState = {
      ...game,
      activities: [added.activity],
      stats: merge(game.stats, added.stats),
      weeks: game.weeks.map((w) => added.weeks.find((c) => c.id === w.id) ?? w),
    };

    const { stats: changed, weeks } = deleteActivity(added.activity, after, NOW);

    expect(xpOf(changed)).toEqual({ [STAT_IDS.knowledge]: 60 });
    expect(lastWeek(weeks).habits[0]).toMatchObject({ daysDone: 0, charged: 2, xpLost: { [STAT_IDS.knowledge]: 20 } });
    expect(lastWeek(weeks).xpLost).toEqual({ [STAT_IDS.knowledge]: 20 });
  });

  test('an entry for this week, not evaluated yet, changes no week', () => {
    expect(logPastActivity(old, game, { id: 'a1', amount: 20, occurredAt: at(7, 10), now: NOW }).weeks).toEqual([]);
  });

  test('a refund never gives back more than the Miss charge really took (it stopped at 0)', () => {
    const broke = { ...game, stats: game.stats.map((s) => ({ ...s, xp: 0 })) };
    const floored = { ...broke, weeks: broke.weeks.map((w) => ({ ...w, xpLost: { [STAT_IDS.knowledge]: 5 } })) };

    const { stats: changed, weeks } = logPastActivity(old, floored, { id: 'a1', amount: 20, occurredAt: at(6, 10), now: NOW });

    expect(xpOf(changed)).toEqual({ [STAT_IDS.knowledge]: 25 });
    expect(lastWeek(weeks).xpLost).toEqual({});
  });
});
