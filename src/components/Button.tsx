import { Pressable, StyleSheet, Text } from 'react-native';

import { type, useColors } from './theme';

/** `inverse` and `inverseText` sit on a flooded (primary) card. */
type Variant = 'filled' | 'tonal' | 'text' | 'danger' | 'inverse' | 'inverseText';

interface Props {
  title: string;
  onPress(): void;
  variant?: Variant;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** The app's one button: filled for a screen's main action, tonal for secondary ones, text for quiet ones, danger for Remove and Delete. */
export function Button({ title, onPress, variant = 'filled', disabled = false, accessibilityLabel }: Props) {
  const c = useColors();
  const [background, color] = (
    {
      filled: [c.primary, c.onPrimary],
      tonal: [c.primaryContainer, c.onPrimaryContainer],
      text: [undefined, c.primary],
      danger: [undefined, c.error],
      inverse: [c.onFlood, c.flood],
      inverseText: [undefined, c.onFlood],
    } as const
  )[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: c.ripple }}
      style={({ pressed }) => [
        styles.button,
        background ? { backgroundColor: background } : styles.flat,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.label, { color }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // overflow clips the Android ripple to the pill.
  button: { minHeight: 48, paddingHorizontal: 24, borderRadius: 24, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  flat: { paddingHorizontal: 12 },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.38 },
  label: { ...type.label, textAlign: 'center' },
});
