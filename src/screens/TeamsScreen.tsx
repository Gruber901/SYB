import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type {
  BracketView,
  CurrentTeamsView,
  GroupSession,
  Sides,
  TeamView,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { Missing } from './Missing';
import { OpenBracketLine } from './OpenBracketLine';
import { type GroupLink, Page, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { TeamBlock } from './TeamBlock';
import { useSaving } from './useSaving';

type TeamsScreenProps = {
  session: GroupSession;
  currentTeams: CurrentTeamsView;
  brackets: BracketView[];
  /** Whether to say that a game was just saved, so that it isn't recorded twice. */
  isGameSaved: boolean;
  /** Called when the teams are changed, so that this isn't said any more. */
  onHideSaved: () => void;
  onChoosePlayers: () => void;
  onOpenBracket: (bracketId: string) => void;
  /** Starts a game between two teams. */
  onPlay: (teams: Sides<TeamView>) => void;
  /** Asks which teams played, when there are more than two. */
  onPickTeams: () => void;
  groupLink: GroupLink;
};

/**
 * Play, once there are teams. With two, tapping a player moves them to the other. With
 * more, a team has to be tapped after the player.
 */
export function TeamsScreen(props: TeamsScreenProps) {
  const {
    session,
    currentTeams,
    brackets,
    isGameSaved,
    onHideSaved,
    onChoosePlayers,
    onOpenBracket,
    onPlay,
    onPickTeams,
    groupLink,
  } = props;
  const { teams, playable, canReshuffle } = currentTeams;
  const [movingId, setMovingId] = useState<string>();
  const saving = useSaving();
  const isTwoTeams = teams.length === 2;
  // Missing if another phone has since taken the player off the teams.
  const moving = teams
    .flatMap(({ players }) => players)
    .find(({ id }) => id === movingId);

  async function move(playerId: string, teamNumber: number) {
    onHideSaved();
    if (await saving.save(() => session.movePlayer(playerId, teamNumber))) {
      setMovingId(undefined);
    }
  }

  function reshuffle() {
    onHideSaved();
    setMovingId(undefined);
    saving.save(() => session.reshuffleTeams());
  }

  function startGame() {
    if (playable.length > 2) onPickTeams();
    else onPlay({ a: playable[0], b: playable[1] });
  }

  function describeMoving(): string {
    if (moving) return `Now tap a team for ${moving.name}.`;
    if (isGameSaved) return '✓ Game saved';
    return isTwoTeams
      ? 'Tap a player to change their team.'
      : 'To move a player, tap them and then a team.';
  }

  return (
    <Page
      group={groupLink}
      main={
        playable.length < 2 ? (
          <Missing text="Two teams need players for a game" />
        ) : (
          <Button label="Record game" disabled={saving.isSaving} onPress={startGame} />
        )
      }
    >
      <PageScroll title="Teams">
        <Text role="status" style={shared.body}>
          {describeMoving()}
        </Text>
        <View style={[shared.grid, styles.teams]}>
          {teams.map(({ number, players }) => {
            const canMoveHere =
              moving !== undefined && !players.includes(moving) && !saving.isSaving;
            const otherNumber = number === 1 ? 2 : 1;
            return (
              <TeamBlock
                key={number}
                number={number}
                players={players}
                onPress={canMoveHere ? () => move(moving.id, number) : undefined}
                playerButtons={
                  canMoveHere
                    ? undefined
                    : {
                        chosenId: moving?.id,
                        hint: isTwoTeams ? `move to Team ${otherNumber}` : undefined,
                        disabled: saving.isSaving,
                        onPress: (id) =>
                          isTwoTeams
                            ? move(id, otherNumber)
                            : setMovingId(id === moving?.id ? undefined : id),
                      }
                }
              />
            );
          })}
        </View>
      </PageScroll>
      <SavingProblem saving={saving} failure="The teams weren’t changed." />
      <OpenBracketLine brackets={brackets} onOpen={onOpenBracket} />
      <ButtonPair
        left={
          <Button
            label="Reshuffle"
            look="plain"
            disabled={!canReshuffle || saving.isSaving}
            onPress={reshuffle}
          />
        }
        right={<Button label="Who’s here" look="plain" onPress={onChoosePlayers} />}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  // Fills the room above the buttons, however few players there are.
  teams: { flexGrow: 1, alignContent: 'stretch' },
});
