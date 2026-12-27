import { Button } from './Button';
import { Missing } from './Missing';

type MainButtonProps = {
  label: string;
  /** What is still needed, shown in place of the button. */
  missing?: string;
  isSaving: boolean;
  savingLabel?: string;
  /** For anything besides saving that has to wait. */
  disabled?: boolean;
  onPress: () => void;
};

/** A page's main button when it saves something, or what is missing before it can. */
export function MainButton(props: MainButtonProps) {
  const { label, missing, isSaving, savingLabel = 'Saving…', disabled, onPress } = props;
  // What was saved can arrive before saving ends, and then it isn't a change any more.
  if (missing !== undefined && !isSaving) return <Missing text={missing} />;
  return (
    <Button
      label={isSaving ? savingLabel : label}
      disabled={isSaving || disabled}
      onPress={onPress}
    />
  );
}
