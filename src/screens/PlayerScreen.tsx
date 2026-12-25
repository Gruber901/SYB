import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { GroupSession, PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type PlayerScreenProps = {
  session: GroupSession;
  player: PlayerView;
  isHidden: boolean;
  onDone: () => void;
};

export function PlayerScreen({ session, player, isHidden, onDone }: PlayerScreenProps) {
  const [name, setName] = useState(player.name);
  const [hasRemovedAccess, setHasRemovedAccess] = useState(false);
  const saving = useSaving();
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
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          {player.name}
        </Text>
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
            Players with a phone linked or games, even deleted ones, can’t be deleted.
          </Text>
        )}
      </ScrollView>
      <SavingProblem saving={saving} failure="The change wasn’t saved." />
      <Button label="Back to players" look="plain" onPress={onDone} />
      <Button
        label={saving.isSaving ? 'Saving…' : 'Save name'}
        disabled={!canRename}
        onPress={rename}
      />
    </View>
  );
}
