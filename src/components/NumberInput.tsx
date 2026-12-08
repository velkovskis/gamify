import { StyleSheet } from 'react-native';

import { Input } from './form';

/** A short numeric text field; the value stays a string while typing. */
export function NumberInput(props: { value: string; onChange(v: string): void; decimal?: boolean; placeholder?: string }) {
  return (
    <Input
      style={styles.input}
      value={props.value}
      onChangeText={props.onChange}
      keyboardType={props.decimal ? 'decimal-pad' : 'number-pad'}
      placeholder={props.placeholder}
    />
  );
}

const styles = StyleSheet.create({
  input: { alignSelf: 'flex-start', minWidth: 96 },
});
