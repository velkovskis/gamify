import {
  habitFromTemplate,
  needsOnboarding,
  STAT_IDS,
  TEMPLATES,
  warnsOnNewHabit,
  type Habit,
  type Template,
} from '.';

const NOW = new Date(2026, 11, 8, 9, 0).getTime();
const { fitness, knowledge, creativity, wellbeing, social } = STAT_IDS;

function template(id: string): Template {
  return TEMPLATES.find((t) => t.id === id)!;
}

function habit(id: string, templateId: string, archived = false): Habit {
  return { ...habitFromTemplate(template(templateId), { id, now: NOW }), archived };
}

test('the app ships the 10 Templates from the spec, with their units, conversions, Minimums and Stat percentages', () => {
  const summary = TEMPLATES.map((t) => [
    t.name,
    t.unit,
    t.xpPerUnit,
    t.minimumAmount,
    Object.fromEntries(t.stats.map((s) => [s.statId, s.percent])),
  ]);

  expect(summary).toEqual([
    ['Read', 'minutes', 1, 1, { [knowledge]: 100 }],
    ['Gym workout', 'minutes', 1, 5, { [fitness]: 100 }],
    ['Run', 'minutes', 1, 5, { [fitness]: 80, [wellbeing]: 20 }],
    ['Walk', 'minutes', 1, 10, { [fitness]: 50, [wellbeing]: 50 }],
    ['Yoga / stretching', 'minutes', 1, 5, { [fitness]: 50, [wellbeing]: 50 }],
    ['Meditate', 'minutes', 1, 2, { [wellbeing]: 100 }],
    ['Learn a language', 'minutes', 1, 5, { [knowledge]: 100 }],
    ['Practice an instrument', 'minutes', 1, 5, { [creativity]: 100 }],
    ['Draw / write', 'minutes', 1, 5, { [creativity]: 100 }],
    ['Reach out to a friend', 'done', 15, 1, { [social]: 100 }],
  ]);
});

test('Read can be measured in pages instead: 1 page = 2 XP, Minimum 1 page', () => {
  const read = habitFromTemplate(template('read'), { id: 'h1', now: NOW, unit: 'pages' });

  expect(read).toMatchObject({ name: 'Read', unit: 'pages', xpPerUnit: 2, minimumAmount: 1, templateId: 'read' });
  expect(read.stats).toEqual([{ statId: knowledge, percent: 100 }]);
});

test('a Habit made from a Template defaults to the Template unit', () => {
  expect(habitFromTemplate(template('read'), { id: 'h1', now: NOW })).toMatchObject({ unit: 'minutes', xpPerUnit: 1 });
});

test('every Template session is worth more than its Minimum', () => {
  for (const t of TEMPLATES) {
    for (const option of [t, ...(t.alternatives ?? [])]) {
      expect(option.sessionAmount).toBeGreaterThanOrEqual(option.minimumAmount);
    }
  }
});

describe('onboarding', () => {
  test('appears on first launch, when no Habit exists yet', () => {
    expect(needsOnboarding([])).toBe(true);
  });

  test('never comes back once a Habit was created, even if all are archived', () => {
    expect(needsOnboarding([habit('h1', 'run', true)])).toBe(false);
  });
});

describe('the soft warning for starting too many Habits', () => {
  const three = [habit('h1', 'read'), habit('h2', 'run'), habit('h3', 'meditate')];

  test('the 1st to 3rd active Habit are added without a warning', () => {
    expect(warnsOnNewHabit([])).toBe(false);
    expect(warnsOnNewHabit(three.slice(0, 2))).toBe(false);
  });

  test('adding a 4th active Habit warns', () => {
    expect(warnsOnNewHabit(three)).toBe(true);
  });

  test('archived Habits do not count toward the warning', () => {
    expect(warnsOnNewHabit([...three.slice(0, 2), habit('h4', 'walk', true)])).toBe(false);
  });
});
