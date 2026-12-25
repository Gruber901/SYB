import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type {
  GroupSession,
  GroupSummary,
  GroupView,
  PlayerView,
} from '../session/groupSession';
import { AddPlayerScreen } from './AddPlayerScreen';
import { Button } from './Button';
import { CreateGroupScreen } from './CreateGroupScreen';
import { GroupsScreen } from './GroupsScreen';
import { InviteScreen } from './InviteScreen';
import { ListRow } from './ListRow';
import { PlayerScreen } from './PlayerScreen';
import { shared } from './style';

type GroupScreenProps = {
  session: GroupSession;
  group: GroupView;
  groups: GroupSummary[];
};

type Place =
  | { name: 'players' | 'add-player' | 'invite' | 'groups' | 'create-group' }
  | { name: 'player'; playerId: string };

export function GroupScreen({ session, group, groups }: GroupScreenProps) {
  const [place, setPlace] = useState<Place>({ name: 'players' });
  const goToPlayers = () => setPlace({ name: 'players' });
  const goToGroups = () => setPlace({ name: 'groups' });

  if (place.name === 'add-player') {
    return <AddPlayerScreen session={session} onDone={goToPlayers} />;
  }
  if (place.name === 'invite') {
    return <InviteScreen session={session} group={group} onDone={goToPlayers} />;
  }
  if (place.name === 'groups') {
    return (
      <GroupsScreen
        session={session}
        group={group}
        groups={groups}
        onCreate={() => setPlace({ name: 'create-group' })}
        onDone={goToPlayers}
      />
    );
  }
  if (place.name === 'create-group') {
    return <CreateGroupScreen session={session} onCancel={goToGroups} />;
  }
  if (place.name === 'player') {
    const isSelected = ({ id }: PlayerView) => id === place.playerId;
    const hiddenPlayer = group.hiddenPlayers.find(isSelected);
    const player = hiddenPlayer ?? group.players.find(isSelected);
    // Someone else may have deleted the player; then the list is shown instead.
    if (player) {
      return (
        <PlayerScreen
          session={session}
          player={player}
          isHidden={hiddenPlayer !== undefined}
          onDone={goToPlayers}
        />
      );
    }
  }

  const row = (player: PlayerView) => (
    <ListRow
      key={player.id}
      name={player.name}
      note={playerNote(player)}
      onPress={() => setPlace({ name: 'player', playerId: player.id })}
    />
  );
  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          {group.name}
        </Text>
        <View>
          <Text style={shared.heading}>Players</Text>
          {group.players.map(row)}
        </View>
        {group.hiddenPlayers.length > 0 && (
          <View>
            <Text style={shared.heading}>Hidden players</Text>
            {group.hiddenPlayers.map(row)}
          </View>
        )}
      </ScrollView>
      <Button label="Groups" look="plain" onPress={goToGroups} />
      <Button
        label="Add player"
        look="plain"
        onPress={() => setPlace({ name: 'add-player' })}
      />
      <Button label="Invite friends" onPress={() => setPlace({ name: 'invite' })} />
    </View>
  );
}

function playerNote({ isYou, isCreator }: PlayerView): string {
  return [isYou && 'You', isCreator && 'Creator'].filter(Boolean).join(', ');
}
