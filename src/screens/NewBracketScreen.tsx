import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  canMakeBracket,
  type GroupSession,
  type GroupView,
  MAX_BRACKET_TEAMS,
  MIN_BRACKET_TEAMS,
} from '../session/groupSession';
import { BracketKind } from './BracketKind';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { Missing } from './Missing';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { PlayerChoices } from './PlayerChoices';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type NewBracketScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** Called on choosing a Steve Young Bowl instead. */
  onChooseBowl: () => void;
  onCreated: (bracketId: string) => void;
  back: PageLink;
};

type Team = { number: number; playerIds: string[] };

/**
 * Where an organizer names a bracket and gives it teams: the current ones, or ones
 * built by tapping players. Players on a team leave the list, so nobody is on two.
 */
export function NewBracketScreen(props: NewBracketScreenProps) {
  const { session, group, onChooseBowl, onCreated, back } = props;
  const [name, setName] = useState('');
  const [entered, setEntered] = useState<Team[]>([]);
  const [pickedIds, setPickedIds] = useState<readonly string[]>([]);
  const saving = useSaving();

  // Someone put on a team here may since have been hidden or deleted on another
  // phone. Those who were only hidden stay.
  const everyone = [...group.players, ...group.hiddenPlayers];
  const teams = entered
    .map(({ number, playerIds }) => ({
      number,
      players: everyone.filter(({ id }) => playerIds.includes(id)),
    }))
    .filter(({ players }) => players.length > 0);
  const takenIds = new Set(teams.flatMap(({ players }) => players.map(({ id }) => id)));
  const free = group.players.filter(({ id }) => !takenIds.has(id));
  const picked = free.filter(({ id }) => pickedIds.includes(id));
  const playable = group.currentTeams?.playable ?? [];

  const missing = describeMissing();
  const canCreate = !saving.isSaving && missing === undefined;

  function describeMissing(): string | undefined {
    if (!canMakeBracket(teams.length)) {
      return `Make ${MIN_BRACKET_TEAMS} to ${MAX_BRACKET_TEAMS} teams (${teams.length} so far)`;
    }
    if (picked.length > 0) {
      return teams.length < MAX_BRACKET_TEAMS
        ? 'Add the players you tapped as a team, or untap them'
        : `A bracket has at most ${MAX_BRACKET_TEAMS} teams, so untap the players`;
    }
    if (name.trim() === '') return 'Name the bracket to create it';
    return undefined;
  }

  function toggle(playerId: string) {
    setPickedIds((ids) =>
      ids.includes(playerId) ? ids.filter((id) => id !== playerId) : [...ids, playerId],
    );
  }

  function bringInCurrentTeams() {
    setEntered(
      playable.map(({ number, players }) => ({
        number,
        playerIds: players.map(({ id }) => id),
      })),
    );
    setPickedIds([]);
  }

  function addTeam() {
    const numbers = teams.map((team) => team.number);
    // The lowest one free, so that a team taken apart can be made again.
    let number = 1;
    while (numbers.includes(number)) number++;
    const others = entered.filter((team) => numbers.includes(team.number));
    setEntered(
      [...others, { number, playerIds: picked.map(({ id }) => id) }].sort(
        (a, b) => a.number - b.number,
      ),
    );
    setPickedIds([]);
  }

  async function create() {
    let bracketId = '';
    const isCreated = await saving.save(async () => {
      bracketId = await session.createBracket({
        name,
        teams: teams.map(({ number, players }) => ({
          name: `Team ${number}`,
          playerIds: players.map(({ id }) => id),
        })),
      });
    });
    if (isCreated) onCreated(bracketId);
  }

  return (
    <Page
      back={back}
      main={
        missing !== undefined ? (
          <Missing text={missing} />
        ) : (
          <Button
            label={saving.isSaving ? 'Creating…' : 'Create bracket'}
            disabled={!canCreate}
            onPress={create}
          />
        )
      }
    >
      <PageScroll title="New bracket">
        {/* Not offered once there are teams, since it would discard them. */}
        {teams.length === 0 && (
          <BracketKind isBowl={false} disabled={saving.isSaving} onChange={onChooseBowl} />
        )}
        <NameField
          label="Bracket name"
          value={name}
          onChangeText={setName}
          autoComplete="off"
        />
        {/* Not offered once there are teams, since it would replace them. */}
        {teams.length === 0 && playable.length > 0 && (
          <Button
            label={`Use the current teams (${playable.length})`}
            look="plain"
            disabled={saving.isSaving}
            onPress={bringInCurrentTeams}
          />
        )}
        {teams.length > 0 && (
          <View>
            <Text role="heading" style={shared.heading}>Teams</Text>
            <Text style={shared.body}>Tap a team to take it apart.</Text>
            {teams.map(({ number, players }) => (
              <ListRow
                key={number}
                // The space doesn't break, however long the note beside it is.
                name={`Team\u00a0${number}`}
                note={players.map((player) => player.name).join(', ')}
                disabled={saving.isSaving}
                onPress={() => setEntered(entered.filter((team) => team.number !== number))}
              />
            ))}
          </View>
        )}
        {free.length > 0 && (
          <View style={styles.build}>
            <View>
              <Text role="heading" style={shared.heading}>
                Build a team
              </Text>
              <Text style={shared.body}>Tap one or more players, then “Add team”.</Text>
            </View>
            <PlayerChoices
              players={free}
              isChosen={(player) => picked.includes(player)}
              isDisabled={() => saving.isSaving}
              onPress={toggle}
            />
          </View>
        )}
      </PageScroll>
      {missing === undefined && (
        <Text style={shared.body}>
          The order is drawn at random. You can change it afterwards.
        </Text>
      )}
      <SavingProblem saving={saving} failure="The bracket wasn’t created." />
      {free.length > 0 && (
        <Button
          label="Add team"
          look="plain"
          disabled={
            picked.length === 0 || teams.length >= MAX_BRACKET_TEAMS || saving.isSaving
          }
          onPress={addTeam}
        />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({ build: { gap: 10 } });
