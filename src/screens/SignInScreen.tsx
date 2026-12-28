import { useState } from 'react';
import { Text, View } from 'react-native';

import { type GroupSession, MIN_PASSWORD_LENGTH } from '../session/groupSession';
import { AccountProblemText } from './AccountProblemText';
import { Button } from './Button';
import { ForgotPasswordScreen } from './ForgotPasswordScreen';
import { MainButton } from './MainButton';
import { NameField } from './NameField';
import { Page, PageScroll } from './Page';
import { PasswordField } from './PasswordField';
import { shared } from './style';
import { useAccountAction } from './useAccountAction';

type SignInScreenProps = {
  session: GroupSession;
  /** Whether signing in is on the way to joining a group from an invite link. */
  isOpeningInvite: boolean;
};

/** Shown until someone signs in or creates an account. */
export function SignInScreen({ session, isOpeningInvite }: SignInScreenProps) {
  const [isNew, setIsNew] = useState(false);
  const [isPasswordForgotten, setIsPasswordForgotten] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  /** The new password typed again, to catch a mistake. */
  const [repeated, setRepeated] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const action = useAccountAction();

  // Once signed in, the next page is about to open in place of this one.
  const isBusy = action.saving.isSaving || isSignedIn;
  const missing = describeMissing();
  const signInTitle = isOpeningInvite ? 'Sign in to join' : 'Sign in to Braket';

  function describeMissing(): string | undefined {
    if (email.trim() === '') return 'Type your email';
    if (password === '') return isNew ? 'Choose a password' : 'Type your password';
    if (isNew && password.length < MIN_PASSWORD_LENGTH) {
      return `The password needs at least ${MIN_PASSWORD_LENGTH} characters`;
    }
    if (isNew && repeated === '') return 'Type the password again';
    if (isNew && repeated !== password) return 'The passwords don’t match';
    return undefined;
  }

  async function submit() {
    if (isBusy || missing !== undefined) return;
    setIsSignedIn(
      await action.run(() =>
        isNew ? session.createAccount(email, password) : session.signIn(email, password),
      ),
    );
  }

  function switchPage() {
    setIsNew(!isNew);
    setPassword('');
    setRepeated('');
    action.clearProblem();
  }

  function openForgotPassword() {
    setIsPasswordForgotten(true);
    setPassword('');
    action.clearProblem();
  }

  if (isPasswordForgotten) {
    return (
      <ForgotPasswordScreen
        session={session}
        email={email}
        onChangeEmail={setEmail}
        onBack={() => setIsPasswordForgotten(false)}
      />
    );
  }

  return (
    <Page
      main={
        <MainButton
          label={isNew ? 'Create account' : 'Sign in'}
          missing={missing}
          isSaving={isBusy}
          savingLabel={isNew ? 'Creating account…' : 'Signing in…'}
          onPress={submit}
        />
      }
    >
      <PageScroll title={isNew ? 'Create an account' : signInTitle}>
        {isOpeningInvite && (
          <Text style={shared.body}>
            You’ve been invited to a group. The invite opens once you’re signed in.
          </Text>
        )}
        <Text style={shared.body}>
          {isNew
            ? 'Your account keeps your groups, on any phone or computer. Only you see your email.'
            : 'You stay signed in on this browser.'}
        </Text>
        {/* A form, so that phones offer to save and fill the password. */}
        <View role="form" style={{ gap: 14 }}>
          <NameField
            label="Email"
            id="email"
            value={email}
            onChangeText={setEmail}
            maxLength={undefined}
            editable={!isBusy}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            onSubmitEditing={submit}
          />
          <PasswordField
            // Another field for each page, so that phones don't mix up what they fill.
            key={isNew ? 'new' : 'current'}
            label="Password"
            id={isNew ? 'new-password' : 'current-password'}
            value={password}
            onChangeText={setPassword}
            editable={!isBusy}
            autoComplete={isNew ? 'new-password' : 'current-password'}
            onSubmitEditing={submit}
          />
          {isNew && (
            <PasswordField
              label="Confirm password"
              id="confirm-password"
              value={repeated}
              onChangeText={setRepeated}
              editable={!isBusy}
              autoComplete="new-password"
              onSubmitEditing={submit}
            />
          )}
        </View>
      </PageScroll>
      <AccountProblemText
        action={action}
        failure={isNew ? 'The account wasn’t created.' : 'You aren’t signed in yet.'}
      />
      {!isNew && (
        <Button
          label="Forgot password"
          look="plain"
          disabled={isBusy}
          onPress={openForgotPassword}
        />
      )}
      <Button
        label={isNew ? 'I already have an account' : 'Create an account'}
        look="plain"
        disabled={isBusy}
        onPress={switchPage}
      />
      {isOpeningInvite && (
        <Button
          label="Not now"
          look="plain"
          disabled={isBusy}
          onPress={() => session.dismissInvite()}
        />
      )}
    </Page>
  );
}
