import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { GroupSession, PlayerView, StartingTotals } from '../session/groupSession';
import { Button } from './Button';
import { Missing } from './Missing';
import { NumberInput } from './NumberInput';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type StartingTotalsScreenProps = {
  session: GroupSession;
  player: PlayerView;
  onDone: () => void;
  back: PageLink;
};

/** Enters the results a player brings from before the app. */
export function StartingTotalsScreen({ session, player, onDone, back }: StartingTotalsScreenProps) {
  // What was there on opening, so that saving without a change isn't offered.
  const [opened] = useState(() => writeTotals(player.startingTotals));
  const [entered, setEntered] = useState(opened);
  const saving = useSaving();
  const isChanged = keys.some((key) => Number(entered[key]) !== Number(opened[key]));
  const canSave = !saving.isSaving && isChanged;

  async function save() {
    if (!canSave) return;
    const totals = {
      wins: Number(entered.wins),
      losses: Number(entered.losses),
      ties: Number(entered.ties),
    };
    if (await saving.save(() => session.setStartingTotals(player.id, totals))) onDone();
  }

  const field = (key: keyof StartingTotals, label: string) => (
    <View style={styles.field}>
      <Text style={shared.heading}>{label}</Text>
      <NumberInput
        accessibleLabel={label}
        placeholder="0"
        value={entered[key]}
        onChange={(digits) => setEntered({ ...entered, [key]: digits })}
      />
    </View>
  );

  return (
    <Page
      back={back}
      main={
        isChanged ? (
          <Button
            label={saving.isSaving ? 'Saving…' : 'Save totals'}
            disabled={!canSave}
            onPress={save}
          />
        ) : (
          <Missing text="Enter new totals to save them" />
        )
      }
    >
      <PageScroll title={`Starting totals for ${player.name}`}>
        <Text style={shared.body}>
          Enter results from before you used this app. On the leaderboard, they
          count only in “All time”.
        </Text>
        <View style={styles.fields}>
          {field('wins', 'Wins')}
          {field('losses', 'Losses')}
          {field('ties', 'Ties')}
        </View>
      </PageScroll>
      <SavingProblem saving={saving} failure="The starting totals weren’t saved." />
    </Page>
  );
}

const keys = ['wins', 'losses', 'ties'] as const;

/** Leaves a zero empty, so that a number can be typed without clearing it first. */
function writeTotals({ wins, losses, ties }: StartingTotals) {
  const write = (count: number) => (count === 0 ? '' : String(count));
  return { wins: write(wins), losses: write(losses), ties: write(ties) };
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', gap: 12 },
  field: { flex: 1, minWidth: 0, gap: 8 },
});
