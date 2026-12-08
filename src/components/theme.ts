import { Platform, useColorScheme, type TextStyle } from 'react-native';

import { STAT_IDS, type StatShare } from '../core';

/** Material colour roles plus one ink per Stat. Light is ink-tinted paper; dark is deep indigo. */
const light = {
  background: '#EFEDF8',
  surface: '#FFFFFF',
  surfaceVariant: '#E3E0F4',
  onSurface: '#1B1740',
  onSurfaceVariant: '#57527A',
  outline: '#7C77AA',
  primary: '#2B1FA0',
  onPrimary: '#FFFFFF',
  /** A card flooded while its timer runs, with its text, its secondary text and open slots, and its tracks. */
  flood: '#2B1FA0',
  onFlood: '#FFFFFF',
  onFloodMuted: '#CFCBF5',
  onFloodFaint: '#5247BD',
  primaryContainer: '#DAD5FA',
  onPrimaryContainer: '#1F1680',
  error: '#B3261E',
  ripple: 'rgba(27, 23, 64, 0.12)',
  /** Text on any Stat ink. */
  onInk: '#FFFFFF',
  ink: {
    [STAT_IDS.fitness]: '#C8322B',
    [STAT_IDS.knowledge]: '#1F5FBF',
    [STAT_IDS.creativity]: '#9C2FB0',
    [STAT_IDS.wellbeing]: '#1B7F52',
    [STAT_IDS.social]: '#C84B0C',
  } as Record<string, string>,
  /** The overall Level's gold ink; too light for white, so it takes dark text. */
  overall: '#D99E00',
  onOverall: '#1B1740',
};

export type Colors = typeof light;

const dark: Colors = {
  background: '#121026',
  surface: '#1D1A3A',
  surfaceVariant: '#2A2652',
  onSurface: '#ECEAFB',
  onSurfaceVariant: '#B4AFD6',
  outline: '#6F6A9C',
  primary: '#B9B0FF',
  onPrimary: '#1A1266',
  flood: '#3A2FB0',
  onFlood: '#E4E0FF',
  onFloodMuted: '#B4AFD6',
  onFloodFaint: '#5A50CC',
  primaryContainer: '#3A2FB0',
  onPrimaryContainer: '#E4E0FF',
  error: '#FFB4AB',
  ripple: 'rgba(236, 234, 251, 0.16)',
  onInk: '#121026',
  ink: {
    [STAT_IDS.fitness]: '#FF8A80',
    [STAT_IDS.knowledge]: '#8FB4FF',
    [STAT_IDS.creativity]: '#E29BF2',
    [STAT_IDS.wellbeing]: '#6FD9A6',
    [STAT_IDS.social]: '#FFA24D',
  },
  overall: '#F5C542',
  onOverall: '#121026',
};

/** The colours for the phone's light/dark setting. */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Styles that follow the phone's light/dark setting, built once per scheme. Returns the hook to read them. */
export function themed<T>(make: (c: Colors) => T): () => T {
  const built = new Map<Colors, T>();
  return () => {
    const c = useColors();
    if (!built.has(c)) built.set(c, make(c));
    return built.get(c)!;
  };
}

/** A Stat's ink; null is the overall Level's gold. Unknown Stats print in the primary ink. */
export function inkOf(c: Colors, statId: string | null | undefined): string {
  return statId === null ? c.overall : (statId && c.ink[statId]) || c.primary;
}

/** The text colour that reads on an ink from `inkOf`. */
export function onInkOf(c: Colors, ink: string): string {
  return ink === c.overall ? c.onOverall : c.onInk;
}

/** The ink a Habit or Template prints in: that of the Stat it feeds most. */
export function habitInk(c: Colors, shares: StatShare[] = []): string {
  return inkOf(c, shares.reduce((most, s) => (s.percent > most.percent ? s : most), shares[0])?.statId);
}

// Condensed bold numerals for minutes, XP and Levels; everything else is the platform sans.
const numeric = Platform.select({ android: 'sans-serif-condensed', ios: 'Avenir Next Condensed' });

/** The one type scale. Sizes scale with the phone's font-size setting. */
export const type = {
  display: { fontSize: 57, lineHeight: 64, fontFamily: numeric, fontWeight: '700', fontVariant: ['tabular-nums'] },
  headline: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  subtitle: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  numeral: { fontFamily: numeric, fontWeight: '700', fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;
