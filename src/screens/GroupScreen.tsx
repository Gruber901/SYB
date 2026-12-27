import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type {
  GameView,
  GroupSession,
  GroupSummary,
  GroupView,
  MatchPosition,
  PlayerView,
  Sides,
  TeamView,
} from '../session/groupSession';
import { AddPlayerScreen } from './AddPlayerScreen';
import { AttendanceScreen } from './AttendanceScreen';
import { BracketScreen } from './BracketScreen';
import { BracketsScreen } from './BracketsScreen';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { CreateGroupScreen } from './CreateGroupScreen';
import { GameScreen } from './GameScreen';
import { GroupsScreen } from './GroupsScreen';
import { HistoryScreen } from './HistoryScreen';
import { InviteScreen } from './InviteScreen';
import { LeaderboardScreen, type Period } from './LeaderboardScreen';
import { LeaveBowlScreen } from './LeaveBowlScreen';
import { ListRow } from './ListRow';
import { MatchScreen } from './MatchScreen';
import { MatchupScreen } from './MatchupScreen';
import { NewBowlScreen } from './NewBowlScreen';
import { NewBracketScreen } from './NewBracketScreen';
import { PickSidesScreen } from './PickSidesScreen';
import { PickTeamsScreen } from './PickTeamsScreen';
import { PlayerScreen } from './PlayerScreen';
import { RecentlyDeletedScreen } from './RecentlyDeletedScreen';
import { StartingTotalsScreen } from './StartingTotalsScreen';
import { shared } from './style';
import { TeamsScreen } from './TeamsScreen';

type GroupScreenProps = {
  session: GroupSession;
  group: GroupView;
  groups: GroupSummary[];
};

/** Places that need nothing else to be known about them. */
type SimplePlace =
  | 'players'
  | 'add-player'
  | 'invite'
  | 'groups'
  | 'create-group'
  | 'teams'
  | 'pick-teams'
  | 'leaderboard'
  | 'brackets'
  | 'new-bracket'
  | 'new-bowl'
  | 'history'
  | 'recently-deleted';

type Place =
  /** `isGameSaved` is for the teams, on coming back from recording their game. */
  | { name: SimplePlace; isGameSaved?: boolean }
  | { name: 'new-game'; cameFrom: 'players' | 'history' }
  | { name: 'new-game'; cameFrom: 'teams' | 'pick-teams'; teams: Sides<TeamView> }
  | { name: 'game'; gameId: string }
  | BracketPlace
  | {
      name: 'match' | 'pick-sides';
      bracketId: string;
      position: MatchPosition;
      back: Place;
    }
  | { name: 'leave-bowl'; bracketId: string; back: BracketPlace }
  | { name: 'attendance'; startsOver: boolean }
  | {
      name: 'player' | 'starting-totals';
      playerId: string;
      cameFrom: 'players' | 'leaderboard';
    };

type BracketPlace = {
  name: 'bracket';
  bracketId: string;
  /** The round to show first, on coming back from one of its matches. */
  startRound?: number;
  cameFrom: 'brackets' | 'history';
};

export function GroupScreen({ session, group, groups }: GroupScreenProps) {
  const [place, setPlace] = useState<Place>({ name: 'players' });
  // Kept here, so that coming back from a player shows the same leaderboard.
  const [period, setPeriod] = useState<Period>({ isAllTime: true });
  const goToPlayers = () => setPlace({ name: 'players' });
  const goToTeams = () => setPlace({ name: 'teams' });
  const goToAttendance = () => setPlace({ name: 'attendance', startsOver: false });
  const goToHistory = () => setPlace({ name: 'history' });
  const goToBrackets = () => setPlace({ name: 'brackets' });
  const goToGroups = () => setPlace({ name: 'groups' });

  const openNewBracket = (bracketId: string) =>
    setPlace({ name: 'bracket', bracketId, cameFrom: 'brackets' });

  function openFromHistory({ id, bracketMatch }: GameView) {
    if (!bracketMatch) return setPlace({ name: 'game', gameId: id });
    const { bracketId, round, slot } = bracketMatch;
    const bracket = group.brackets.find((b) => b.id === bracketId);
    if (bracket?.rounds[round][slot].game?.id === id) {
      const back: Place = { name: 'history' };
      return setPlace({ name: 'match', bracketId, position: { round, slot }, back });
    }
    // An earlier result has changed since, so the match is now between other teams.
    setPlace({ name: 'bracket', bracketId, startRound: round, cameFrom: 'history' });
  }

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
        isGameSaved={place.isGameSaved ?? false}
        onChoosePlayers={goToAttendance}
        onStartOver={() => setPlace({ name: 'attendance', startsOver: true })}
        onPlay={(teams) => setPlace({ name: 'new-game', cameFrom: 'teams', teams })}
        onPickTeams={() => setPlace({ name: 'pick-teams' })}
        onBack={goToPlayers}
      />
    );
  }
  if (place.name === 'pick-teams' && group.currentTeams) {
    return (
      <PickTeamsScreen
        playable={group.currentTeams.playable}
        onPicked={(teams) => setPlace({ name: 'new-game', cameFrom: 'pick-teams', teams })}
        onBack={goToTeams}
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
    const teams = 'teams' in place ? place.teams : undefined;
    return (
      <GameScreen
        session={session}
        group={group}
        teams={teams}
        // Back to the teams, so that a rematch takes few taps.
        onDone={
          teams ? () => setPlace({ name: 'teams', isGameSaved: true }) : goToHistory
        }
        onBack={() => setPlace({ name: place.cameFrom })}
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
        onDone={goToHistory}
        onBack={goToHistory}
      />
    );
  }
  // The game was deleted, perhaps on another phone. Leaving it here keeps it from
  // opening again by itself if someone restores it.
  if (place.name === 'game') {
    goToHistory();
    return null;
  }
  if (place.name === 'leaderboard') {
    return (
      <LeaderboardScreen
        session={session}
        group={group}
        period={period}
        onChangePeriod={setPeriod}
        onOpenPlayer={(playerId) =>
          setPlace({ name: 'player', playerId, cameFrom: 'leaderboard' })
        }
        onBack={goToPlayers}
      />
    );
  }
  if (place.name === 'brackets') {
    return (
      <BracketsScreen
        brackets={group.brackets}
        onOpen={(bracketId) =>
          setPlace({ name: 'bracket', bracketId, cameFrom: 'brackets' })
        }
        onCreate={() => setPlace({ name: 'new-bracket' })}
        onBack={goToPlayers}
      />
    );
  }
  if (place.name === 'new-bracket') {
    return (
      <NewBracketScreen
        session={session}
        group={group}
        onChooseBowl={() => setPlace({ name: 'new-bowl' })}
        onCreated={openNewBracket}
        onBack={goToBrackets}
      />
    );
  }
  if (place.name === 'new-bowl') {
    return (
      <NewBowlScreen
        session={session}
        group={group}
        onChooseTeams={() => setPlace({ name: 'new-bracket' })}
        onCreated={openNewBracket}
        onBack={goToBrackets}
      />
    );
  }
  if (place.name === 'bracket') {
    const goBack = () => setPlace({ name: place.cameFrom });
    const bracket = group.brackets.find(({ id }) => id === place.bracketId);
    if (bracket) {
      const openMatch = (name: 'match' | 'pick-sides', position: MatchPosition) =>
        setPlace({
          name,
          bracketId: bracket.id,
          position,
          back: { ...place, startRound: position.round },
        });
      return (
        <BracketScreen
          session={session}
          bracket={bracket}
          startRound={place.startRound}
          onOpenMatch={(position) => openMatch('match', position)}
          onPickSides={(position) => openMatch('pick-sides', position)}
          onLeave={() =>
            setPlace({ name: 'leave-bowl', bracketId: bracket.id, back: place })
          }
          onDeleted={goBack}
          onBack={goBack}
        />
      );
    }
    // It was deleted, perhaps on another phone, or the database refused it after it
    // was made here.
    goBack();
    return null;
  }
  if (place.name === 'leave-bowl') {
    // Leaving out the round shows the one being played, which may be another now.
    const goBack = () => setPlace({ ...place.back, startRound: undefined });
    const bowl = group.brackets.find(({ id }) => id === place.bracketId);
    if (bowl && !bowl.champion) {
      return <LeaveBowlScreen session={session} bowl={bowl} onDone={goBack} onBack={goBack} />;
    }
    // It was finished or deleted, perhaps on another phone.
    goBack();
    return null;
  }
  if (place.name === 'match' || place.name === 'pick-sides') {
    const { position, back } = place;
    const goBack = () => setPlace(back);
    const bracket = group.brackets.find(({ id }) => id === place.bracketId);
    const match = bracket?.rounds[position.round][position.slot];
    if (bracket && match?.sides.a && match.sides.b) {
      const teams = { a: match.sides.a, b: match.sides.b };
      if (place.name === 'pick-sides') {
        if (match.matchup?.canPickSides) {
          return (
            <PickSidesScreen
              // Starts over if a correction on another phone changes who plays, or if
              // someone who could be picked leaves.
              key={`${teams.a.id} ${teams.b.id} ${match.matchup.available.length}`}
              session={session}
              bowl={bracket}
              position={position}
              quarterbacks={teams}
              matchup={match.matchup}
              onDone={goBack}
              onBack={goBack}
            />
          );
        }
        // Another phone recorded a drive, or a quarterback left, so the sides can't change.
        goBack();
        return null;
      }
      if (match.matchup) {
        return (
          <MatchupScreen
            key={`${teams.a.id} ${teams.b.id}`}
            session={session}
            bowl={bracket}
            position={position}
            quarterbacks={teams}
            matchup={match.matchup}
            game={match.game}
            forfeitWinner={match.forfeitWinner}
            onBack={goBack}
          />
        );
      }
      // A quarterback left before the first drive, so there is nothing to show.
      if (match.forfeitWinner) {
        goBack();
        return null;
      }
      return (
        <MatchScreen
          // Starts over if a correction on another phone changes who plays.
          key={`${teams.a.id} ${teams.b.id}`}
          session={session}
          bracket={bracket}
          position={position}
          match={match}
          teams={teams}
          onDone={goBack}
          onBack={goBack}
        />
      );
    }
    // Another phone took back the result that put a team in it.
    goBack();
    return null;
  }
  if (place.name === 'recently-deleted') {
    return (
      <RecentlyDeletedScreen
        session={session}
        games={group.deletedGames}
        brackets={group.deletedBrackets}
        onBack={goToHistory}
      />
    );
  }
  if (place.name === 'history') {
    return (
      <HistoryScreen
        session={session}
        games={group.games}
        finishedBrackets={group.finishedBrackets}
        hasDeleted={group.deletedGames.length > 0 || group.deletedBrackets.length > 0}
        onOpen={openFromHistory}
        onOpenBracket={(bracketId) =>
          setPlace({ name: 'bracket', bracketId, cameFrom: 'history' })
        }
        onOpenDeleted={() => setPlace({ name: 'recently-deleted' })}
        onRecord={() => setPlace({ name: 'new-game', cameFrom: 'history' })}
        onBack={goToPlayers}
      />
    );
  }
  if (place.name === 'player' || place.name === 'starting-totals') {
    const isSelected = ({ id }: PlayerView) => id === place.playerId;
    const hiddenPlayer = group.hiddenPlayers.find(isSelected);
    const player = hiddenPlayer ?? group.players.find(isSelected);
    if (player && place.name === 'starting-totals') {
      return (
        <StartingTotalsScreen
          session={session}
          player={player}
          onDone={() => setPlace({ ...place, name: 'player' })}
        />
      );
    }
    if (player) {
      return (
        <PlayerScreen
          session={session}
          player={player}
          isHidden={hiddenPlayer !== undefined}
          record={group.leaderboard.find((row) => isSelected(row.player))}
          onEditStartingTotals={() => setPlace({ ...place, name: 'starting-totals' })}
          onDone={() => setPlace({ name: place.cameFrom })}
        />
      );
    }
    // Someone else may have deleted the player.
    setPlace({ name: place.cameFrom });
    return null;
  }

  const row = (player: PlayerView) => (
    <ListRow
      key={player.id}
      name={player.name}
      note={playerNote(player)}
      onPress={() => setPlace({ name: 'player', playerId: player.id, cameFrom: 'players' })}
    />
  );
  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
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
            label="Leaderboard"
            look="plain"
            onPress={() => setPlace({ name: 'leaderboard' })}
          />
        }
        right={<Button label="Brackets" look="plain" onPress={goToBrackets} />}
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
