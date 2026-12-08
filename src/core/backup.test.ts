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
