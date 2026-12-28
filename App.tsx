import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';

import { openGroupSession } from './src/openGroupSession';
import { registerServiceWorker } from './src/registerServiceWorker';
import { restartAfterBreak } from './src/restartAfterBreak';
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
      {state.status === 'loading' && <LoadingScreen session={session} state={state} />}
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
      {state.status === 'no-group' && <CreateGroupScreen session={session} />}
      {state.status === 'invited' && (
        <JoinScreen
          session={session}
          groupName={state.groupName}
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
          <GroupScreen
            key={state.group.id}
            session={session}
            group={state.group}
            groups={state.groups}
            email={state.email}
            hasUnsharedChanges={state.hasUnsharedChanges}
            startsOnGroupPage={state.group.id === chosenGroupId}
            onOpenGroup={(groupId) => {
              setChosenGroupId(groupId);
              session.openGroup(groupId);
            }}
          />
        </>
      )}
    </View>
  );
}
