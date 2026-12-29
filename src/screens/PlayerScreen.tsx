import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  type GroupSession,
  type GroupType,
  hasStartingTotals,
  type LeaderboardRow,
  type PlayerView,
  type StartingTotals,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { count } from './count';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useRename } from './useRename';
import { useSaving } from './useSaving';

type PlayerScreenProps = {
  session: GroupSession;
  groupType: GroupType;
  player: PlayerView;
  isHidden: boolean;
  /** For all time. Missing until the player has a game or starting totals. */
  record?: LeaderboardRow;
  onEditStartingTotals: () => void;
  onDone: () => void;
  back: PageLink;
};

/** What keeps a player from being deleted, besides an account. */
const UNDELETABLE: Record<GroupType, string> = {
  basic: 'starting totals, a bracket or games, even deleted ones',
  bowl: 'been in a bowl, even a deleted one',
  kart: 'played games, even deleted ones',
};

/** Shows a player's record, and changes what the group keeps about them. */
export function PlayerScreen(props: PlayerScreenProps) {
  const { session, groupType, player, isHidden, record } = props;
  const { onEditStartingTotals, onDone, back } = props;
  const isBowl = groupType === 'bowl';
  const isKart = groupType === 'kart';
  const [hasRemovedAccess, setHasRemovedAccess] = useState(false);
  const saving = useSaving();
  const touchdowns = session.touchdownTotals(player.id);
  const bowlWins = session.bowlLeadersFor('all').bowlsWon.find((row) => row.player.id === player.id);
  const hasTotals = hasStartingTotals(player.startingTotals);
  const rename = useRename({
    current: player.name,
    label: 'Name',
    empty: 'Type a name for the player',
    saving,
    onSave: (name) => saveAndLeave(() => session.renamePlayer(player.id, name)),
  });

  async function saveAndLeave(action: () => Promise<void>) {
    if (await saving.save(action)) onDone();
  }

  async function removeAccess() {
    if (await saving.save(() => session.removeAccess(player.id))) setHasRemovedAccess(true);
  }

  return (
    <Page back={back} main={rename.button}>
      <PageScroll title={player.name}>
        {isBowl && (
          <View>
            <Text role="heading" style={shared.heading}>Bowls won</Text>
            <Text style={shared.number}>{bowlWins?.count ?? 0}</Text>
          </View>
        )}
        <View>
          <Text role="heading" style={shared.heading}>
            {isBowl ? 'Matchup record' : 'All-time record'}
          </Text>
          {record && isKart && (
            <>
              <View style={styles.numbers}>
                <LabeledNumber label="Rings" value={record.wins} />
                <LabeledNumber label="Games played" value={record.gamesPlayed} />
              </View>
              <Text style={shared.body}>Rank {record.rank} by rings</Text>
            </>
          )}
          {record && !isKart && (
            <>
              <View style={styles.numbers}>
                <LabeledNumber label="Wins" value={record.wins} />
                <LabeledNumber label="Losses" value={record.losses} />
                {!isBowl && <LabeledNumber label="Ties" value={record.ties} />}
              </View>
              <Text style={shared.body}>
                {record.winPercentage.toFixed(1)}% wins in{' '}
                {count(record.gamesPlayed, isBowl ? 'matchup' : 'game')}
              </Text>
              <Text style={shared.body}>
                Rank {record.rank} {isBowl ? 'by wins' : 'on the leaderboard'}
              </Text>
            </>
          )}
          {!record && (
            <Text style={shared.body}>No {isBowl ? 'matchups' : 'games'} yet.</Text>
          )}
          {hasTotals && (
            <Text style={shared.body}>
              Includes starting totals: {describeResults(player.startingTotals)}
            </Text>
          )}
        </View>
        {isBowl && (
          <View>
            <Text role="heading" style={shared.heading}>Touchdowns</Text>
            <View style={styles.numbers}>
              <LabeledNumber label="Thrown" value={touchdowns.asQuarterback} />
              <LabeledNumber label="Caught" value={touchdowns.caught} />
            </View>
          </View>
        )}
        {groupType === 'basic' && (
          <Button
            label={hasTotals ? 'Change starting totals' : 'Add starting totals'}
            look="plain"
            onPress={onEditStartingTotals}
          />
        )}
        {rename.field}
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
            label="Remove access"
            warning={`Remove ${player.name}’s access? They can no longer see or change the group, but stay on the player list. This also resets the invite, so the current link stops working.`}
            confirmLabel="Yes, remove"
            disabled={saving.isSaving}
            onConfirm={removeAccess}
          />
        )}
        {hasRemovedAccess && !player.canRemoveAccess && (
          <Text role="status" style={shared.body}>
            Access was removed and the invite was reset. To invite anyone else, share the
            new link from “Invite friends”.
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
            Players who joined with an account, or who have{' '}
            {UNDELETABLE[groupType]}, can’t be deleted.
          </Text>
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="The change wasn’t saved." />
    </Page>
  );
}

function LabeledNumber({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.number}>
      <Text style={shared.small}>{label}</Text>
      <Text style={shared.number}>{value}</Text>
    </View>
  );
}

function describeResults({ wins, losses, ties }: StartingTotals): string {
  return [count(wins, 'win'), count(losses, 'loss', 'losses'), count(ties, 'tie')].join(', ');
}

const styles = StyleSheet.create({
  numbers: { flexDirection: 'row', gap: 12, paddingVertical: 6 },
  number: { flex: 1 },
});
