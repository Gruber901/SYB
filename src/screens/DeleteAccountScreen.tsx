import { useState } from 'react';
import { Text, View } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { AccountProblemText } from './AccountProblemText';
import { Button } from './Button';
import { Missing } from './Missing';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { PasswordField } from './PasswordField';
import { shared } from './style';
import { useAccountAction } from './useAccountAction';

type DeleteAccountScreenProps = {
  session: GroupSession;
  email: string;
  back: PageLink;
};

/** Warns, asks for the password and deletes the account. The sign-in page then shows. */
export function DeleteAccountScreen({ session, email, back }: DeleteAccountScreenProps) {
  const [password, setPassword] = useState('');
  const action = useAccountAction();
  const { isSaving } = action.saving;

  return (
    <Page
      back={{ ...back, disabled: isSaving }}
      main={
        password === '' ? (
          <Missing text="Type your password to delete your account" />
        ) : (
          <Button
            label={isSaving ? 'Deleting…' : 'Delete my account'}
            look="danger"
            disabled={isSaving}
            onPress={() => action.run(() => session.deleteAccount(password))}
          />
        )
      }
    >
      <PageScroll title="Delete account">
        <Text style={shared.problem}>This can’t be undone.</Text>
        <Text style={shared.body}>
          You leave all your groups. Your friends keep every game, and the leaderboard stays
          as it is. Your name there is hidden, and free for someone to claim. If this stops
          partway, try again to finish it.
        </Text>
        {/* A form with the email, so that phones offer to fill the password. */}
        <View role="form" style={{ gap: 14 }}>
          <NameField
            label="Email"
            id="email"
            value={email}
            maxLength={undefined}
            editable={false}
            autoComplete="username"
          />
          <PasswordField
            label="Password"
            id="current-password"
            value={password}
            onChangeText={setPassword}
            editable={!isSaving}
            autoComplete="current-password"
            // Only the button deletes, so that Enter can't by accident.
            onSubmitEditing={() => {}}
          />
        </View>
      </PageScroll>
      <AccountProblemText
        action={action}
        failure="Your account isn’t deleted yet, though you may have left some groups. Try again to finish."
      />
    </Page>
  );
}
