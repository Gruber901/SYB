import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { openGroupSession } from './src/openGroupSession';
import { CreateGroupScreen } from './src/screens/CreateGroupScreen';
import { GroupScreen } from './src/screens/GroupScreen';
import { InviteRefusedScreen } from './src/screens/InviteRefusedScreen';
import { JoinScreen } from './src/screens/JoinScreen';
import { LoadingScreen } from './src/screens/LoadingScreen';
import { colors, shared } from './src/screens/style';

const session = openGroupSession();
session.openInviteLink(window.location.href);

export default function App() {
  useEffect(() => session.start(), []);
  const state = useSyncExternalStore(session.subscribe, session.getState);

  // Reloading during an invite returns to it, but not once it is finished with.
  const isInviteDone = state.status === 'group' || state.status === 'no-group';
  useEffect(() => {
    if (isInviteDone) window.history.replaceState(null, '', '/');
  }, [isInviteDone]);

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {state.status === 'loading' && <LoadingScreen />}
      {state.status === 'failed' && (
        <View style={shared.screen}>
          <Text role="alert" style={shared.problem}>
            Your group couldn’t be opened. Check your connection, then reload the page.
          </Text>
        </View>
      )}
      {state.status === 'sign-in-limited' && (
        <View style={shared.screen}>
          <Text role="alert" style={shared.problem}>
            Too many new phones have used this Wi-Fi or network in the last hour. Turn off
            Wi-Fi to use mobile data, then reload the page. Or try again in an hour.
          </Text>
        </View>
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
        <GroupScreen
          key={state.group.id}
          session={session}
          group={state.group}
          groups={state.groups}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
});
