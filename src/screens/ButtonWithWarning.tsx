import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from './Button';
import { shared } from './style';

type ButtonWithWarningProps = {
  label: string;
  warning: string;
  /** The button that goes ahead, such as "Yes, delete". */
  confirmLabel: string;
  disabled: boolean;
  onConfirm: () => void;
};

/** A button that shows a warning and asks again before going ahead. */
export function ButtonWithWarning(props: ButtonWithWarningProps) {
  const { label, warning, confirmLabel, disabled, onConfirm } = props;
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking) {
    return (
      <Button
        label={label}
        look="plain"
        disabled={disabled}
        onPress={() => setIsAsking(true)}
      />
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <Text role="alert" style={shared.problem}>
        {warning}
      </Text>
      <Button label={confirmLabel} look="danger" disabled={disabled} onPress={onConfirm} />
      <Button
        label="Cancel"
        look="plain"
        disabled={disabled}
        onPress={() => setIsAsking(false)}
      />
    </View>
  );
}
