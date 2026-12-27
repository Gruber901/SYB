import { useState } from 'react';
import { Text } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { Missing } from './Missing';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useAddPlayer } from './useAddPlayer';

type AddPlayerScreenProps = { session: GroupSession; back: PageLink };

/** Stays open after each player, so that several can be added in a row. */
export function AddPlayerScreen({ session, back }: AddPlayerScreenProps) {
  const [addedName, setAddedName] = useState<string>();
  const { name, setName, saving, canAdd, add } = useAddPlayer(session);

  async function addAndSay() {
    if (!canAdd) return;
    setAddedName(undefined);
    setAddedName((await add())?.name);
  }

  return (
    <Page
      back={back}
      main={
        name.trim() === '' ? (
          <Missing text="Type a name to add a player" />
        ) : (
          <Button
            label={saving.isSaving ? 'Adding…' : 'Add player'}
            disabled={!canAdd}
            onPress={addAndSay}
          />
        )
      }
    >
      <PageScroll title="Add a player">
        <Text style={shared.body}>They don’t need the app or a phone.</Text>
        <NameField
          label="Player’s name"
          value={name}
          onChangeText={setName}
          editable={!saving.isSaving}
          autoComplete="off"
          onSubmitEditing={addAndSay}
        />
        {addedName !== undefined && (
          <Text role="status" style={shared.body}>
            {addedName} was added.
          </Text>
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="The player wasn’t added." />
    </Page>
  );
}
