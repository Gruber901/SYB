import { useState } from 'react';
import { Text, View } from 'react-native';

import type { BracketView, GroupSession } from '../session/groupSession';
import { ListRow } from './ListRow';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';
import { Warning } from './Warning';

type LeaveBowlScreenProps = {
  session: GroupSession;
  bowl: BracketView;
  /** Called once someone is taken out. */
  onDone: () => void;
  back: PageLink;
};

/** Where someone who has to go is taken out of a bowl, so that it can continue. */
export function LeaveBowlScreen({ session, bowl, onDone, back }: LeaveBowlScreenProps) {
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
    <Page back={back}>
      <PageScroll title="Who has to leave?">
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
      </PageScroll>
      <SavingProblem saving={saving} failure="Nobody was taken out of the bowl." />
      {chosen && (
        <Warning
          warning={`Take ${chosen.name} out of the bowl? They can’t come back into it. If they are still in as a quarterback, their opponent goes on without a win. Finished matchups keep their results.`}
          confirmLabel={`Yes, ${chosen.name} left`}
          canConfirm={!saving.isSaving}
          canCancel={!saving.isSaving}
          onConfirm={() => leave(chosen.id)}
          onCancel={() => setChosenId(undefined)}
        />
      )}
    </Page>
  );
}
