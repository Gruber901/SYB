import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { BracketView, GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';
import { Warning } from './Warning';

type LeaveBowlScreenProps = {
  session: GroupSession;
  bowl: BracketView;
  /** Called once someone is taken out. */
  onDone: () => void;
  onBack: () => void;
};

/** Where someone who has to go is taken out of a bowl, so that it can continue. */
export function LeaveBowlScreen({ session, bowl, onDone, onBack }: LeaveBowlScreenProps) {
  const [chosenId, setChosenId] = useState<string>();
  const saving = useSaving();
  const playing = bowl.teams
    .filter(({ hasLeft }) => !hasLeft)
    .flatMap(({ players }) => players)
    .sort((a, b) => a.name.localeCompare(b.name));
  const chosen = playing.find(({ id }) => id === chosenId);

  async function leave(playerId: string) {
    if (await saving.save(() => session.leaveBowl(bowl.id, playerId))) onDone();
  }

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Who has to leave?
        </Text>
        <Text style={shared.heading}>{bowl.name}</Text>
        <View>
          {playing.map(({ id, name }) => (
            <ListRow
              key={id}
              name={name}
              isChosen={id === chosenId}
              disabled={saving.isSaving}
              onPress={() => setChosenId(id === chosenId ? undefined : id)}
            />
          ))}
        </View>
      </ScrollView>
      <SavingProblem saving={saving} failure="Nobody was taken out of the bowl." />
      {chosen ? (
        <Warning
          warning={`Take ${chosen.name} out of the bowl? They can’t come back into it. If they are still in as a quarterback, their opponent goes on without a win. Finished matchups keep their results.`}
          confirmLabel={`Yes, ${chosen.name} left`}
          canConfirm={!saving.isSaving}
          canCancel={!saving.isSaving}
          onConfirm={() => leave(chosen.id)}
          onCancel={() => setChosenId(undefined)}
        />
      ) : (
        <Button label="Back" look="plain" onPress={onBack} />
      )}
    </View>
  );
}
