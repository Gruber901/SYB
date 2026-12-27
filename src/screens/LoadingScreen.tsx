import { ScrollView, Text, View } from 'react-native';

import type { GroupSession, SessionState } from '../session/groupSession';
import { Button } from './Button';
import { shared } from './style';
import { useIsSlow } from './useIsSlow';

type LoadingScreenProps = {
  session: GroupSession;
  state: Extract<SessionState, { status: 'loading' }>;
};

/** Says what is needed, and offers a way back, once loading is slow. */
export function LoadingScreen({ session, state }: LoadingScreenProps) {
  const { isOpeningInvite, otherGroups } = state;
  const isSlow = useIsSlow(true);
  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text style={shared.body}>Loading…</Text>
        {isSlow && (
          <Text role="alert" style={shared.problem}>
            {isOpeningInvite
              ? 'Joining a group needs a connection. Check yours and keep this page open. It continues by itself once you’re connected.'
              : 'This is taking a while. Check your connection.'}
          </Text>
        )}
        {isSlow &&
          otherGroups.map(({ id, name }) => (
            <Button
              key={id}
              label={`Open ${name}`}
              look="plain"
              onPress={() => session.openGroup(id)}
            />
          ))}
      </ScrollView>
      {isSlow && isOpeningInvite && (
        <Button label="Not now" look="plain" onPress={() => session.dismissInvite()} />
      )}
    </View>
  );
}
