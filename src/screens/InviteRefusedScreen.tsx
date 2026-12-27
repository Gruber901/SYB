import { ScrollView, Text, View } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { shared } from './style';

export function InviteRefusedScreen({ session }: { session: GroupSession }) {
  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          This invite doesn’t work
        </Text>
        <Text style={shared.body}>
          The link may be incomplete, or the group may have changed it. Ask a friend in the
          group for a new one.
        </Text>
      </ScrollView>
      <Button label="Continue without it" onPress={() => session.dismissInvite()} />
    </View>
  );
}
