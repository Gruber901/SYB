import { useState } from 'react';
import { Text, View } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { AccountProblemText } from './AccountProblemText';
import { Button } from './Button';
import { MainButton } from './MainButton';
import { NameField } from './NameField';
import { Page, PageScroll } from './Page';
import { shared } from './style';
import { useAccountAction } from './useAccountAction';

type ForgotPasswordScreenProps = {
  session: GroupSession;
  /** Shared with the sign-in page, so that it is typed only once. */
  email: string;
  onChangeEmail: (email: string) => void;
  onBack: () => void;
};

/** Emails a link that sets a new password. */
export function ForgotPasswordScreen({
  session,
  email,
  onChangeEmail,
  onBack,
}: ForgotPasswordScreenProps) {
  const [isSent, setIsSent] = useState(false);
  const action = useAccountAction();
  const { isSaving } = action.saving;
  const missing = email.trim() === '' ? 'Type your email' : undefined;

  async function send() {
    if (isSaving || missing !== undefined) return;
    setIsSent(await action.run(() => session.sendPasswordReset(email)));
  }

  if (isSent) {
    return (
      <Page main={<Button label="Back to sign in" onPress={onBack} />}>
        <PageScroll title="Check your email">
          <Text role="status" style={shared.body}>
            If <Text style={{ fontWeight: '700' }}>{email.trim()}</Text> has an account, we
            sent it a link. Open it to choose a new password, then come back here and sign
            in.
          </Text>
          <Text style={shared.body}>If it isn’t there, look in your spam folder.</Text>
        </PageScroll>
      </Page>
    );
  }

  return (
    <Page
      main={
        <MainButton
          label="Send link"
          missing={missing}
          isSaving={isSaving}
          savingLabel="Sending…"
          onPress={send}
        />
      }
    >
      <PageScroll title="Forgot password">
        <Text style={shared.body}>We’ll email you a link to choose a new one.</Text>
        <View role="form">
          <NameField
            label="Email"
            id="email"
            value={email}
            onChangeText={onChangeEmail}
            maxLength={undefined}
            editable={!isSaving}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            onSubmitEditing={send}
          />
        </View>
      </PageScroll>
      <AccountProblemText action={action} failure="The link wasn’t sent." />
      <Button label="Back to sign in" look="plain" disabled={isSaving} onPress={onBack} />
    </Page>
  );
}
