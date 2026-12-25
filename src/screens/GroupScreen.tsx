import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type {
  GroupSession,
  GroupSummary,
  GroupView,
  PlayerView,
} from '../session/groupSession';
import { AddPlayerScreen } from './AddPlayerScreen';
import { AttendanceScreen } from './AttendanceScreen';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { CreateGroupScreen } from './CreateGroupScreen';
import { GameScreen } from './GameScreen';
import { GroupsScreen } from './GroupsScreen';
import { HistoryScreen } from './HistoryScreen';
import { InviteScreen } from './InviteScreen';
import { ListRow } from './ListRow';
import { PlayerScreen } from './PlayerScreen';
import { shared } from './style';
import { TeamsScreen } from './TeamsScreen';

type GroupScreenProps = {
  session: GroupSession;
  group: GroupView;
  groups: GroupSummary[];
};

type Place =
  | { name: 'players' | 'add-player' | 'invite' | 'groups' | 'create-group' }
  | { name: 'teams' | 'history' }
  | { name: 'new-game'; cameFrom: 'players' | 'history' }
  | { name: 'game'; gameId: string }
  | { name: 'attendance'; startsOver: boolean }
  | { name: 'player'; playerId: string };

export function GroupScreen({ session, group, groups }: GroupScreenProps) {
  const [place, setPlace] = useState<Place>({ name: 'players' });
  const goToPlayers = () => setPlace({ name: 'players' });
  const goToTeams = () => setPlace({ name: 'teams' });
  const goToAttendance = () => setPlace({ name: 'attendance', startsOver: false });
  const goToHistory = () => setPlace({ name: 'history' });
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
  if (place.name === 'teams' && group.currentTeams) {
    return (
      <TeamsScreen
        session={session}
        currentTeams={group.currentTeams}
        onChoosePlayers={goToAttendance}
        onStartOver={() => setPlace({ name: 'attendance', startsOver: true })}
        onBack={goToPlayers}
      />
    );
  }
  if (place.name === 'attendance') {
    return (
      <AttendanceScreen
        session={session}
        group={group}
        startsOver={place.startsOver}
        onMade={goToTeams}
        onBack={group.currentTeams ? goToTeams : goToPlayers}
      />
    );
  }
  if (place.name === 'new-game') {
    return (
      <GameScreen
        session={session}
        group={group}
        onSaved={goToHistory}
        onBack={place.cameFrom === 'history' ? goToHistory : goToPlayers}
      />
    );
  }
  const openGame =
    place.name === 'game' ? group.games.find(({ id }) => id === place.gameId) : undefined;
  if (openGame) {
    return (
      <GameScreen
        session={session}
        group={group}
        game={openGame}
        onSaved={goToHistory}
        onBack={goToHistory}
      />
    );
  }
  // Also shown in place of a game that is no longer there.
  if (place.name === 'history' || place.name === 'game') {
    return (
      <HistoryScreen
        games={group.games}
        onOpen={(gameId) => setPlace({ name: 'game', gameId })}
        onRecord={() => setPlace({ name: 'new-game', cameFrom: 'history' })}
        onBack={goToPlayers}
      />
    );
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
      <ButtonPair
        left={<Button label="Groups" look="plain" onPress={goToGroups} />}
        right={
          <Button
            label="Add player"
            look="plain"
            onPress={() => setPlace({ name: 'add-player' })}
          />
        }
      />
      <ButtonPair
        left={
          <Button
            label="Invite"
            look="plain"
            onPress={() => setPlace({ name: 'invite' })}
          />
        }
        right={<Button label="History" look="plain" onPress={goToHistory} />}
      />
      <ButtonPair
        left={
          <Button
            label="Teams"
            // Without teams yet, making them starts with who showed up. Decided here,
            // so that teams made on another phone don't interrupt someone choosing.
            onPress={group.currentTeams ? goToTeams : goToAttendance}
          />
        }
        right={
          <Button
            label="New game"
            onPress={() => setPlace({ name: 'new-game', cameFrom: 'players' })}
          />
        }
      />
    </View>
  );
}

function playerNote({ isYou, isCreator }: PlayerView): string {
  return [isYou && 'You', isCreator && 'Creator'].filter(Boolean).join(', ');
}
