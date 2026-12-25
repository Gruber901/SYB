import { TextInput } from 'react-native';

import { shared } from './style';

type NumberInputProps = {
  accessibleLabel: string;
  /** Digits only, or empty. */
  value: string;
  placeholder?: string;
  onChange: (digits: string) => void;
};

/** Takes a whole number from 0 up, with the phone's number keys. */
export function NumberInput(props: NumberInputProps) {
  const { accessibleLabel, value, placeholder, onChange } = props;
  return (
    <TextInput
      aria-label={accessibleLabel}
      style={shared.input}
      inputMode="numeric"
      maxLength={4}
      autoComplete="off"
      placeholder={placeholder}
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, ''))}
    />
  );
}
