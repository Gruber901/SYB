import { Text, View } from 'react-native';

import { isHomeScreenApp, phone } from '../homeScreen';
import type { GroupView, PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { Page, type PageLink, PageScroll } from './Page';
import { shared } from './style';

type GroupPageScreenProps = {
  group: GroupView;
  onOpenPlayer: (playerId: string) => void;
  onAddPlayer: () => void;
  onInvite: () => void;
  onOpenSettings: () => void;
  onAddToHomeScreen: () => void;
  back: PageLink;
};

/** The group's players, and the way to its invite and settings. */
export function GroupPageScreen(props: GroupPageScreenProps) {
  const { group, onOpenPlayer, onAddPlayer, onInvite } = props;
  const { onOpenSettings, onAddToHomeScreen, back } = props;
  // In an iPhone's home screen app, the page is only for the key.
  const hasPage = phone === 'iphone' || (phone === 'android' && !isHomeScreenApp);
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
      <PageScroll title={group.name} icon="group">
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
        {hasPage && (
          <Button
            label={isHomeScreenApp ? 'Your key' : 'Add to home screen'}
            look="plain"
            onPress={onAddToHomeScreen}
          />
        )}
        <Button label="Group settings" look="plain" onPress={onOpenSettings} />
      </PageScroll>
      <Button label="Add player" look="plain" onPress={onAddPlayer} />
    </Page>
  );
}

function playerNote({ isYou, isCreator }: PlayerView): string {
  return [isYou && 'You', isCreator && 'Creator'].filter(Boolean).join(', ');
}
