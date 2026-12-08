import {
  daysDone,
  deadlineLabel,
  evenShares,
  finishIfReached,
  goalProgress,
  goalStatus,
  hours,
  linkableHabits,
  logsOnItsOwn,
  minutesFromHours,
  habitFromTemplate,
  logActivity,
  overallXp,
  removeHabit,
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

/** Validation context with no Habits to link to and no other Goals. */
const noLinks = { habits: [], goals: [] };

const logOn = (goal: Goal, amount: number, activities: Activity[] = [], timed = true) =>
  logActivity(goal, { stats, activities, goals: [goal] }, { id: 'a-new', amount, occurredAt: NOW, now: NOW, timed });

describe('a Goal can only be saved when it makes sense', () => {
  test('a named Timed Goal with a target and one Stat is valid', () => {
    expect(validateGoal(spanish, noLinks)).toEqual([]);
  });

  test('the name is required', () => {
    expect(validateGoal({ ...spanish, name: '  ' }, noLinks)).toEqual(['Give the Goal a name']);
  });

  test.each([0, -2, NaN])('a target of %p minutes is refused', (targetMinutes) => {
    expect(validateGoal({ ...spanish, targetMinutes }, noLinks)).toEqual(['Target must be a positive number of hours']);
  });

  test('a standalone Goal needs 1 or 2 Stats', () => {
    const msg = ['Pick 1 or 2 Stats'];
    expect(validateGoal({ ...spanish, stats: [] }, noLinks)).toEqual(msg);
    expect(validateGoal({ ...spanish, stats: evenShares([STAT_IDS.knowledge, STAT_IDS.social]) }, noLinks)).toEqual([]);
    expect(
      validateGoal({ ...spanish, stats: evenShares([STAT_IDS.knowledge, STAT_IDS.social, STAT_IDS.fitness]) }, noLinks),
    ).toEqual(msg);
  });

  test('a deadline must be a real date', () => {
    expect(validateGoal({ ...spanish, deadline: '2027-03-01' }, noLinks)).toEqual([]);
    expect(validateGoal({ ...spanish, deadline: '2027-02-30' }, noLinks)).toEqual(['Deadline must be a date like 2027-03-01']);
    expect(validateGoal({ ...spanish, deadline: 'March' }, noLinks)).toEqual(['Deadline must be a date like 2027-03-01']);
  });
});

describe('an Activity on a standalone Timed Goal', () => {
  test('30 timed minutes on a Knowledge Goal give 35 Knowledge XP and 7 bonus XP', () => {
    const logged = logOn(spanish, 30);

    expect(logged.activity).toMatchObject({ habitId: null, goalId: spanish.id, amount: 30, goalBonusXp: 7 });
    expect(logged.activity.xp).toEqual({ [STAT_IDS.knowledge]: 35 });
    expect(logged.stats.map((s) => [s.id, s.xp])).toEqual([[STAT_IDS.knowledge, 35]]);
    expect(logged.goalBonusXp).toBe(7);
    expect(logged.finishedGoal).toBeNull();
  });

  test('the bonus counts toward the overall Level only: 35 Stat XP + 7 = 42 overall', () => {
    const logged = logOn(spanish, 30);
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
    expect(logOn(almost, 9, [fiftyMinutes]).finishedGoal).toBeNull();
  });

  test('on the exact minute it finishes with 20% of the target XP as completion bonus, once', () => {
    const logged = logOn(almost, 10, [fiftyMinutes]);

    expect(logged.finishedGoal).toMatchObject({ id: almost.id, finishedAt: NOW, completionBonusXp: 12, updatedAt: NOW });
    // 50 + 15 Knowledge, bonuses 10 + 3 per Activity, 12 for finishing.
    const after = { stats: logged.stats, activities: [fiftyMinutes, logged.activity], goals: [logged.finishedGoal!] };
    expect(overallXp(after) - logged.stats[0].xp).toBe(10 + 3 + 12);
  });

  test('overshooting the target still awards the bonus of the target only', () => {
    expect(logOn(almost, 90, [fiftyMinutes]).finishedGoal?.completionBonusXp).toBe(12);
  });

  test('a finished Goal refuses further Activities', () => {
    const finished = logOn(almost, 10, [fiftyMinutes]).finishedGoal!;

    expect(() => logOn(finished, 5)).toThrow('This Goal is finished');
  });

  test('a removed Goal refuses Activities too', () => {
    expect(() => logOn({ ...spanish, removed: true }, 5)).toThrow('This Goal was removed');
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
  const done = (goal: Goal) => logOn(goal, 1, [], false);

  test('it needs a name and 1–2 Stats, but no target', () => {
    expect(validateGoal(signUp, noLinks)).toEqual([]);
    expect(validateGoal({ ...signUp, name: '' }, noLinks)).toEqual(['Give the Goal a name']);
    expect(validateGoal({ ...signUp, stats: [] }, noLinks)).toEqual(['Pick 1 or 2 Stats']);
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
  const readActivity = logActivity(read, { stats, activities: [], goals: [] }, { id: 'a-read', amount: 20, occurredAt: NOW, now: NOW });
  const goalTomorrow = { ...logOn(spanish, 30).activity, occurredAt: NOW + 864e5 };

  expect(daysDone(read.id, [readActivity.activity, goalTomorrow], NOW)).toBe(1);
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

describe('a Timed Goal linked to a Timed Habit', () => {
  const template = (id: string) => TEMPLATES.find((t) => t.id === id)!;
  const guitar = { ...habitFromTemplate(template('instrument'), { id: 'h-guitar', now: NOW - 1000 }), name: 'Guitar' };
  /** "Play guitar 50 hours", fed by the Guitar Habit. */
  const guitarGoal: Goal = { ...spanish, id: 'g-guitar', name: 'Play guitar', targetMinutes: 3000, habitId: guitar.id, stats: [] };
  const practice = (goals: Goal[], amount = 30, activities: Activity[] = []) =>
    logActivity(guitar, { stats, activities, goals }, { id: 'a-guitar', amount, occurredAt: NOW, now: NOW, timed: true });

  test('a 30-minute timed Activity adds 30 minutes to the Goal, 35 Creativity XP and 7 bonus XP', () => {
    const logged = practice([guitarGoal]);

    expect(logged.activity).toMatchObject({ habitId: guitar.id, goalId: guitarGoal.id, goalBonusXp: 7 });
    expect(logged.stats.map((s) => [s.id, s.xp])).toEqual([[STAT_IDS.creativity, 35]]);
    expect(goalProgress(guitarGoal, [logged.activity])).toBe(30);
    expect(overallXp({ stats: logged.stats, activities: [logged.activity], goals: [guitarGoal] })).toBe(42);
  });
  test("Activities logged before the link don't count", () => {
    const beforeLink = practice([]).activity;

    expect(beforeLink.goalId).toBeNull();
    const afterLink = practice([guitarGoal], 30, [beforeLink]).activity;
    expect(goalProgress(guitarGoal, [beforeLink, afterLink])).toBe(30);
  });

  test('the Goal finishes through Habit Activities and the Habit becomes linkable again', () => {
    const earlier = { ...practice([guitarGoal], 2990).activity, id: 'a-earlier' };
    const logged = practice([guitarGoal], 10, [earlier]);

    expect(logged.finishedGoal).toMatchObject({ id: guitarGoal.id, finishedAt: NOW, completionBonusXp: 600 });
    const finished = logged.finishedGoal!;
    const next: Goal = { ...guitarGoal, id: 'g-guitar-2', name: 'Play guitar 100 hours', targetMinutes: 6000 };
    expect(linkableHabits({ habits: [guitar], goals: [finished] })).toEqual([guitar]);
    expect(validateGoal(next, { habits: [guitar], goals: [finished] })).toEqual([]);
    expect(practice([finished, next]).activity.goalId).toBe(next.id);
  });

  test('a linked Goal has no Start of its own: it is logged only through its Habit', () => {
    expect(() => logActivity(guitarGoal, { stats, activities: [], goals: [guitarGoal] }, { id: 'a', amount: 30, occurredAt: NOW, now: NOW })).toThrow(
      'Log this Goal through its Habit',
    );
  });

  describe('link rules', () => {
    const reachOut = habitFromTemplate(template('reach-out'), { id: 'h-reach-out', now: NOW - 1000 });
    const removedDraw = { ...habitFromTemplate(template('draw'), { id: 'h-draw', now: NOW - 1000 }), archived: true };
    const habits = [guitar, reachOut, removedDraw];
    const linkRefused = ['Pick a Timed Habit that feeds no other open Goal'];

    test('only Timed Habits without an open linked Goal are offered', () => {
      expect(linkableHabits({ habits, goals: [] })).toEqual([guitar]);
      expect(linkableHabits({ habits, goals: [guitarGoal] })).toEqual([]);
    });

    test("a Habit can't link to a second open Goal", () => {
      const second: Goal = { ...guitarGoal, id: 'g-second' };

      expect(validateGoal(second, { habits, goals: [guitarGoal] })).toEqual(linkRefused);
      expect(validateGoal(guitarGoal, { habits, goals: [guitarGoal] })).toEqual([]);
    });

    test("an Action Habit or a removed Habit can't be linked", () => {
      expect(validateGoal({ ...guitarGoal, habitId: reachOut.id }, { habits, goals: [] })).toEqual(linkRefused);
      expect(validateGoal({ ...guitarGoal, habitId: removedDraw.id }, { habits, goals: [] })).toEqual(linkRefused);
    });

    test("an Action Goal can't link, and isn't offered any Habit", () => {
      const signUp: Goal = { ...guitarGoal, measure: 'action', targetMinutes: null };

      expect(validateGoal(signUp, { habits, goals: [] })).toEqual(["An Action Goal can't link to a Habit"]);
      expect(linkableHabits({ habits, goals: [] }, signUp)).toEqual([]);
    });

    test('a linked Goal has no Stats of its own', () => {
      expect(validateGoal({ ...guitarGoal, stats: evenShares([STAT_IDS.creativity]) }, { habits, goals: [] })).toEqual([
        'A linked Goal earns Stat XP through its Habit, not Stats of its own',
      ]);
    });

    test("a Goal's own Habit stays offered while editing it", () => {
      expect(linkableHabits({ habits, goals: [guitarGoal] }, guitarGoal)).toEqual([guitar]);
    });
  });

  describe('editing the link, and removing the Habit', () => {
    const draw = habitFromTemplate(template('draw'), { id: 'h-draw', now: NOW - 1000 });
    const drawGoal: Goal = { ...guitarGoal, id: 'g-draw', name: 'Fill a sketchbook', habitId: draw.id };
    const meditate = habitFromTemplate(template('meditate'), { id: 'h-meditate', now: NOW - 1000 });
    const game = { habits: [guitar, draw, meditate], goals: [guitarGoal, drawGoal] };

    test('switching to a Habit that feeds another open Goal is refused; a free Timed Habit is fine', () => {
      expect(validateGoal({ ...guitarGoal, habitId: draw.id }, game)).toEqual(['Pick a Timed Habit that feeds no other open Goal']);
      expect(validateGoal({ ...guitarGoal, habitId: meditate.id }, game)).toEqual([]);
    });

    test('unlinking needs 1–2 Stats of its own', () => {
      expect(validateGoal({ ...guitarGoal, habitId: null }, game)).toEqual(['Pick 1 or 2 Stats']);
      expect(validateGoal({ ...guitarGoal, habitId: null, stats: evenShares([STAT_IDS.creativity]) }, game)).toEqual([]);
    });

    test("removing the Habit turns its open Goal standalone with the Habit's Stats, startable right away", () => {
      const removed = removeHabit(guitar, [guitarGoal, drawGoal], NOW);

      expect(removed.habits).toEqual([{ ...guitar, archived: true, updatedAt: NOW }]);
      expect(removed.goals).toEqual([{ ...guitarGoal, habitId: null, stats: guitar.stats, updatedAt: NOW }]);
      const standalone = removed.goals[0];
      expect(validateGoal(standalone, { habits: removed.habits, goals: removed.goals })).toEqual([]);
      const logged = logActivity(
        standalone,
        { stats, activities: [], goals: removed.goals },
        { id: 'a', amount: 30, occurredAt: NOW, now: NOW, timed: true },
      );
      expect(logged.activity).toMatchObject({ habitId: null, goalId: guitarGoal.id, goalBonusXp: 7 });
      expect(logged.stats.map((s) => [s.id, s.xp])).toEqual([[STAT_IDS.creativity, 35]]);
    });

    test('removing a Habit whose Goal is finished leaves the Goal as it was', () => {
      const finished: Goal = { ...guitarGoal, finishedAt: NOW - 500, completionBonusXp: 600 };

      expect(removeHabit(guitar, [finished], NOW).goals).toEqual([]);
    });
  });
});

describe('editing a Goal', () => {
  test('lowering the target to its progress finishes it right away with the bonus of the new target, once', () => {
    const toFifty = { ...almost, targetMinutes: 50 };

    expect(finishIfReached({ ...almost, targetMinutes: 51 }, [fiftyMinutes], NOW)).toBeNull();
    expect(validateGoal(toFifty, { habits: [], goals: [almost] })).toEqual([]);
    const finished = finishIfReached(toFifty, [fiftyMinutes], NOW)!;
    expect(finished).toMatchObject({ finishedAt: NOW, completionBonusXp: 10 });
    expect(finishIfReached(finished, [fiftyMinutes], NOW)).toBeNull();
    expect(overallXp({ stats: [], activities: [fiftyMinutes], goals: [finished] })).toBe(10 + 10);
  });

  test("a finished Goal can't be edited, and no Goal's Measure can change", () => {
    const finished: Goal = { ...almost, finishedAt: NOW - 500, completionBonusXp: 12 };

    expect(validateGoal({ ...finished, name: 'Learn more Spanish' }, { habits: [], goals: [finished] })).toEqual([
      "A finished Goal can't be edited",
    ]);
    expect(validateGoal({ ...spanish, measure: 'action', targetMinutes: null }, { habits: [], goals: [spanish] })).toEqual([
      "The Measure can't be changed",
    ]);
  });

  test('a removed Goal is gone, but the bonus XP it already gave stays in the overall Level', () => {
    const removed: Goal = { ...almost, removed: true, updatedAt: NOW };

    expect(overallXp({ stats: [], activities: [fiftyMinutes], goals: [removed] })).toBe(10);
  });
});

describe('a Goal is open, finished or removed', () => {
  const finished: Goal = { ...spanish, finishedAt: NOW, completionBonusXp: 120 };

  test('open until finished; removed wins over finished', () => {
    expect(goalStatus(spanish)).toBe('open');
    expect(goalStatus(finished)).toBe('finished');
    expect(goalStatus({ ...spanish, removed: true })).toBe('removed');
    expect(goalStatus({ ...finished, removed: true })).toBe('removed');
  });

  test('only an open standalone Goal takes Activities of its own (its timer or Done)', () => {
    expect(logsOnItsOwn(spanish)).toBe(true);
    expect(logsOnItsOwn(finished)).toBe(false);
    expect(logsOnItsOwn({ ...spanish, removed: true })).toBe(false);
    expect(logsOnItsOwn({ ...spanish, habitId: 'h-guitar', stats: [] })).toBe(false);
  });
});

describe('a Timed target is entered in hours and kept in minutes', () => {
  test('typed hours become whole minutes', () => {
    expect(minutesFromHours('50')).toBe(3000);
    expect(minutesFromHours('1.5')).toBe(90);
    expect(minutesFromHours('0.01')).toBe(1);
  });

  test('an empty or non-number field is refused, not read as 0', () => {
    for (const typed of ['', '  ', 'abc']) {
      const targetMinutes = minutesFromHours(typed);
      expect(validateGoal({ ...spanish, targetMinutes }, noLinks)).toEqual(['Target must be a positive number of hours']);
    }
  });

  test('minutes show as hours to one decimal', () => {
    expect(hours(90)).toBe('1.5');
    expect(hours(3000)).toBe('50');
    expect(hours(20)).toBe('0.3');
  });
});
