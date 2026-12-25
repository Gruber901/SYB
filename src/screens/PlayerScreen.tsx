import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { GroupSession, PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { DeleteWithWarning } from './DeleteWithWarning';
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
  const saving = useSaving();
  const canRename =
    !saving.isSaving && name.trim() !== '' && name.trim() !== player.name;

  async function saveAndLeave(action: () => Promise<void>) {
    if (await saving.save(action)) onDone();
  }

  function rename() {
    if (canRename) saveAndLeave(() => session.renamePlayer(player.id, name));
  }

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
        {player.canDelete ? (
          <DeleteWithWarning
            label="Delete player"
            warning={`Delete ${player.name}? This can’t be undone.`}
            disabled={saving.isSaving}
            onDelete={() => saveAndLeave(() => session.deletePlayer(player.id))}
          />
        ) : (
          <Text style={shared.body}>
            Players with games or a phone linked can’t be deleted.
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
