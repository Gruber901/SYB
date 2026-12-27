import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type {
  BracketTeamView,
  BracketView,
  GroupSession,
  MatchPosition,
  MatchupView,
  Sides,
} from '../session/groupSession';
import { Button } from './Button';
import { nameMatch } from './matchNames';
import { Missing } from './Missing';
import { Page, type PageLink, PageScroll } from './Page';
import { PlayerChoices } from './PlayerChoices';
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
  back: PageLink;
};

/**
 * Where a recorder taps in the offense that a matchup's captain picks. Everyone else
 * goes to defense.
 */
export function PickSidesScreen(props: PickSidesScreenProps) {
  const { session, bowl, position, quarterbacks, matchup, onDone, back } = props;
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
    <Page
      back={back}
      main={
        left !== 0 ? (
          <Missing
            text={`Tap ${left}${picked.length > 0 ? ' more' : ''} for the offense. The rest go to defense.`}
          />
        ) : (
          <Button
            label={saving.isSaving ? 'Saving…' : 'Save sides'}
            disabled={saving.isSaving}
            onPress={save}
          />
        )
      }
    >
      <PageScroll title={nameMatch(position, bowl.rounds.length)}>
        <View>
          <Text style={shared.heading}>
            {quarterbacks.a.name} VS {quarterbacks.b.name}
          </Text>
          <Text style={shared.body}>
            {quarterbacks[captain].name} was drawn as captain and picks the offense, which
            stays the same for both quarterbacks.
          </Text>
        </View>
        <View style={styles.offense}>
          <Text role="heading" style={shared.heading}>
            Offense
          </Text>
          {available.length === 0 && (
            <Text style={shared.body}>
              Everyone else has left, so the two quarterbacks play alone.
            </Text>
          )}
          <PlayerChoices
            players={available}
            isChosen={(player) => picked.includes(player)}
            isDisabled={(player) => saving.isSaving || (left === 0 && !picked.includes(player))}
            onPress={toggle}
          />
        </View>
        {hasExtraReceiver && (
          <Text style={shared.body}>
            Offense has one more, so a receiver sits out each play.
          </Text>
        )}
      </PageScroll>
      {left === 0 && (
        <Text role="status" style={shared.body}>
          Defense: {defense.map(({ name }) => name).join(', ') || 'nobody'}
        </Text>
      )}
      <SavingProblem saving={saving} failure="The sides weren’t saved." />
    </Page>
  );
}

const styles = StyleSheet.create({ offense: { gap: 10 } });
