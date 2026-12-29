import { useState } from 'react';
import { useWindowDimensions } from 'react-native';

import type {
  BracketView,
  GameView,
  GroupSession,
  GroupSummary,
  GroupView,
  MatchPosition,
  Period,
  PlayerView,
  Sides,
  TeamView,
} from '../session/groupSession';
import { AddPlayerScreen } from './AddPlayerScreen';
import { AttendanceScreen } from './AttendanceScreen';
import { BowlHistoryScreen } from './BowlHistoryScreen';
import { BowlLeadersScreen, type LeadersView } from './BowlLeadersScreen';
import { BracketScreen } from './BracketScreen';
import { BracketsScreen } from './BracketsScreen';
import { CreateGroupScreen } from './CreateGroupScreen';
import { FullBracketScreen } from './FullBracketScreen';
import { GamesScreen } from './GamesScreen';
import { GameScreen } from './GameScreen';
import { GroupPageScreen } from './GroupPageScreen';
import { GroupSettingsScreen } from './GroupSettingsScreen';
import { GroupsScreen } from './GroupsScreen';
import { GROUP_TYPES, type Tab, TABS } from './groupTypes';
import { HomeScreenLine } from './HomeScreenLine';
import { HomeScreenScreen } from './HomeScreenScreen';
import { InviteScreen } from './InviteScreen';
import { KartGameScreen } from './KartGameScreen';
import { KartPlayScreen } from './KartPlayScreen';
import { LeaderboardScreen } from './LeaderboardScreen';
import { LeaveBowlScreen } from './LeaveBowlScreen';
import { MatchScreen } from './MatchScreen';
import { MatchupScreen } from './MatchupScreen';
import { NewBowlScreen } from './NewBowlScreen';
import { NewBracketScreen } from './NewBracketScreen';
import { OpenBowlsScreen } from './OpenBowlsScreen';
import type { GroupLink, PageLink } from './Page';
import { PickSidesScreen } from './PickSidesScreen';
import { PickTeamsScreen } from './PickTeamsScreen';
import { PlayerScreen } from './PlayerScreen';
import { RecentlyDeletedScreen } from './RecentlyDeletedScreen';
import { StartingTotalsScreen } from './StartingTotalsScreen';
import { Tabs } from './Tabs';
import { TeamsScreen } from './TeamsScreen';

type GroupScreenProps = {
  session: GroupSession;
  group: GroupView;
  groups: GroupSummary[];
  /** Whether to start on the group's page, as after choosing it in Groups. */
  startsOnGroupPage: boolean;
  /** Opens another group on its page. */
  onOpenGroup: (groupId: string) => void;
  onOpenAccount: () => void;
};

type Place =
  | { name: Exclude<Tab, 'bowl' | 'leaders'> }
  /** Without a view, it shows the first. */
  | { name: 'leaders'; view?: LeadersView }
  | {
      name:
        | 'group'
        | 'add-player'
        | 'invite'
        | 'create-group'
        | 'group-settings'
        | 'home-screen'
        | 'attendance'
        | 'pick-teams'
        | 'new-bracket'
        | 'deleted-games'
        | 'deleted-brackets'
        | 'deleted-bowls';
    }
  /** `teams` are the ones that played, when it is recorded from Play. */
  | { name: 'new-game'; teams?: Sides<TeamView> }
  | { name: 'game'; gameId: string }
  /**
   * `start` is the match to show first, on coming back from it. `isFull` is whether the
   * whole bracket is shown, rather than one round.
   */
  | { name: 'bracket'; bracketId: string; start?: MatchPosition; isFull?: boolean }
  /**
   * The same for the bowl that is open on its tab. It stays there once it is finished, until
   * the tab is opened again. Missing without one.
   */
  | { name: 'bowl'; bracketId?: string; start?: MatchPosition; isFull?: boolean }
  | { name: 'match' | 'pick-sides'; bracketId: string; position: MatchPosition }
  | { name: 'leave-bowl'; bracketId: string }
  | { name: 'player' | 'starting-totals'; playerId: string };

/** Moves between the pages of an open group. */
export function GroupScreen(props: GroupScreenProps) {
  const { session, group, groups } = props;
  const { startsOnGroupPage, onOpenGroup, onOpenAccount } = props;
  const { tabs } = GROUP_TYPES[group.type];
  const isKart = group.type === 'kart';
  /** The latest one made first. */
  const openBowls = group.brackets.filter(({ isBowl, champion }) => isBowl && !champion);
  const onlyOpenBowl = openBowls.length === 1 ? openBowls[0] : undefined;
  /** The open page last, after the ones Back leads through. The first is a tab's. */
  const [path, setPath] = useState<Place[]>(
    startsOnGroupPage ? [{ name: 'groups' }, { name: 'group' }] : [placeOf(tabs[0])],
  );
  // Kept here, so that coming back from a player shows the same leaderboard.
  const [period, setPeriod] = useState<Period>('all');

  /** Whether the open page says that a game was just recorded. */
  const [isGameSaved, setIsGameSaved] = useState(false);
  /** Whether someone is saying who showed up on Play. Teams made elsewhere wait for them. */
  const [isChoosing, setIsChoosing] = useState(false);

  const { width, height } = useWindowDimensions();
  const place = path[path.length - 1];
  const open = (next: Place) => show([...path, next]);
  const replace = (...places: Place[]) => show([...path.slice(0, -1), ...places]);
  const openTab = (name: Tab) => show([placeOf(name)]);
  const goBack = () => show(path.slice(0, -1));

  // Every page that isn't a tab's first has one before it.
  const back: PageLink = { label: nameOf(path[path.length - 2]), onPress: goBack };
  const groupLink: GroupLink = {
    label: group.name,
    type: group.type,
    onPress: () => open({ name: 'group' }),
  };

  /** Where a tab leads. */
  function placeOf(tab: Tab): Place {
    if (tab !== 'bowl') return { name: tab };
    return { name: tab, bracketId: onlyOpenBowl?.id };
  }

  function show(places: Place[]) {
    setPath(places);
    setIsGameSaved(false);
    setIsChoosing(false);
  }

  /** Goes back after saving a game, to Games or a bracket, which then says so. */
  function goBackSaved() {
    goBack();
    setIsGameSaved(true);
  }

  const hideSaved = () => setIsGameSaved(false);

  /** What Back calls a page. */
  function nameOf(opened: Place | undefined): string {
    switch (opened?.name) {
      case 'play':
      case 'leaderboard':
      case 'brackets':
      case 'games':
      case 'history':
      case 'leaders':
      case 'rings':
      case 'groups':
        return TABS[opened.name].label;
      case 'group':
        return group.name;
      case 'pick-teams':
        return 'Which teams played?';
      case 'bracket':
        return findBracket(opened.bracketId)?.name ?? 'Bracket';
      case 'bowl':
        return findBracket(opened.bracketId)?.name ?? TABS.bowl.label;
      case 'player':
        return findPlayer(opened.playerId)?.name ?? 'Player';
      default:
        return 'Back';
    }
  }

  function findPlayer(playerId: string): PlayerView | undefined {
    return [...group.hiddenPlayers, ...group.players].find(({ id }) => id === playerId);
  }

  function findBracket(bracketId: string | undefined): BracketView | undefined {
    return group.brackets.find(({ id }) => id === bracketId);
  }

  const openBracket = (bracketId: string) => open({ name: 'bracket', bracketId });

  function openGame({ id, bracketMatch }: GameView) {
    if (!bracketMatch) return open({ name: 'game', gameId: id });
    const { bracketId, round, slot } = bracketMatch;
    const bracket = findBracket(bracketId);
    if (bracket?.rounds[round][slot].game?.id === id) {
      return open({ name: 'match', bracketId, position: { round, slot } });
    }
    // An earlier result has changed since, so the match is now between other teams.
    open({ name: 'bracket', bracketId, start: { round, slot } });
  }

  /** A bracket, either on a page of its own or as the first page of Bowl. */
  function renderBracket(
    bracket: BracketView,
    opened: Extract<Place, { name: 'bracket' | 'bowl' }>,
  ) {
    const { id: bracketId } = bracket;
    const { start, isFull } = opened;
    const top = opened.name === 'bowl' ? { groupLink } : { back };
    // Coming back from a match shows it, in the same view.
    const openMatch = (name: 'match' | 'pick-sides', position: MatchPosition) =>
      replace({ ...opened, bracketId, start: position }, { name, bracketId, position });
    if (isFull) {
      return (
        <FullBracketScreen
          key={bracketId}
          bracket={bracket}
          start={start}
          isGameSaved={isGameSaved}
          onOpenMatch={(position) => openMatch('match', position)}
          onPickSides={(position) => openMatch('pick-sides', position)}
          onShowRounds={() => replace({ name: opened.name, bracketId })}
          {...top}
        />
      );
    }
    return (
      <BracketScreen
        key={bracketId}
        session={session}
        bracket={bracket}
        start={start}
        isGameSaved={isGameSaved}
        onHideSaved={hideSaved}
        onOpenMatch={(position) => openMatch('match', position)}
        onPickSides={(position) => openMatch('pick-sides', position)}
        // Coming back shows the round being played, which may be another by then.
        onLeave={() =>
          replace({ ...opened, bracketId, start: undefined }, { name: 'leave-bowl', bracketId })
        }
        onShowFull={() => replace({ name: opened.name, bracketId, isFull: true })}
        onDeleted={opened.name === 'bowl' ? () => openTab('bowl') : goBack}
        onNext={opened.name === 'bowl' ? () => openTab('bowl') : undefined}
        {...top}
      />
    );
  }

  /** Games, or History in a Mario Kart group. */
  function renderGames() {
    return (
      <GamesScreen
        session={session}
        isKart={isKart}
        games={group.games}
        isGameSaved={isGameSaved}
        onHideSaved={hideSaved}
        hasDeleted={group.deletedGames.length > 0}
        onOpen={openGame}
        onOpenDeleted={() => open({ name: 'deleted-games' })}
        onRecord={() => open({ name: 'new-game' })}
        groupLink={groupLink}
      />
    );
  }

  /** The open page, or nothing when what it shows is gone and an earlier one opens. */
  function renderPage() {
    switch (place.name) {
      case 'play':
        if (isKart) {
          return <KartPlayScreen session={session} group={group} groupLink={groupLink} />;
        }
        if (!group.currentTeams || isChoosing) {
          return (
            <AttendanceScreen
              session={session}
              group={group}
              onMade={() => openTab('play')}
              play={{
                groupLink,
                onChoosing: () => setIsChoosing(true),
                onOpenBracket: openBracket,
              }}
            />
          );
        }
        return (
          <TeamsScreen
            session={session}
            currentTeams={group.currentTeams}
            isGameSaved={isGameSaved}
            onHideSaved={hideSaved}
            brackets={group.brackets}
            onChoosePlayers={() => open({ name: 'attendance' })}
            onOpenBracket={openBracket}
            onPlay={(teams) => open({ name: 'new-game', teams })}
            onPickTeams={() => open({ name: 'pick-teams' })}
            groupLink={groupLink}
          />
        );

      case 'attendance':
        return (
          <AttendanceScreen
            session={session}
            group={group}
            onMade={() => openTab('play')}
            back={back}
          />
        );

      case 'pick-teams':
        if (!group.currentTeams) break;
        return (
          <PickTeamsScreen
            playable={group.currentTeams.playable}
            onPicked={(teams) => open({ name: 'new-game', teams })}
            back={back}
          />
        );

      case 'new-game':
        return (
          <GameScreen
            session={session}
            group={group}
            teams={place.teams}
            // From Play, back to the teams, so that a rematch takes few taps.
            onSaved={() => {
              openTab(place.teams ? 'play' : 'games');
              setIsGameSaved(true);
            }}
            back={back}
          />
        );

      case 'game': {
        const game = group.games.find(({ id }) => id === place.gameId);
        // It was deleted, perhaps on another phone. Leaving it here keeps it from
        // opening again by itself if someone restores it.
        if (!game) break;
        if (isKart) {
          return (
            <KartGameScreen
              session={session}
              group={group}
              game={game}
              onSaved={goBackSaved}
              onDeleted={goBack}
              back={back}
            />
          );
        }
        return (
          <GameScreen
            session={session}
            group={group}
            game={game}
            onSaved={goBackSaved}
            onDeleted={goBack}
            back={back}
          />
        );
      }

      case 'leaderboard':
      case 'rings':
        return (
          <LeaderboardScreen
            session={session}
            isKart={isKart}
            period={period}
            onChangePeriod={setPeriod}
            onOpenPlayer={(playerId) => open({ name: 'player', playerId })}
            groupLink={groupLink}
          />
        );

      case 'leaders':
        return (
          <BowlLeadersScreen
            session={session}
            view={place.view ?? 'bowls-won'}
            onChangeView={(view) => replace({ name: 'leaders', view })}
            period={period}
            onChangePeriod={setPeriod}
            onOpenPlayer={(playerId) => open({ name: 'player', playerId })}
            groupLink={groupLink}
          />
        );

      case 'brackets':
        return (
          <BracketsScreen
            brackets={group.brackets}
            finishedBrackets={group.finishedBrackets}
            hasDeleted={group.deletedBrackets.length > 0}
            onOpen={openBracket}
            onOpenDeleted={() => open({ name: 'deleted-brackets' })}
            onCreate={() => open({ name: 'new-bracket' })}
            groupLink={groupLink}
          />
        );

      case 'new-bracket':
        return (
          <NewBracketScreen
            session={session}
            group={group}
            onCreated={(bracketId) => replace({ name: 'bracket', bracketId })}
            back={back}
          />
        );

      case 'bracket': {
        const bracket = findBracket(place.bracketId);
        // It was deleted, perhaps on another phone, or the database refused it after it
        // was made here.
        if (!bracket) break;
        return renderBracket(bracket, place);
      }

      case 'bowl': {
        // Without the one that was open, the only one being played, such as one that another
        // phone just started.
        const bowl = findBracket(place.bracketId) ?? onlyOpenBowl;
        if (bowl) return renderBracket(bowl, place);
        if (openBowls.length > 1) {
          return (
            <OpenBowlsScreen bowls={openBowls} onOpen={openBracket} groupLink={groupLink} />
          );
        }
        return (
          <NewBowlScreen
            session={session}
            group={group}
            onCreated={(bracketId) => replace({ name: 'bowl', bracketId })}
            groupLink={groupLink}
          />
        );
      }

      case 'history':
        if (isKart) return renderGames();
        return (
          <BowlHistoryScreen
            finishedBowls={group.finishedBrackets}
            hasDeleted={group.deletedBrackets.length > 0 || group.deletedGames.length > 0}
            onOpen={openBracket}
            onOpenDeleted={() => open({ name: 'deleted-bowls' })}
            groupLink={groupLink}
          />
        );

      case 'leave-bowl': {
        const bowl = findBracket(place.bracketId);
        // It was finished or deleted, perhaps on another phone.
        if (!bowl || bowl.champion) break;
        return <LeaveBowlScreen session={session} bowl={bowl} onDone={goBack} back={back} />;
      }

      case 'match':
      case 'pick-sides': {
        const { position } = place;
        const bracket = findBracket(place.bracketId);
        const match = bracket?.rounds[position.round][position.slot];
        // Another phone took back the result that put a team in it.
        if (!bracket || !match?.sides.a || !match.sides.b) break;
        const teams = { a: match.sides.a, b: match.sides.b };
        if (place.name === 'pick-sides') {
          // Another phone recorded a drive, or a quarterback left, so the sides can't
          // change.
          if (!match.matchup?.canPickSides) break;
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
              back={back}
            />
          );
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
              back={back}
            />
          );
        }
        // A quarterback left before the first drive, so there is nothing to show.
        if (match.forfeitWinner) break;
        return (
          <MatchScreen
            // Starts over if a correction on another phone changes who plays.
            key={`${teams.a.id} ${teams.b.id}`}
            session={session}
            bracket={bracket}
            position={position}
            match={match}
            teams={teams}
            onSaved={goBackSaved}
            onDeleted={goBack}
            back={back}
          />
        );
      }

      case 'games':
        return renderGames();

      case 'deleted-games':
      case 'deleted-brackets':
      case 'deleted-bowls':
        return (
          <RecentlyDeletedScreen
            session={session}
            games={place.name === 'deleted-brackets' ? [] : group.deletedGames}
            brackets={place.name === 'deleted-games' ? [] : group.deletedBrackets}
            groupType={group.type}
            back={back}
          />
        );

      case 'group':
        return (
          <GroupPageScreen
            group={group}
            onOpenPlayer={(playerId) => open({ name: 'player', playerId })}
            onAddPlayer={() => open({ name: 'add-player' })}
            onInvite={() => open({ name: 'invite' })}
            onOpenSettings={() => open({ name: 'group-settings' })}
            onAddToHomeScreen={() => open({ name: 'home-screen' })}
            back={back}
          />
        );

      case 'add-player':
        return <AddPlayerScreen session={session} back={back} />;

      case 'invite':
        return <InviteScreen session={session} group={group} back={back} />;

      case 'groups':
        return (
          <GroupsScreen
            group={group}
            groups={groups}
            onOpen={(id) => (id === group.id ? open({ name: 'group' }) : onOpenGroup(id))}
            onCreate={() => open({ name: 'create-group' })}
            onOpenAccount={onOpenAccount}
          />
        );

      case 'create-group':
        return <CreateGroupScreen session={session} back={back} />;

      case 'home-screen':
        return <HomeScreenScreen back={back} />;

      case 'group-settings':
        return (
          <GroupSettingsScreen session={session} group={group} onDone={goBack} back={back} />
        );

      case 'player': {
        const player = findPlayer(place.playerId);
        // Someone else may have deleted the player.
        if (!player) break;
        return (
          <PlayerScreen
            session={session}
            groupType={group.type}
            player={player}
            isHidden={group.hiddenPlayers.includes(player)}
            record={group.leaderboard.find((row) => row.player.id === player.id)}
            onEditStartingTotals={() => open({ name: 'starting-totals', playerId: player.id })}
            onDone={goBack}
            back={back}
          />
        );
      }

      case 'starting-totals': {
        const player = findPlayer(place.playerId);
        if (!player) break;
        return (
          <StartingTotalsScreen session={session} player={player} onDone={goBack} back={back} />
        );
      }
    }
    goBack();
    return null;
  }

  // Hidden where something is filled in or saved, so that nobody leaves halfway.
  // The full bracket needs the little height there is on a phone held sideways.
  const isSideways = width > height && height < 500;
  const isFullBracket = 'isFull' in place && place.isFull;
  const showsTabs =
    (path.length === 1 || place.name === 'group' || place.name === 'bracket') &&
    !(isFullBracket && isSideways);
  return (
    <>
      {renderPage()}
      {place.name === tabs[0] && !isChoosing && !isFullBracket && (
        <HomeScreenLine onOpen={() => open({ name: 'home-screen' })} />
      )}
      {showsTabs && <Tabs type={group.type} current={path[0].name} onOpen={openTab} />}
    </>
  );
}
