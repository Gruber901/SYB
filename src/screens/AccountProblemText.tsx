import { Text } from 'react-native';

import type { AccountProblem } from '../session/groupSession';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import type { AccountAction } from './useAccountAction';

const DESCRIPTIONS: Record<AccountProblem, string> = {
  'wrong-email-or-password':
    'That email and password don’t match an account. Check both and try again.',
  'wrong-password': 'That isn’t your current password. Check it and try again.',
  'email-in-use': 'That email already has an account. Sign in with it instead.',
  'invalid-email': 'That isn’t an email address. Check it and try again.',
  'no-connection': 'This needs a connection. Connect to the internet, then try again.',
  'unshared-changes':
    'Some of your changes haven’t been shared yet. Connect to the internet and wait until they are, then try again.',
  'unsettled-groups':
    'The groups you created, or who is in them, have changed. Check them above, then try again.',
  'too-many-tries': 'That was tried too many times. Wait a few minutes, then try again.',
};

type AccountProblemTextProps = {
  action: AccountAction;
  /** What to say when it isn't known why. */
  failure: string;
};

/** Says why something about an account didn't work, or is slow, and nothing otherwise. */
export function AccountProblemText({ action, failure }: AccountProblemTextProps) {
  const { problem, saving } = action;
  if (!problem) return <SavingProblem saving={saving} failure={failure} />;
  return (
    <Text role="alert" style={shared.problem}>
      {DESCRIPTIONS[problem]}
    </Text>
  );
}
