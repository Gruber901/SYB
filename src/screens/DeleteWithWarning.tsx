import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from './Button';
import { shared } from './style';

type DeleteWithWarningProps = {
  label: string;
  warning: string;
  disabled: boolean;
  onDelete: () => void;
};

/** A delete button that shows a warning and asks again before deleting. */
export function DeleteWithWarning(props: DeleteWithWarningProps) {
  const { label, warning, disabled, onDelete } = props;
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
      <Button label="Yes, delete" look="danger" disabled={disabled} onPress={onDelete} />
      <Button
        label="Cancel"
        look="plain"
        disabled={disabled}
        onPress={() => setIsAsking(false)}
      />
    </View>
  );
}
