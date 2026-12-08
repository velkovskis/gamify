import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { themed, type, useColors } from './theme';

/** The label above a field or a chip row. */
export function Label({ children }: { children: ReactNode }) {
  return <Text style={useStyles().label}>{children}</Text>;
}

/** The app's one text field. */
export function Input({ style, onFocus, onBlur, ...props }: TextInputProps) {
  const c = useColors();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={c.onSurfaceVariant}
      selectionColor={c.primary}
      cursorColor={c.primary}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[styles.input, focused && styles.focused, style]}
    />
  );
}

/** Chips wrap onto as many lines as they need. */
export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={useStyles().row}>{children}</View>;
}

interface ChipProps {
  label: string;
  onPress(): void;
  /** `radio` and `checkbox` chips show and announce `selected`; a `button` chip just acts. */
  role?: 'radio' | 'checkbox' | 'button';
  selected?: boolean;
  accessibilityLabel?: string;
}

export function Chip({ label, onPress, role = 'button', selected = false, accessibilityLabel }: ChipProps) {
  const c = useColors();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      android_ripple={{ color: c.ripple }}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={role === 'button' ? undefined : { checked: selected, selected }}
      style={[styles.chip, selected && styles.chipOn]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/** Why a form can't be saved, one line per problem. Empty, it still sets the Save button apart from the last field. */
export function Errors({ errors }: { errors: string[] }) {
  const styles = useStyles();
  return (
    <View style={styles.errors} accessibilityLiveRegion="polite">
      {errors.map((e) => (
        <Text key={e} style={styles.error}>
          {e}
        </Text>
      ))}
    </View>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    label: { ...type.label, marginTop: 12, color: c.onSurface },
    errors: { marginTop: 8, gap: 4 },
    input: {
      ...type.body,
      minHeight: 48,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.outline,
      backgroundColor: c.surface,
      color: c.onSurface,
    },
    // Same box at both widths would shift the text by a pixel; the thicker border is the focus signal Material uses.
    focused: { borderWidth: 2, borderColor: c.primary, paddingVertical: 7, paddingHorizontal: 11 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    chip: {
      minHeight: 40,
      minWidth: 40,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.outline,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    chipOn: { borderColor: c.primary, backgroundColor: c.primaryContainer },
    chipText: { ...type.small, color: c.onSurface },
    chipTextOn: { ...type.label, color: c.onPrimaryContainer },
    error: { ...type.small, color: c.error },
  }),
);
