import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Button } from './Button';
import { shared } from './style';

type PasswordFieldProps = {
  label: string;
  id: string;
  value: string;
  onChangeText: (password: string) => void;
  editable: boolean;
  /** Tells phones whether to fill the saved password or to offer a new one. */
  autoComplete: 'current-password' | 'new-password';
  onSubmitEditing: () => void;
};

/** A field for a password, with a button that shows what was typed. */
export function PasswordField({ label, ...inputProps }: PasswordFieldProps) {
  const [isShown, setIsShown] = useState(false);
  const action = isShown ? 'Hide' : 'Show';
  return (
    <View style={{ gap: 8 }}>
      <Text style={shared.heading}>{label}</Text>
      <View style={shared.titleRow}>
        <TextInput
          aria-label={label}
          // Otherwise the field keeps its own width, and pushes the button off the page.
          style={[shared.input, shared.besideButton, { minWidth: 0 }]}
          secureTextEntry={!isShown}
          autoCapitalize="none"
          autoCorrect={false}
          {...inputProps}
        />
        <Button
          label={action}
          accessibleLabel={`${action} ${label.toLowerCase()}`}
          look="plain"
          onPress={() => setIsShown(!isShown)}
        />
      </View>
    </View>
  );
}
