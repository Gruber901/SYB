import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type {
  BracketTeamView,
  BracketView,
  GroupSession,
  MatchPosition,
  MatchupView,
  Sides,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ListRow } from './ListRow';
import { nameMatch } from './matchNames';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type PickSidesScreenProps = {
  session: GroupSession;
  bowl: BracketView;
  position: MatchPosition;
  quarterbacks: Sides<BracketTeamView>;
  matchup: MatchupView;
  /** Called once the sides are saved. */
  onDone: () => void;
  onBack: () => void;
};

/**
 * Where a recorder taps in the offense that a matchup's captain picks. Everyone else
 * goes to defense.
 */
export function PickSidesScreen(props: PickSidesScreenProps) {
  const { session, bowl, position, quarterbacks, matchup, onDone, onBack } = props;
  const { captain, available, offenseSize, hasExtraReceiver, sides } = matchup;
  const [pickedIds, setPickedIds] = useState<readonly string[]>(
    () => sides?.offense.map(({ id }) => id) ?? [],
  );
  const saving = useSaving();

  const picked = available.filter(({ id }) => pickedIds.includes(id));
  const left = offenseSize - picked.length;
  const defense = available.filter((player) => !picked.includes(player));

  function toggle(playerId: string) {
    setPickedIds((ids) =>
      ids.includes(playerId) ? ids.filter((id) => id !== playerId) : [...ids, playerId],
    );
  }

  async function save() {
    const offense = picked.map(({ id }) => id);
    if (await saving.save(() => session.pickOffense(bowl.id, position, offense))) onDone();
  }

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          {nameMatch(position, bowl.rounds.length)}
        </Text>
        <View>
          <Text style={shared.heading}>
            {quarterbacks.a.name} against {quarterbacks.b.name}
          </Text>
          <Text style={shared.body}>
            {quarterbacks[captain].name} was drawn as captain and picks the offense, which
            stays the same for both quarterbacks.
          </Text>
        </View>
        <View>
          <Text style={shared.heading}>Offense</Text>
          {available.length === 0 && (
            <Text style={shared.body}>
              Everyone else has left, so the two quarterbacks play alone.
            </Text>
          )}
          {available.map((player) => {
            const isPicked = picked.includes(player);
            return (
              <ListRow
                key={player.id}
                name={player.name}
                note={left > 0 || isPicked ? undefined : 'Defense'}
                isChosen={isPicked}
                disabled={saving.isSaving || (left === 0 && !isPicked)}
                onPress={() => toggle(player.id)}
              />
            );
          })}
        </View>
      </ScrollView>
      {hasExtraReceiver && (
        <Text style={shared.body}>
          Offense has one more, so a receiver sits out each play.
        </Text>
      )}
      <Text role="status" style={shared.body}>
        {left > 0
          ? `Tap ${left}${picked.length > 0 ? ' more' : ''} for the offense. The rest go to defense.`
          : `Defense: ${defense.map(({ name }) => name).join(', ') || 'nobody'}`}
      </Text>
      <SavingProblem saving={saving} failure="The sides weren’t saved." />
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={
          <Button
            label={saving.isSaving ? 'Saving…' : 'Save sides'}
            disabled={left !== 0 || saving.isSaving}
            onPress={save}
          />
        }
      />
    </View>
  );
}
