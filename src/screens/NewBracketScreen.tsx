import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import {
  canMakeBracket,
  type GroupSession,
  type GroupView,
  MAX_BRACKET_TEAMS,
  MIN_BRACKET_TEAMS,
} from '../session/groupSession';
import { BracketKind } from './BracketKind';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ListRow } from './ListRow';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type NewBracketScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** Called on choosing a Steve Young Bowl instead. */
  onChooseBowl: () => void;
  onCreated: (bracketId: string) => void;
  onBack: () => void;
};

type Team = { number: number; playerIds: string[] };

/**
 * Where an organizer names a bracket and gives it teams: the current ones, or ones
 * built by tapping players. Players on a team leave the list, so nobody is on two.
 */
export function NewBracketScreen(props: NewBracketScreenProps) {
  const { session, group, onChooseBowl, onCreated, onBack } = props;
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
      return `A bracket needs ${MIN_BRACKET_TEAMS} to ${MAX_BRACKET_TEAMS} teams. This has ${teams.length}.`;
    }
    if (picked.length > 0) return 'Add the players you tapped as a team, or untap them.';
    if (name.trim() === '') return 'Name the bracket.';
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
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          New bracket
        </Text>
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
            <Text style={shared.heading}>Teams</Text>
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
          <View>
            <Text style={shared.heading}>Build a team</Text>
            <Text style={shared.body}>Tap one or more players, then “Add team”.</Text>
            {free.map((player) => (
              <ListRow
                key={player.id}
                name={player.name}
                note={player.isYou ? 'You' : undefined}
                isChosen={picked.includes(player)}
                disabled={saving.isSaving}
                onPress={() => toggle(player.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <Text role="status" style={shared.body}>
        {missing ?? 'The order is drawn at random. You can change it afterwards.'}
      </Text>
      <SavingProblem saving={saving} failure="The bracket wasn’t created." />
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={
          <Button
            label="Add team"
            look="plain"
            disabled={
              picked.length === 0 || teams.length >= MAX_BRACKET_TEAMS || saving.isSaving
            }
            onPress={addTeam}
          />
        }
      />
      <Button
        label={saving.isSaving ? 'Creating…' : 'Create bracket'}
        disabled={!canCreate}
        onPress={create}
      />
    </View>
  );
}
