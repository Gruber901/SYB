import { useState } from 'react';
import { Text, View } from 'react-native';

import { type GroupSession, MIN_PASSWORD_LENGTH } from '../session/groupSession';
import { AccountProblemText } from './AccountProblemText';
import { MainButton } from './MainButton';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { shared } from './style';
import { useAccountAction } from './useAccountAction';

type ChangePasswordScreenProps = {
  session: GroupSession;
  email: string;
  back: PageLink;
};

/** Replaces the password, after checking the current one. */
export function ChangePasswordScreen({ session, email, back }: ChangePasswordScreenProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [isChanged, setIsChanged] = useState(false);
  const action = useAccountAction();
  const { isSaving } = action.saving;
  const missing = describeMissing();

  function describeMissing(): string | undefined {
    if (current === '') return 'Type your current password';
    if (next === '') return 'Choose a new password';
    if (next.length < MIN_PASSWORD_LENGTH) {
      return `The new password needs at least ${MIN_PASSWORD_LENGTH} characters`;
    }
    return undefined;
  }

  async function submit() {
    if (isSaving || missing !== undefined) return;
    setIsChanged(await action.run(() => session.changePassword(current, next)));
  }

  if (isChanged) {
    return (
      <Page back={back}>
        <PageScroll title="Password changed">
          <Text role="status" style={shared.body}>
            Use the new one from now on. Anywhere else you’re signed in will ask for it
            within about an hour.
          </Text>
        </PageScroll>
      </Page>
    );
  }

  return (
    <Page
      back={{ ...back, disabled: isSaving }}
      main={
        <MainButton
          label="Change password"
          missing={missing}
          isSaving={isSaving}
          savingLabel="Changing…"
          onPress={submit}
        />
      }
    >
      <PageScroll title="Change password">
        {/* A form with the email, so that phones offer to save the new password. */}
        <View role="form" style={{ gap: 14 }}>
          <NameField
            label="Email"
            id="email"
            value={email}
            maxLength={undefined}
            editable={false}
            autoComplete="username"
          />
          <NameField
            label="Current password"
            id="current-password"
            value={current}
            onChangeText={setCurrent}
            maxLength={undefined}
            editable={!isSaving}
            secureTextEntry
            autoComplete="current-password"
            onSubmitEditing={submit}
          />
          <NameField
            label="New password"
            id="new-password"
            value={next}
            onChangeText={setNext}
            maxLength={undefined}
            editable={!isSaving}
            secureTextEntry
            autoComplete="new-password"
            onSubmitEditing={submit}
          />
        </View>
      </PageScroll>
      <AccountProblemText action={action} failure="The password wasn’t changed." />
    </Page>
  );
}
