import { Text } from 'react-native';

import { shared } from './style';
import type { Saving } from './useSaving';

/** Says when a change failed or is slow, and nothing otherwise. */
export function SavingProblem({
  saving,
  failure,
  slow = 'This is taking a while.',
}: {
  saving: Saving;
  failure: string;
  /** What to say when it is slow, before asking to check the connection. */
  slow?: string;
}) {
  if (saving.hasFailed) {
    return (
      <Text role="alert" style={shared.problem}>
        {failure} Check your connection and try again.
      </Text>
    );
  }
  if (saving.isSlow) {
    return (
      <Text role="alert" style={shared.problem}>
        {slow} Check your connection and keep this page open.
      </Text>
    );
  }
  return null;
}
