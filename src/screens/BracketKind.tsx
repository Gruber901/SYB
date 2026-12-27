import { View } from 'react-native';

import { ButtonPair } from './ButtonPair';
import { Choice } from './Choice';

type BracketKindProps = {
  isBowl: boolean;
  disabled: boolean;
  onChange: (isBowl: boolean) => void;
};

/** Asks which kind of bracket to start. */
export function BracketKind({ isBowl, disabled, onChange }: BracketKindProps) {
  const kind = (label: string, isBowlKind: boolean) => (
    <Choice
      label={label}
      isChosen={isBowl === isBowlKind}
      disabled={disabled}
      onPress={() => isBowl !== isBowlKind && onChange(isBowlKind)}
    />
  );
  return (
    <View role="group" aria-label="Kind of bracket">
      <ButtonPair left={kind('Teams', false)} right={kind('Steve Young Bowl', true)} />
    </View>
  );
}
