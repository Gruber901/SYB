import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';

import { openGroupSession } from './src/openGroupSession';
import { registerServiceWorker } from './src/registerServiceWorker';
import { restartAfterBreak } from './src/restartAfterBreak';
import { AccountPages } from './src/screens/AccountPages';
import { CheckEmailScreen } from './src/screens/CheckEmailScreen';
import { CreateGroupScreen } from './src/screens/CreateGroupScreen';
import { GroupScreen } from './src/screens/GroupScreen';
import { InviteRefusedScreen } from './src/screens/InviteRefusedScreen';
import { JoinScreen } from './src/screens/JoinScreen';
import { LoadingScreen } from './src/screens/LoadingScreen';
import { ProblemScreen } from './src/screens/ProblemScreen';
import { SharingNotice } from './src/screens/SharingNotice';
import { SignInScreen } from './src/screens/SignInScreen';
import { shared } from './src/screens/style';

const session = openGroupSession();
session.openInviteLink(window.location.href);
registerServiceWorker();
restartAfterBreak();

export default function App() {
  useEffect(() => session.start(), []);
  const state = useSyncExternalStore(session.subscribe, session.getState);

  /** The group last chosen in Groups, which opens on its own page. */
  const [chosenGroupId, setChosenGroupId] = useState<string>();

  /**
   * The email of whose account is open, in place of the other pages. Kept here, since deleting it leaves the
   * groups one by one, and what goes wrong meanwhile must still show.
   */
  const [accountEmail, setAccountEmail] = useState<string>();
  const isSignedIn = state.status !== 'signed-out' && state.status !== 'unconfirmed';
  useEffect(() => {
    if (!isSignedIn) setAccountEmail(undefined);
  }, [isSignedIn]);
  const isAccountOpen =
    isSignedIn && state.status !== 'failed' && accountEmail !== undefined;

  // Reloading during an invite returns to it, but not once it is finished with.
  const isInviteDone =
    state.status === 'group' ||
    state.status === 'no-group' ||
    (state.status === 'signed-out' && !state.isOpeningInvite);
  useEffect(() => {
    if (isInviteDone) window.history.replaceState(null, '', '/');
  }, [isInviteDone]);

  return (
    <View style={shared.app}>
      <StatusBar style="dark" />
      {state.status === 'loading' && !isAccountOpen && <LoadingScreen session={session} state={state} />}
      {state.status === 'signed-out' && (
        <SignInScreen session={session} isOpeningInvite={state.isOpeningInvite} />
      )}
      {state.status === 'unconfirmed' && (
        <CheckEmailScreen
          session={session}
          email={state.email}
          isEmailUnsent={state.isEmailUnsent}
        />
      )}
      {state.status === 'failed' && (
        <ProblemScreen problem="Your group couldn’t be opened. Check your connection, then try again." />
      )}
      {state.status === 'no-group' && !isAccountOpen && (
        <CreateGroupScreen
          session={session}
          onOpenAccount={() => setAccountEmail(state.email)}
        />
      )}
      {state.status === 'invited' && (
        <JoinScreen
          session={session}
          groupName={state.groupName}
          groupType={state.groupType}
          players={state.players}
        />
      )}
      {state.status === 'invite-refused' && <InviteRefusedScreen session={session} />}
      {state.status === 'group' && (
        <>
          <SharingNotice
            hasUnsharedChanges={state.hasUnsharedChanges}
            wasChangeRefused={state.wasChangeRefused}
            onDismissRefused={session.dismissRefusedChange}
          />
          {/* Kept while the account is open, so that Back returns to the same page. */}
          <View style={isAccountOpen ? { display: 'none' } : { flex: 1 }}>
            <GroupScreen
              key={state.group.id}
              session={session}
              group={state.group}
              groups={state.groups}
              startsOnGroupPage={state.group.id === chosenGroupId}
              onOpenGroup={(groupId) => {
                setChosenGroupId(groupId);
                session.openGroup(groupId);
              }}
              onOpenAccount={() => setAccountEmail(state.email)}
            />
          </View>
        </>
      )}
      {isAccountOpen && (
        <AccountPages
          session={session}
          email={accountEmail}
          hasUnsharedChanges={'hasUnsharedChanges' in state && state.hasUnsharedChanges}
          back={{
            label: state.status === 'no-group' ? 'Create a group' : 'Groups',
            onPress: () => setAccountEmail(undefined),
          }}
        />
      )}
    </View>
  );
}
