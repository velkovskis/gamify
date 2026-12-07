import {
  habitFromTemplate,
  logActivity,
  newStat,
  starterStats,
  STAT_IDS,
  TEMPLATES,
  validateHabit,
  type Habit,
} from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();
const readTemplate = TEMPLATES.find((t) => t.id === 'read')!;
const read = habitFromTemplate(readTemplate, { id: 'h-read', now: NOW });

describe('saving a Habit', () => {
  test('a Habit splitting Fitness 70% and Wellbeing 30% is valid', () => {
    const run: Habit = {
      ...read,
      name: 'Run',
      stats: [
        { statId: STAT_IDS.fitness, percent: 70 },
        { statId: STAT_IDS.wellbeing, percent: 30 },
      ],
    };

    expect(validateHabit(run)).toEqual([]);
  });

  test.each([
    ['70 + 20', [70, 20]],
    ['70 + 40', [70, 40]],
  ])('Stat percentages of %s are rejected because they do not add up to 100', (_, [fitness, wellbeing]) => {
    const run: Habit = {
      ...read,
      stats: [
        { statId: STAT_IDS.fitness, percent: fitness },
        { statId: STAT_IDS.wellbeing, percent: wellbeing },
      ],
    };

    expect(validateHabit(run)).toEqual([expect.stringMatching(/add up to 100/)]);
  });

  test.each([1, 7])('a Weekly target of %i is valid', (weeklyTarget) => {
    expect(validateHabit({ ...read, weeklyTarget })).toEqual([]);
  });

  test.each([0, 8, 2.5, NaN])('a Weekly target of %d is rejected', (weeklyTarget) => {
    expect(validateHabit({ ...read, weeklyTarget })).toEqual([expect.stringMatching(/Weekly target/)]);
  });

  test('Fitness 120% and Wellbeing -20% is rejected even though it adds up to 100', () => {
    const habit: Habit = {
      ...read,
      stats: [
        { statId: STAT_IDS.fitness, percent: 120 },
        { statId: STAT_IDS.wellbeing, percent: -20 },
      ],
    };

    expect(validateHabit(habit)).toEqual([expect.stringMatching(/percentage/)]);
  });

  test('the same Stat cannot be listed twice', () => {
    const habit: Habit = {
      ...read,
      stats: [
        { statId: STAT_IDS.fitness, percent: 50 },
        { statId: STAT_IDS.fitness, percent: 50 },
      ],
    };

    expect(validateHabit(habit)).toEqual([expect.stringMatching(/once/)]);
  });

  test('a Habit needs a name', () => {
    expect(validateHabit({ ...read, name: '  ' })).toEqual([expect.stringMatching(/name/)]);
  });

  test.each([
    ['XP conversion', { xpPerUnit: 0 }],
    ['session', { sessionAmount: NaN }],
    ['Minimum', { minimumAmount: -1 }],
  ])('a %s that is not a positive number is rejected', (field, change) => {
    expect(validateHabit({ ...read, ...change })).toEqual([expect.stringContaining(field)]);
  });

  test('a Minimum bigger than the full session is rejected', () => {
    expect(validateHabit({ ...read, sessionAmount: 30, minimumAmount: 31 })).toEqual([
      expect.stringMatching(/Minimum/),
    ]);
  });

  test.each(['07:30', '23:59', null])('a reminder at %s is valid', (reminderTime) => {
    expect(validateHabit({ ...read, reminderTime })).toEqual([]);
  });

  test.each(['7:30', '24:00', 'soon'])('a reminder at %s is rejected', (reminderTime) => {
    expect(validateHabit({ ...read, reminderTime })).toEqual([expect.stringMatching(/HH:MM/)]);
  });
});

describe('custom Stats', () => {
  test('a new Stat starts at 0 XP, and a Habit feeding it lands its XP there', () => {
    const crafts = newStat('Crafts', { id: 's-crafts', now: NOW });
    const stats = [...starterStats(NOW), crafts];
    const knitting: Habit = {
      ...read,
      id: 'h-knit',
      name: 'Knit',
      stats: [
        { statId: crafts.id, percent: 60 },
        { statId: STAT_IDS.wellbeing, percent: 40 },
      ],
    };

    expect(crafts).toMatchObject({ name: 'Crafts', xp: 0 });
    expect(validateHabit(knitting)).toEqual([]);
    const { stats: changed } = logActivity(knitting, stats, { id: 'a1', amount: 20, occurredAt: NOW, now: NOW });
    expect(changed.map((s) => [s.name, s.xp])).toEqual([
      ['Wellbeing', 8],
      ['Crafts', 12],
    ]);
  });
});

test('editing a Habit made from the Read Template leaves the Template unchanged', () => {
  const before = structuredClone(readTemplate);
  const habit = habitFromTemplate(readTemplate, { id: 'h-read', now: NOW });

  habit.stats[0].percent = 50;
  habit.stats.push({ statId: STAT_IDS.social, percent: 50 });
  const edited: Habit = { ...habit, name: 'Read fiction', weeklyTarget: 5, minimumAmount: 10 };

  expect(validateHabit(edited)).toEqual([]);
  expect(readTemplate).toEqual(before);
});
