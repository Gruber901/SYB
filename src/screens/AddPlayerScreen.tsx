import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type AddPlayerScreenProps = { session: GroupSession; onDone: () => void };

/** Stays open after each player, so that several can be added in a row. */
export function AddPlayerScreen({ session, onDone }: AddPlayerScreenProps) {
  const [name, setName] = useState('');
  const [addedName, setAddedName] = useState<string>();
  const saving = useSaving();
  const canAdd = !saving.isSaving && name.trim() !== '';

  async function add() {
    if (!canAdd) return;
    setAddedName(undefined);
    if (await saving.save(() => session.addPlayer(name))) {
      setAddedName(name.trim());
      setName('');
    }
  }

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          Add a player
        </Text>
        <Text style={shared.body}>They don’t need the app or a phone.</Text>
        <NameField
          label="Player’s name"
          value={name}
          onChangeText={setName}
          editable={!saving.isSaving}
          autoComplete="off"
          onSubmitEditing={add}
        />
        {addedName !== undefined && (
          <Text role="status" style={shared.body}>
            {addedName} was added.
          </Text>
        )}
      </ScrollView>
      <SavingProblem saving={saving} failure="The player wasn’t added." />
      <Button label="Back to players" look="plain" onPress={onDone} />
      <Button
        label={saving.isSaving ? 'Adding…' : 'Add player'}
        disabled={!canAdd}
        onPress={add}
      />
    </View>
  );
}
