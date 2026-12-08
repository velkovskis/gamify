import {
  habitFromTemplate,
  needsOnboarding,
  templatesToAdd,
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

test('the app ships the 10 Templates from the spec, with their Measures and Stat percentages', () => {
  const summary = TEMPLATES.map((t) => [t.name, t.measure, Object.fromEntries(t.stats.map((s) => [s.statId, s.percent]))]);

  expect(summary).toEqual([
    ['Read', 'timed', { [knowledge]: 100 }],
    ['Gym workout', 'timed', { [fitness]: 100 }],
    ['Run', 'timed', { [fitness]: 80, [wellbeing]: 20 }],
    ['Walk', 'timed', { [fitness]: 50, [wellbeing]: 50 }],
    ['Yoga / stretching', 'timed', { [fitness]: 50, [wellbeing]: 50 }],
    ['Meditate', 'timed', { [wellbeing]: 100 }],
    ['Learn a language', 'timed', { [knowledge]: 100 }],
    ['Practice an instrument', 'timed', { [creativity]: 100 }],
    ['Draw / write', 'timed', { [creativity]: 100 }],
    ['Reach out to a friend', 'action', { [social]: 100 }],
  ]);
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

describe('Templates offered for a new Habit', () => {
  test('leave out the ones the user already has as an active Habit', () => {
    const offered = templatesToAdd([habit('h1', 'read'), habit('h2', 'run')]).map((t) => t.id);

    expect(offered).not.toContain('read');
    expect(offered).not.toContain('run');
    expect(offered).toHaveLength(8);
  });

  test('leave out a Template whose name an active custom Habit already uses', () => {
    const custom = { ...habit('h1', 'walk'), name: 'meditate ', templateId: null };

    expect(templatesToAdd([custom]).map((t) => t.id)).not.toContain('meditate');
  });

  test('offer a removed Habit’s Template again', () => {
    expect(templatesToAdd([habit('h1', 'read', true)]).map((t) => t.id)).toContain('read');
  });
});
