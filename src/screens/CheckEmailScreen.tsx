import { useState } from 'react';
import { Text } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { AccountProblemText } from './AccountProblemText';
import { Button } from './Button';
import { Page, PageScroll } from './Page';
import { shared } from './style';
import { useAccountAction } from './useAccountAction';

type CheckEmailScreenProps = {
  session: GroupSession;
  email: string;
  isEmailUnsent: boolean;
};

/** Shown until the email of a new account is confirmed. It is then replaced by itself. */
export function CheckEmailScreen({
  session,
  email,
  isEmailUnsent,
}: CheckEmailScreenProps) {
  const [isSentAgain, setIsSentAgain] = useState(false);
  const action = useAccountAction();
  const { isSaving } = action.saving;

  async function sendAgain() {
    setIsSentAgain(false);
    setIsSentAgain(await action.run(session.sendConfirmation));
  }

  return (
    <Page>
      <PageScroll title="Check your email">
        {isEmailUnsent ? (
          <Text role="alert" style={shared.problem}>
            The link couldn’t be sent to {email}. Check your connection, then tap “Send
            again”.
          </Text>
        ) : (
          <>
            <Text style={shared.body}>
              We sent a link to <Text style={{ fontWeight: '700' }}>{email}</Text>. Open it
              to confirm your address. This page then continues by itself.
            </Text>
            <Text style={shared.body}>If it isn’t there, look in your spam folder.</Text>
          </>
        )}
        {isSentAgain && (
          <Text role="status" style={shared.body}>
            Sent again. Use the link in the newest email.
          </Text>
        )}
      </PageScroll>
      <AccountProblemText action={action} failure="That didn’t work." />
      <Button
        label="Send again"
        look="plain"
        disabled={isSaving}
        onPress={sendAgain}
      />
      <Button
        label="Use a different email"
        look="plain"
        disabled={isSaving}
        onPress={() => action.run(session.discardAccount)}
      />
    </Page>
  );
}
