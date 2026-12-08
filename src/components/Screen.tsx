import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Every screen's scroll container: keeps the last buttons clear of the Android navigation bar (bottom safe-area inset).
 * `footer` stays pinned under the scrolling content.
 */
export function Screen({ contentContainerStyle, footer, ...props }: ScrollViewProps & { footer?: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  const scroll = (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      {...props}
      contentContainerStyle={[styles.content, contentContainerStyle, { paddingBottom: 16 + (footer ? 0 : bottom) }]}
    />
  );
  if (!footer) return scroll;
  return (
    <View style={styles.fill}>
      {scroll}
      <View style={[styles.footer, { paddingBottom: 16 + bottom }]}>{footer}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, gap: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
});
