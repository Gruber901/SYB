import { Text, View } from 'react-native';

import { Button } from './Button';
import { shared } from './style';

type WarningProps = {
  warning: string;
  confirmLabel: string;
  canConfirm: boolean;
  canCancel: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** A warning with a button that goes ahead and one that doesn't. */
export function Warning(props: WarningProps) {
  const { warning, confirmLabel, canConfirm, canCancel, onConfirm, onCancel } = props;
  return (
    <View style={{ gap: 12 }}>
      <Text role="alert" style={shared.problem}>
        {warning}
      </Text>
      <Button
        label={confirmLabel}
        look="danger"
        disabled={!canConfirm}
        onPress={onConfirm}
      />
      <Button label="Cancel" look="plain" disabled={!canCancel} onPress={onCancel} />
    </View>
  );
}
