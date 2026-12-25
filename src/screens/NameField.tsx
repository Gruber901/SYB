import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { MAX_NAME_LENGTH } from '../session/groupSession';
import { shared } from './style';

export function NameField({ label, ...inputProps }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={shared.heading}>{label}</Text>
      <TextInput
        aria-label={label}
        style={shared.input}
        maxLength={MAX_NAME_LENGTH}
        {...inputProps}
      />
    </View>
  );
}
