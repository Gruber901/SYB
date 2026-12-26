import { useState } from 'react';

import { Button } from './Button';
import { Warning } from './Warning';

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
    <Warning
      warning={warning}
      confirmLabel={confirmLabel}
      canConfirm={!disabled}
      canCancel={!disabled}
      onConfirm={onConfirm}
      onCancel={() => setIsAsking(false)}
    />
  );
}
