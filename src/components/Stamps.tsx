import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { onInkOf, type, useColors } from './theme';

/** One slot of a punch card: stamped (`done`), a `pale` stamp (a forgiven Miss, a Taken Reward), or still `open`. */
export interface Slot {
  kind: 'done' | 'pale' | 'open';
  /** A weekday letter or a Level number printed in the slot. */
  label?: string;
}

interface StampProps extends Slot {
  size?: number;
  /** Ink of a done stamp; the primary ink when omitted. */
  ink?: string;
  /** On a flooded card the stamp prints in the card's text colour. */
  flood?: boolean;
  /** Replaces `label`, for the large XP-earned stamp. */
  children?: ReactNode;
}

// Stamps always sit next to text that says the same thing, so screen readers skip them.
const HIDDEN = { importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true } as const;

/** A round stamp: a solid disc of ink when done, a pale outlined disc, or a dashed outline for an open slot. */
export function Stamp({ kind, label, size = 28, ink, flood, children }: StampProps) {
  const c = useColors();
  const [fill, border, color] =
    kind === 'open'
      ? [undefined, flood ? c.onFloodMuted : c.outline, flood ? c.onFloodMuted : c.onSurfaceVariant]
      : kind === 'pale'
        ? [c.primaryContainer, c.outline, c.onPrimaryContainer]
        : flood
          ? [c.onFlood, c.onFlood, c.flood]
          : [ink ?? c.primary, ink ?? c.primary, ink ? onInkOf(c, ink) : c.onPrimary];
  return (
    <View
      {...HIDDEN}
      style={[
        styles.stamp,
        kind === 'open' && styles.open,
        { width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(2, size / 20), borderColor: border, backgroundColor: fill },
      ]}
    >
      {children ??
        (label !== undefined && (
          <Text allowFontScaling={false} style={[styles.label, { color, fontSize: Math.round(size * 0.46), lineHeight: Math.round(size * 0.54) }]}>
            {label}
          </Text>
        ))}
    </View>
  );
}

/** A row of slots, e.g. one per day of a Weekly target. */
export function Stamps({ slots, ink, flood }: { slots: Slot[]; ink?: string; flood?: boolean }) {
  return (
    <View {...HIDDEN} style={styles.row}>
      {slots.map((slot, i) => (
        <Stamp key={i} {...slot} ink={ink} flood={flood} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: 4 },
  stamp: { alignItems: 'center', justifyContent: 'center' },
  open: { borderStyle: 'dashed' },
  label: { ...type.numeral, textAlign: 'center', includeFontPadding: false },
});
