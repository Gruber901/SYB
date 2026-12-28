import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';

import { openGroupSession } from './src/openGroupSession';
import { registerServiceWorker } from './src/registerServiceWorker';
import { restartAfterBreak } from './src/restartAfterBreak';
import { CreateGroupScreen } from './src/screens/CreateGroupScreen';
import { GroupScreen } from './src/screens/GroupScreen';
import { InviteRefusedScreen } from './src/screens/InviteRefusedScreen';
import { JoinScreen } from './src/screens/JoinScreen';
import { LoadingScreen } from './src/screens/LoadingScreen';
import { ProblemScreen } from './src/screens/ProblemScreen';
import { SharingNotice } from './src/screens/SharingNotice';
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
  const isInviteDone = state.status === 'group' || state.status === 'no-group';
  useEffect(() => {
    if (isInviteDone) window.history.replaceState(null, '', '/');
  }, [isInviteDone]);

  return (
    <View style={shared.app}>
      <StatusBar style="dark" />
      {state.status === 'loading' && <LoadingScreen session={session} state={state} />}
      {state.status === 'failed' && (
        <ProblemScreen problem="Your group couldn’t be opened. Check your connection, then try again." />
      )}
      {state.status === 'needs-connection' && (
        <ProblemScreen
          problem={
            state.isOpeningInvite
              ? 'Joining a group needs a connection. Connect to the internet, then try again.'
              : 'The first time you open the app on this phone, it needs a connection. Connect to the internet, then try again.'
          }
        />
      )}
      {state.status === 'sign-in-limited' && (
        <ProblemScreen problem="Too many new phones have used this Wi-Fi or network in the last hour. Turn off Wi-Fi to use mobile data, then try again. Or try again in an hour." />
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
