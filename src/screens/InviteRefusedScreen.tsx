import { Text } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { Page, PageScroll } from './Page';
import { shared } from './style';

export function InviteRefusedScreen({ session }: { session: GroupSession }) {
  return (
    <Page main={<Button label="Continue without it" onPress={() => session.dismissInvite()} />}>
      <PageScroll title="This invite doesn’t work">
        <Text style={shared.body}>
          The link may be incomplete, or the group may have changed it. Ask a friend in the
          group for a new one.
        </Text>
      </PageScroll>
    </Page>
  );
}
