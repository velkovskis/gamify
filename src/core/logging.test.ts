import {
  habitFromTemplate,
  logActivity,
  needsLongSessionConfirmation,
  starterStats,
  STAT_IDS,
  TEMPLATES,
  TIMER_BONUS_XP,
  trimmedMinutes,
  isLoggableAmount,
  type Habit,
} from '.';

const NOW = new Date(2026, 11, 8, 18, 30).getTime();
const stats = starterStats(NOW - 1000);
const read = habitFromTemplate(TEMPLATES.find((t) => t.id === 'read')!, { id: 'h-read', now: NOW });

describe('the start-timer bonus', () => {
  test('a 20-minute timed Read session earns 20 XP plus the bonus', () => {
    const { activity } = logActivity(read, stats, { id: 'a1', amount: 20, occurredAt: NOW, now: NOW, timed: true });

    expect(TIMER_BONUS_XP).toBe(5);
    expect(activity.xp).toEqual({ [STAT_IDS.knowledge]: 25 });
  });

  test('the same 20 minutes logged without the timer earns no bonus', () => {
    const { activity } = logActivity(read, stats, { id: 'a1', amount: 20, occurredAt: NOW, now: NOW });

    expect(activity.xp).toEqual({ [STAT_IDS.knowledge]: 20 });
  });

  test('the bonus splits by the Habit percentages too (10 min + 5 bonus at 70/30 → 11 + 4)', () => {
    const run: Habit = {
      ...read,
      stats: [
        { statId: STAT_IDS.fitness, percent: 70 },
        { statId: STAT_IDS.wellbeing, percent: 30 },
      ],
    };

    const { activity } = logActivity(run, stats, { id: 'a1', amount: 10, occurredAt: NOW, now: NOW, timed: true });

    expect(activity.xp).toEqual({ [STAT_IDS.fitness]: 11, [STAT_IDS.wellbeing]: 4 });
  });
});

describe('sessions over 3 hours ask "Are you sure?"', () => {
  test('exactly 3 hours (180 minutes) saves without asking', () => {
    expect(needsLongSessionConfirmation(180)).toBe(false);
  });

  test('181 minutes asks first', () => {
    expect(needsLongSessionConfirmation(181)).toBe(true);
  });
});

describe('XP follows from the Measure', () => {
  test('an Action logs once for a fixed 15 XP (Reach out to a friend → 15 Social)', () => {
    const friend: Habit = {
      ...read,
      measure: 'action',
      sessionAmount: 1,
      minimumAmount: 1,
      stats: [{ statId: STAT_IDS.social, percent: 100 }],
    };

    const { activity } = logActivity(friend, stats, { id: 'a1', amount: 1, occurredAt: NOW, now: NOW });

    expect(activity.xp).toEqual({ [STAT_IDS.social]: 15 });
  });

  test('"Do the Minimum" on a Timed Habit with a 5-minute Minimum earns 5 XP (1 XP per minute)', () => {
    const timed: Habit = { ...read, minimumAmount: 5 };

    const { activity } = logActivity(timed, stats, { id: 'a1', amount: timed.minimumAmount, occurredAt: NOW, now: NOW });

    expect(activity).toMatchObject({ amount: 5, xp: { [STAT_IDS.knowledge]: 5 } });
  });
});

describe('an Activity needs some effort', () => {
  test.each([0, -5, NaN])('amount %p is refused, timed or not', (amount) => {
    expect(isLoggableAmount(amount)).toBe(false);
    expect(() => logActivity(read, stats, { id: 'a1', amount, occurredAt: NOW, now: NOW, timed: true })).toThrow(RangeError);
    expect(() => logActivity(read, stats, { id: 'a1', amount, occurredAt: NOW, now: NOW })).toThrow(RangeError);
  });

  test('a timer stopped before one minute has nothing to save, so no bonus for 0 minutes', () => {
    expect(trimmedMinutes(0, NOW, NOW + 59_000)).toBe(0);
    expect(isLoggableAmount(trimmedMinutes(0, NOW, NOW + 59_000))).toBe(false);
  });

  test('trimming can shorten a timed session but never lengthen it', () => {
    const startedAt = NOW - 40 * 60_000;
    expect(trimmedMinutes(25, startedAt, NOW)).toBe(25);
    expect(trimmedMinutes(90, startedAt, NOW)).toBe(40);
  });
});
