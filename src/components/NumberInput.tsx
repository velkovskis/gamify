import { StyleSheet, TextInput } from 'react-native';

/** A short numeric text field; the value stays a string while typing. */
export function NumberInput(props: { value: string; onChange(v: string): void; decimal?: boolean; placeholder?: string }) {
  return (
    <TextInput
      style={styles.input}
      value={props.value}
      onChangeText={props.onChange}
      keyboardType={props.decimal ? 'decimal-pad' : 'number-pad'}
      placeholder={props.placeholder}
    />
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderColor: '#ced4da', borderRadius: 8, padding: 8, minWidth: 72 },
});
