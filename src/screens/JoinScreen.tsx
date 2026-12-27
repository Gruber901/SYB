import { useState } from 'react';
import { Text, View } from 'react-native';

import type { GroupSession, ListedPlayer } from '../session/groupSession';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { MainButton } from './MainButton';
import { NameField } from './NameField';
import { Page, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type JoinScreenProps = {
  session: GroupSession;
  groupName: string;
  players: ListedPlayer[];
};

type NameStep = 'type-name' | 'choose-name';

type Step =
  | { name: 'type-name'; refusedName?: string }
  | { name: 'choose-name' }
  | { name: 'is-this-you'; player: ListedPlayer; from: NameStep };

/** Shown to someone who opened an invite link. */
export function JoinScreen({ session, groupName, players }: JoinScreenProps) {
  const [step, setStep] = useState<Step>({ name: 'type-name' });
  const [name, setName] = useState('');
  const [hasJoined, setHasJoined] = useState(false);
  const saving = useSaving();

  // Once joined, the group is about to open in place of this screen.
  const isBusy = saving.isSaving || hasJoined;
  const canJoin = !isBusy && name.trim() !== '';

  async function join() {
    if (!canJoin) return;
    let listed: ListedPlayer | undefined;
    const isDone = await saving.save(async () => {
      listed = await session.join(name);
    });
    if (!isDone) return;
    if (listed) setStep({ name: 'is-this-you', player: listed, from: 'type-name' });
    else setHasJoined(true);
  }

  async function joinAs(player: ListedPlayer) {
    setHasJoined(await saving.save(() => session.joinAs(player.id)));
  }

  function answerNo(player: ListedPlayer, from: NameStep) {
    if (from === 'choose-name') return setStep({ name: from });
    setName('');
    setStep({ name: from, refusedName: player.name });
  }

  const problem = (
    <SavingProblem
      saving={saving}
      failure="You haven’t joined yet."
      slow="Joining needs a connection."
    />
  );

  // Someone may delete the player meanwhile; then the name is asked for again.
  if (step.name === 'is-this-you' && players.some(({ id }) => id === step.player.id)) {
    const { player, from } = step;
    return (
      <Page
        back={{
          label: from === 'choose-name' ? 'Choose your name' : `Join ${groupName}`,
          disabled: isBusy,
          onPress: () => setStep({ name: from } as Step),
        }}
        main={
          <Button
            label={isBusy ? 'Joining…' : `Yes, I’m ${player.name}`}
            disabled={isBusy}
            onPress={() => joinAs(player)}
          />
        }
      >
        <PageScroll title="Is this you?">
          <Text style={shared.body}>
            {player.name} is already a player in {groupName}. If that’s you, you’ll keep
            your record.
          </Text>
        </PageScroll>
        {problem}
        <Button
          label="No, that’s not me"
          look="plain"
          disabled={isBusy}
          onPress={() => answerNo(player, from)}
        />
      </Page>
    );
  }

  if (step.name === 'choose-name') {
    return (
      <Page back={{ label: `Join ${groupName}`, onPress: () => setStep({ name: 'type-name' }) }}>
        <PageScroll title="Choose your name">
          <View>
            {players.map((player) => (
              <ListRow
                key={player.id}
                name={player.name}
                onPress={() =>
                  setStep({ name: 'is-this-you', player, from: 'choose-name' })
                }
              />
            ))}
          </View>
        </PageScroll>
        <Button
          label="My name isn’t here"
          look="plain"
          onPress={() => setStep({ name: 'type-name' })}
        />
      </Page>
    );
  }

  return (
    <Page
      main={
        <MainButton
          label="Join"
          missing={name.trim() === '' ? 'Type your name to join' : undefined}
          isSaving={isBusy}
          savingLabel="Joining…"
          onPress={join}
        />
      }
    >
      <PageScroll title={`Join ${groupName}`} icon="group">
        {step.name === 'type-name' && step.refusedName !== undefined && (
          <Text role="status" style={shared.body}>
            Use a name that tells you apart from {step.refusedName}, such as one with your
            last initial.
          </Text>
        )}
        <NameField
          label="Your name"
          value={name}
          onChangeText={setName}
          editable={!isBusy}
          autoComplete="given-name"
          onSubmitEditing={join}
        />
      </PageScroll>
      {problem}
      <Button
        label="Not now"
        look="plain"
        disabled={isBusy}
        onPress={() => session.dismissInvite()}
      />
      <Button
        label="I’m already a player"
        look="plain"
        disabled={isBusy}
        onPress={() => setStep({ name: 'choose-name' })}
      />
    </Page>
  );
}
