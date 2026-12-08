import {
  evaluateWeeks,
  exportBackup,
  habitFromTemplate,
  importBackup,
  logActivity,
  starterStats,
  TEMPLATES,
  type GameState,
} from '.';

const MON = new Date(2026, 10, 30, 9).getTime();
const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: MON });
const logged = logActivity(read, starterStats(MON), { id: 'a-1', amount: 20, occurredAt: MON, now: MON, timed: true });
const before: GameState = {
  stats: starterStats(MON).map((s) => logged.stats.find((c) => c.id === s.id) ?? s),
  habits: [read, { ...read, id: 'h-old', name: 'Old', archived: true, reminderTime: '07:30' }],
  activities: [logged.activity],
  weeks: [],
};
// Two weeks later the completed weeks are evaluated with Misses, so every table holds records; the Monday summary has shown the first.
const state: GameState = (() => {
  let n = 0;
  const evaluated = evaluateWeeks(before, { now: MON + 14 * 864e5, newId: () => `w-${++n}` });
  const weeks = evaluated.weeks.map((w, i) => ({ ...w, seenAt: i === 0 ? MON + 7 * 864e5 : null }));
  return { ...before, stats: before.stats.map((s) => evaluated.stats.find((c) => c.id === s.id) ?? s), weeks };
})();

test('Export → Import round trip returns identical state', () => {
  expect(state.weeks.map((w) => w.seenAt)).toEqual([MON + 7 * 864e5, null]);
  expect(importBackup(exportBackup(state, { now: MON }))).toEqual({ ok: true, state });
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
    const newer = { ...JSON.parse(file), version: 2 };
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
    ['week without Habits', 'weeks', ({ habits: _, ...w }) => w],
    ['week not a date', 'weeks', (w) => ({ ...w, week: 'monday' })],
    ['seenAt as text', 'weeks', (w) => ({ ...w, seenAt: 'yesterday' })],
    ['xpLost null', 'weeks', (w) => ({ ...w, xpLost: null })],
    ['broken Level change', 'weeks', (w) => ({ ...w, levelChanges: [{}] })],
    ['Habit week without days done', 'weeks', (w) => ({ ...w, habits: [{ ...w.habits[0], daysDone: undefined }] })],
  ])('%s', (_, kind, edit) => {
    expect(importBackup(broken(kind, edit))).toEqual({ ok: false, error: 'This backup is damaged or incomplete.' });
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
