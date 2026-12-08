import {
  daysDone,
  deadlineLabel,
  evenShares,
  goalProgress,
  habitFromTemplate,
  logActivity,
  overallXp,
  starterStats,
  STAT_IDS,
  TEMPLATES,
  validateGoal,
  type Activity,
  type Goal,
  type Millis,
} from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime(); // Tue 8 Dec 2026
const stats = starterStats(NOW - 1000);

/** "Learn Spanish 10 hours": a standalone Timed Goal feeding Knowledge. */
const spanish: Goal = {
  id: 'g-spanish',
  updatedAt: NOW - 1000,
  name: 'Learn Spanish',
  measure: 'timed',
  targetMinutes: 600,
  deadline: null,
  habitId: null,
  stats: evenShares([STAT_IDS.knowledge]),
  createdAt: NOW - 1000,
  finishedAt: null,
  removed: false,
  completionBonusXp: 0,
};
/** A 1-hour Goal with 50 minutes already done. */
const almost: Goal = { ...spanish, id: 'g-almost', targetMinutes: 60 };
const fiftyMinutes: Activity = {
  id: 'a-50',
  updatedAt: NOW - 1000,
  habitId: null,
  goalId: almost.id,
  amount: 50,
  occurredAt: NOW - 1000,
  xp: { [STAT_IDS.knowledge]: 50 },
  goalBonusXp: 10,
};

const session = (goal: Goal, amount: number, activities: Activity[] = [], timed = true) =>
  logActivity(goal, { stats, activities, goals: [goal] }, { id: 'a-new', amount, occurredAt: NOW, now: NOW, timed });

describe('a Goal can only be saved when it makes sense', () => {
  test('a named Timed Goal with a target and one Stat is valid', () => {
    expect(validateGoal(spanish)).toEqual([]);
  });

  test('the name is required', () => {
    expect(validateGoal({ ...spanish, name: '  ' })).toEqual(['Give the Goal a name']);
  });

  test.each([0, -2, NaN])('a target of %p minutes is refused', (targetMinutes) => {
    expect(validateGoal({ ...spanish, targetMinutes })).toEqual(['Target must be a positive number of hours']);
  });

  test('a standalone Goal needs 1 or 2 Stats', () => {
    const msg = ['Pick 1 or 2 Stats'];
    expect(validateGoal({ ...spanish, stats: [] })).toEqual(msg);
    expect(validateGoal({ ...spanish, stats: evenShares([STAT_IDS.knowledge, STAT_IDS.social]) })).toEqual([]);
    expect(
      validateGoal({ ...spanish, stats: evenShares([STAT_IDS.knowledge, STAT_IDS.social, STAT_IDS.fitness]) }),
    ).toEqual(msg);
  });

  test('a deadline must be a real date', () => {
    expect(validateGoal({ ...spanish, deadline: '2027-03-01' })).toEqual([]);
    expect(validateGoal({ ...spanish, deadline: '2027-02-30' })).toEqual(['Deadline must be a date like 2027-03-01']);
    expect(validateGoal({ ...spanish, deadline: 'March' })).toEqual(['Deadline must be a date like 2027-03-01']);
  });
});

describe('a session on a standalone Timed Goal', () => {
  test('30 timed minutes on a Knowledge Goal give 35 Knowledge XP and 7 bonus XP', () => {
    const logged = session(spanish, 30);

    expect(logged.activity).toMatchObject({ habitId: null, goalId: spanish.id, amount: 30, goalBonusXp: 7 });
    expect(logged.activity.xp).toEqual({ [STAT_IDS.knowledge]: 35 });
    expect(logged.stats.map((s) => [s.id, s.xp])).toEqual([[STAT_IDS.knowledge, 35]]);
    expect(logged.goalBonusXp).toBe(7);
    expect(logged.finishedGoal).toBeNull();
  });

  test('the bonus counts toward the overall Level only: 35 Stat XP + 7 = 42 overall', () => {
    const logged = session(spanish, 30);
    const after = { stats: logged.stats, activities: [logged.activity], goals: [spanish] };

    expect(overallXp(after)).toBe(42);
  });

  test('progress is the minutes of the Activities carrying the Goal', () => {
    const other: Activity = { ...fiftyMinutes, id: 'a-other', goalId: 'g-other' };

    expect(goalProgress(almost, [fiftyMinutes, other])).toBe(50);
    expect(goalProgress(spanish, [fiftyMinutes, other])).toBe(0);
  });
});

describe('a Goal finishes when its target is reached', () => {
  test('one minute short it stays open', () => {
    expect(session(almost, 9, [fiftyMinutes]).finishedGoal).toBeNull();
  });

  test('on the exact minute it finishes with 20% of the target XP as completion bonus, once', () => {
    const logged = session(almost, 10, [fiftyMinutes]);

    expect(logged.finishedGoal).toMatchObject({ id: almost.id, finishedAt: NOW, completionBonusXp: 12, updatedAt: NOW });
    // 50 + 15 Knowledge, bonuses 10 + 3 per Activity, 12 for finishing.
    const after = { stats: logged.stats, activities: [fiftyMinutes, logged.activity], goals: [logged.finishedGoal!] };
    expect(overallXp(after) - logged.stats[0].xp).toBe(10 + 3 + 12);
  });

  test('overshooting the target still awards the bonus of the target only', () => {
    expect(session(almost, 90, [fiftyMinutes]).finishedGoal?.completionBonusXp).toBe(12);
  });

  test('a finished Goal refuses further Activities', () => {
    const finished = session(almost, 10, [fiftyMinutes]).finishedGoal!;

    expect(() => session(finished, 5)).toThrow('This Goal is finished');
  });

  test('a removed Goal refuses Activities too', () => {
    expect(() => session({ ...spanish, removed: true }, 5)).toThrow('This Goal was removed');
  });
});

describe('an Action Goal: one Done finishes it', () => {
  const signUp: Goal = {
    ...spanish,
    id: 'g-5k',
    name: 'Sign up for a 5K',
    measure: 'action',
    targetMinutes: null,
    stats: evenShares([STAT_IDS.fitness, STAT_IDS.social]),
  };
  const done = (goal: Goal) => session(goal, 1, [], false);

  test('it needs a name and 1–2 Stats, but no target', () => {
    expect(validateGoal(signUp)).toEqual([]);
    expect(validateGoal({ ...signUp, name: '' })).toEqual(['Give the Goal a name']);
    expect(validateGoal({ ...signUp, stats: [] })).toEqual(['Pick 1 or 2 Stats']);
  });

  test('Done gives 15 XP split across its Stats, 3 bonus XP and a 50 XP completion bonus, once', () => {
    const logged = done(signUp);

    expect(logged.activity.xp).toEqual({ [STAT_IDS.fitness]: 8, [STAT_IDS.social]: 7 });
    expect(logged.goalBonusXp).toBe(3);
    expect(logged.finishedGoal).toMatchObject({ id: signUp.id, finishedAt: NOW, completionBonusXp: 50 });
    const after = { stats: logged.stats, activities: [logged.activity], goals: [logged.finishedGoal!] };
    expect(overallXp(after)).toBe(15 + 3 + 50);
  });

  test('a finished Action Goal refuses further Done', () => {
    expect(() => done(done(signUp).finishedGoal!)).toThrow('This Goal is finished');
  });
});

test("a standalone Goal's Activities never count toward any Habit's Weekly target", () => {
  const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: NOW - 1000 });
  const readSession = logActivity(read, { stats, activities: [], goals: [] }, { id: 'a-read', amount: 20, occurredAt: NOW, now: NOW });
  const goalTomorrow = { ...session(spanish, 30).activity, occurredAt: NOW + 864e5 };

  expect(daysDone(read.id, [readSession.activity, goalTomorrow], NOW)).toBe(1);
});

describe('the deadline countdown', () => {
  const day = (d: number, hour = 9): Millis => new Date(2026, 11, d, hour).getTime();

  test('days left are counted in local days', () => {
    expect(deadlineLabel('2026-12-31', day(8, 23))).toBe('23 days left');
    expect(deadlineLabel('2026-12-09', day(8, 23))).toBe('1 day left');
  });

  test('the deadline day itself is not overdue yet', () => {
    expect(deadlineLabel('2026-12-08', day(8, 23))).toBe('Due today');
  });

  test('past the deadline the Goal shows overdue', () => {
    expect(deadlineLabel('2026-12-07', day(8, 0))).toBe('Overdue');
  });
});
