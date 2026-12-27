import { Text, View } from 'react-native';

import type { GroupView, PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ListRow } from './ListRow';
import { Page, type PageLink, PageScroll } from './Page';
import { shared } from './style';

type GroupPageScreenProps = {
  group: GroupView;
  onOpenPlayer: (playerId: string) => void;
  onAddPlayer: () => void;
  onInvite: () => void;
  onSwitchGroup: () => void;
  onOpenSettings: () => void;
  back: PageLink;
};

/** The group's players, and the way to its invite, its settings and other groups. */
export function GroupPageScreen(props: GroupPageScreenProps) {
  const { group, onOpenPlayer, onAddPlayer, onInvite, onSwitchGroup } = props;
  const { onOpenSettings, back } = props;
  const row = (player: PlayerView) => (
    <ListRow
      key={player.id}
      name={player.name}
      note={playerNote(player)}
      onPress={() => onOpenPlayer(player.id)}
    />
  );
  return (
    <Page back={back} main={<Button label="Invite friends" onPress={onInvite} />}>
      <PageScroll title={group.name}>
        <View>
          <Text role="heading" style={shared.heading}>Players</Text>
          {group.players.map(row)}
        </View>
        {group.hiddenPlayers.length > 0 && (
          <View>
            <Text role="heading" style={shared.heading}>Hidden players</Text>
            {group.hiddenPlayers.map(row)}
          </View>
        )}
        {/* At the end, away from what is used every day. */}
        <Button label="Group settings" look="plain" onPress={onOpenSettings} />
      </PageScroll>
      <ButtonPair
        left={<Button label="Switch group" look="plain" onPress={onSwitchGroup} />}
        right={<Button label="Add player" look="plain" onPress={onAddPlayer} />}
      />
    </Page>
  );
}

function playerNote({ isYou, isCreator }: PlayerView): string {
  return [isYou && 'You', isCreator && 'Creator'].filter(Boolean).join(', ');
}
