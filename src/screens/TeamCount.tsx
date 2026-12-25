import { MIN_TEAMS } from '../session/groupSession';
import { Stepper } from './Stepper';

type TeamCountProps = {
  teamCount: number;
  playerCount: number;
  /** Says the number of teams, and anything that helps in choosing it. */
  label: string;
  disabled?: boolean;
  onChange: (teamCount: number) => void;
};

/** Buttons for having fewer or more teams, as far as there are players for them. */
export function TeamCount(props: TeamCountProps) {
  const { teamCount, playerCount, label, disabled = false, onChange } = props;
  return (
    <Stepper
      label={label}
      back={{
        symbol: '−',
        accessibleLabel: 'Fewer teams',
        disabled: disabled || teamCount <= MIN_TEAMS,
        onPress: () => onChange(teamCount - 1),
      }}
      next={{
        symbol: '+',
        accessibleLabel: 'More teams',
        disabled: disabled || teamCount >= playerCount,
        onPress: () => onChange(teamCount + 1),
      }}
    />
  );
}
