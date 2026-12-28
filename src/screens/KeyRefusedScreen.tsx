import { Text } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { Page, PageScroll } from './Page';
import { shared } from './style';

export function KeyRefusedScreen({ session }: { session: GroupSession }) {
  return (
    <Page main={<Button label="Continue without it" onPress={() => session.dismissKey()} />}>
      <PageScroll title="This key doesn’t work">
        <Text style={shared.body}>
          It may be incomplete, or it was reset. If you opened this from your home screen,
          delete the icon. Then open Braket in your browser and add it again.
        </Text>
      </PageScroll>
    </Page>
  );
}
