import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupSummary, GroupView } from '../session/groupSession';
import { Button } from './Button';
import { Icon } from './Icon';
import { Page, PageScroll } from './Page';
import { colors, shared } from './style';

type GroupsScreenProps = {
  /** The one that is open. */
  group: GroupView;
  groups: GroupSummary[];
  onOpen: (groupId: string) => void;
  onCreate: () => void;
  onOpenAccount: () => void;
};

/** Lists every group this person is in. */
export function GroupsScreen(props: GroupsScreenProps) {
  const { group, groups, onOpen, onCreate, onOpenAccount } = props;
  return (
    <Page main={<Button label="Create another group" onPress={onCreate} />}>
      <PageScroll title="Groups" icon="group">
        <View>
          {groups.map(({ id, name }) => (
            <Pressable key={id} role="button" onPress={() => onOpen(id)} style={styles.row}>
              <View style={styles.badge}>
                <Icon name="group" color={colors.actionText} />
              </View>
              <Text style={[shared.body, styles.name]}>{name}</Text>
              {id === group.id && <Text style={[shared.body, styles.note]}>Open</Text>}
            </Pressable>
          ))}
        </View>
      </PageScroll>
      <Button label="Account" look="plain" onPress={onOpenAccount} />
    </Page>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.action,
  },
  name: { flex: 1, fontWeight: '700' },
  note: { color: colors.secondary },
});
