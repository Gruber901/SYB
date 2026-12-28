import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type { CreatedGroup, GroupSession } from '../session/groupSession';
import { AccountProblemText } from './AccountProblemText';
import { Button } from './Button';
import { Choice } from './Choice';
import { Missing } from './Missing';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { PasswordField } from './PasswordField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useAccountAction } from './useAccountAction';
import { useSaving } from './useSaving';

type DeleteAccountScreenProps = {
  session: GroupSession;
  email: string;
  back: PageLink;
};

/**
 * Warns, settles the groups this person created, asks for the password and deletes the
 * account. The sign-in page then shows.
 */
export function DeleteAccountScreen({ session, email, back }: DeleteAccountScreenProps) {
  const [password, setPassword] = useState('');
  const action = useAccountAction();
  const { isSaving } = action.saving;
  /** The groups this person created, once loaded. */
  const [groups, setGroups] = useState<CreatedGroup[]>();
  const loading = useSaving();
  /** The player ID of the new creator picked for each group, by its ID. */
  const [picked, setPicked] = useState<Record<string, string>>({});

  const load = () => loading.save(async () => setGroups(await session.loadCreatedGroups()));
  useEffect(() => {
    load();
    // Only when the screen opens; after a failure, the person tries again.
  }, []);

  const toPassOn = groups?.filter(({ others }) => others.length > 0) ?? [];
  const toDelete = groups?.filter(({ others }) => others.length === 0) ?? [];
  const missing = describeMissing();

  function describeMissing(): string | undefined {
    if (!groups) return 'Loading your groups…';
    // Someone who was picked may have left since.
    const unsettled = toPassOn.find(
      ({ id, others }) => !others.some((other) => other.id === picked[id]),
    );
    if (unsettled) return `Pick who takes over ${unsettled.name}`;
    if (password === '') return 'Type your password to delete your account';
    return undefined;
  }

  async function submit() {
    const settled = { ...picked, ...Object.fromEntries(toDelete.map(({ id }) => [id, null])) };
    // Some groups may be settled by now, or have changed.
    if (!(await action.run(() => session.deleteAccount(password, settled)))) load();
  }

  return (
    <Page
      back={{ ...back, disabled: isSaving }}
      main={
        !groups && loading.hasFailed ? (
          <Button label="Try again" onPress={load} />
        ) : missing !== undefined ? (
          <Missing text={missing} />
        ) : (
          <Button
            label={isSaving ? 'Deleting…' : 'Delete my account'}
            look="danger"
            disabled={isSaving}
            onPress={submit}
          />
        )
      }
    >
      <PageScroll title="Delete account">
        <Text style={shared.problem}>This can’t be undone.</Text>
        <Text style={shared.body}>
          You leave all your groups. Your friends there keep every game, and the leaderboard
          stays as it is. Your name there is hidden, and free for someone to claim. If this stops
          partway, try again to finish it.
        </Text>
        {toDelete.length > 0 && (
          <Text style={shared.problem}>
            Nobody else is a member of {toDelete.map(({ name }) => name).join(', ')}, so this
            deletes {toDelete.length === 1 ? 'that group' : 'those groups'} and every game in{' '}
            {toDelete.length === 1 ? 'it' : 'them'}.
          </Text>
        )}
        {toPassOn.map(({ id, name, others }) => (
          <View key={id} role="group" aria-label={name} style={{ gap: 14 }}>
            <Text style={shared.heading}>Who takes over {name}?</Text>
            <View style={shared.grid}>
              {others.map((other) => (
                <Choice
                  key={other.id}
                  label={other.name}
                  isChosen={other.id === picked[id]}
                  disabled={isSaving}
                  onPress={() => setPicked({ ...picked, [id]: other.id })}
                />
              ))}
            </View>
          </View>
        ))}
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
      {!groups && (
        <SavingProblem saving={loading} failure="Your groups couldn’t be loaded." />
      )}
      <AccountProblemText
        action={action}
        failure="Your account isn’t deleted yet, though you may have left some groups. Try again to finish."
      />
    </Page>
  );
}
