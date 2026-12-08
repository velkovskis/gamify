import { ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Every screen's scroll container: keeps the last buttons clear of the Android navigation bar (bottom safe-area inset). */
export function Screen({ contentContainerStyle, ...props }: ScrollViewProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      {...props}
      contentContainerStyle={[{ padding: 16 }, contentContainerStyle, { paddingBottom: 16 + bottom }]}
    />
  );
}
