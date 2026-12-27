import { View } from 'react-native';

import type { GroupSession, GroupSummary, GroupView } from '../session/groupSession';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { Page, type PageLink, PageScroll } from './Page';

type GroupsScreenProps = {
  session: GroupSession;
  group: GroupView;
  groups: GroupSummary[];
  onCreate: () => void;
  back: PageLink;
};

/** Switches between groups. */
export function GroupsScreen({ session, group, groups, onCreate, back }: GroupsScreenProps) {
  return (
    <Page back={back} main={<Button label="Create another group" onPress={onCreate} />}>
      <PageScroll title="Your groups">
        <View>
          {groups.map(({ id, name }) => (
            <ListRow
              key={id}
              name={name}
              note={id === group.id ? 'Open' : undefined}
              onPress={() => (id === group.id ? back.onPress() : session.openGroup(id))}
            />
          ))}
        </View>
      </PageScroll>
    </Page>
  );
}
