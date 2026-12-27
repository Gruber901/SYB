import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import {
  type GroupSession,
  hasStartingTotals,
  type LeaderboardRow,
  type PlayerView,
  type StartingTotals,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { count } from './count';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type PlayerScreenProps = {
  session: GroupSession;
  player: PlayerView;
  isHidden: boolean;
  /** For all time. Missing until the player has a game or starting totals. */
  record?: LeaderboardRow;
  onEditStartingTotals: () => void;
  onDone: () => void;
};

/** Shows a player's record, and changes what the group keeps about them. */
export function PlayerScreen(props: PlayerScreenProps) {
  const { session, player, isHidden, record, onEditStartingTotals, onDone } = props;
  const [name, setName] = useState(player.name);
  const [hasRemovedAccess, setHasRemovedAccess] = useState(false);
  const saving = useSaving();
  const touchdowns = session.touchdownTotals(player.id);
  const hasTotals = hasStartingTotals(player.startingTotals);
  const canRename =
    !saving.isSaving && name.trim() !== '' && name.trim() !== player.name;

  async function saveAndLeave(action: () => Promise<void>) {
    if (await saving.save(action)) onDone();
  }

  async function removeAccess() {
    if (await saving.save(() => session.removeAccess(player.id))) setHasRemovedAccess(true);
  }

  function rename() {
    if (canRename) saveAndLeave(() => session.renamePlayer(player.id, name));
  }

  const removal = player.isYou
    ? {
        label: 'Remove your other phones',
        question: 'Remove every other phone that joined as you?',
      }
    : {
        label: 'Remove access',
        question: `Remove ${player.name}’s access? They can no longer see or change the group, but stay on the player list.`,
      };

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          {player.name}
        </Text>
        <View>
          <Text style={shared.heading}>All-time record</Text>
          {record ? (
            <>
              <Text style={shared.body}>{describeResults(record)}</Text>
              <Text style={shared.body}>
                {record.winPercentage.toFixed(1)}% wins in {count(record.gamesPlayed, 'game')}
              </Text>
              <Text style={shared.body}>Rank {record.rank} on the leaderboard</Text>
            </>
          ) : (
            <Text style={shared.body}>No games yet.</Text>
          )}
          {hasTotals && (
            <Text style={shared.body}>
              Includes starting totals: {describeResults(player.startingTotals)}
            </Text>
          )}
        </View>
        <View>
          <Text style={shared.heading}>Bowl touchdowns</Text>
          <Text style={shared.body}>{touchdowns.asQuarterback} as quarterback</Text>
          <Text style={shared.body}>{touchdowns.caught} caught</Text>
        </View>
        <Button
          label={hasTotals ? 'Change starting totals' : 'Add starting totals'}
          look="plain"
          onPress={onEditStartingTotals}
        />
        <NameField
          label="Name"
          value={name}
          onChangeText={setName}
          autoComplete="off"
          onSubmitEditing={rename}
        />
        <Text style={shared.body}>
          {isHidden
            ? 'This player is hidden. Restore them to put them back on the player list.'
            : 'Hide a player who no longer comes. You can restore them later.'}
        </Text>
        <Button
          label={isHidden ? 'Restore player' : 'Hide player'}
          look="plain"
          disabled={saving.isSaving}
          onPress={() =>
            saveAndLeave(() =>
              isHidden ? session.restorePlayer(player.id) : session.hidePlayer(player.id),
            )
          }
        />
        {player.canRemoveAccess && (
          <ButtonWithWarning
            label={removal.label}
            warning={`${removal.question} This also resets the invite, so the current link stops working.`}
            confirmLabel="Yes, remove"
            disabled={saving.isSaving}
            onConfirm={removeAccess}
          />
        )}
        {hasRemovedAccess && !player.canRemoveAccess && (
          <Text role="status" style={shared.body}>
            Access was removed and the invite was reset. To invite anyone else, share the
            new link from “Invite”.
          </Text>
        )}
        {player.canDelete ? (
          <ButtonWithWarning
            label="Delete player"
            warning={`Delete ${player.name}? This can’t be undone.`}
            confirmLabel="Yes, delete"
            disabled={saving.isSaving}
            onConfirm={() => saveAndLeave(() => session.deletePlayer(player.id))}
          />
        ) : (
          <Text style={shared.body}>
            Players with a phone linked, starting totals, a bracket or games, even deleted
            ones, can’t be deleted.
          </Text>
        )}
      </ScrollView>
      <SavingProblem saving={saving} failure="The change wasn’t saved." />
      <Button label="Back" look="plain" onPress={onDone} />
      <Button
        label={saving.isSaving ? 'Saving…' : 'Save name'}
        disabled={!canRename}
        onPress={rename}
      />
    </View>
  );
}

function describeResults({ wins, losses, ties }: StartingTotals): string {
  return [count(wins, 'win'), count(losses, 'loss', 'losses'), count(ties, 'tie')].join(', ');
}
