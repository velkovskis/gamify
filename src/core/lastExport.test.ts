import { lastExportLabel, type Millis } from '.';

const at = (month: number, day: number, hour: number): Millis => new Date(2026, month, day, hour).getTime();
const NOW = at(11, 10, 9); // Thu 10 Dec 2026, 09:00 local

describe('Last export label on Settings', () => {
  test('before any export the data was never exported', () => {
    expect(lastExportLabel(null, NOW)).toBe('Never exported');
  });

  test('an export earlier today says today', () => {
    expect(lastExportLabel(at(11, 10, 0), NOW)).toBe('Last export: today');
  });

  test('late last night is 1 day ago in local days, not hours', () => {
    expect(lastExportLabel(at(11, 9, 23), NOW)).toBe('Last export: 1 day ago');
  });

  test('counts local days across a daylight-saving change', () => {
    expect(lastExportLabel(at(9, 1, 9), at(10, 30, 9))).toBe('Last export: 60 days ago');
  });
});
