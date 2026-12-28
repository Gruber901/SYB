import type { ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View } from 'react-native';

import type { GroupSession, LeaderboardRow, Period } from '../session/groupSession';
import { describeDate } from './calendarDate';
import { Choice } from './Choice';
import { type GroupLink, Page, PageScroll } from './Page';
import { colors, shared, targets } from './style';

/** `name` is read aloud in place of the label, and says which period has no games. */
const PERIODS: { period: Period; label: string; name: string }[] = [
  { period: 'all', label: 'All time', name: 'All time' },
  { period: 'week', label: '1W', name: 'Past week' },
  { period: 'month', label: '1M', name: 'Past month' },
  { period: 'year', label: '1Y', name: 'Past year' },
];

type LeaderboardScreenProps = {
  session: GroupSession;
  title: string;
  /** Whether there are ties and starting totals, which a bowl group has neither of. */
  hasTies: boolean;
  period: Period;
  onChangePeriod: (period: Period) => void;
  onOpenPlayer: (playerId: string) => void;
  groupLink: GroupLink;
};

/** Shows everyone's record from the games that count, for all time or lately. */
export function LeaderboardScreen(props: LeaderboardScreenProps) {
  const { session, title, hasTies, period, onChangePeriod, onOpenPlayer, groupLink } = props;
  const { rows, from } = session.leaderboardFor(period);
  const chosen = PERIODS.find((choice) => choice.period === period)!;

  return (
    <Page group={groupLink}>
      <PageScroll title={title}>
        <Text role="status" style={shared.small}>
          {from !== undefined
            ? `${describeDate(from)} to today`
            : hasTies
              ? 'All games and starting totals'
              : 'All games'}
        </Text>
        {rows.length === 0 ? (
          <Text role="status" style={shared.body}>
            {period === 'all' ? 'No games yet.' : `No games in the ${chosen.name.toLowerCase()}.`}
          </Text>
        ) : (
          <View role="table" aria-label={title}>
            <View role="row" style={styles.row}>
              <Heading label="#" spokenLabel="Rank" style={styles.rank} />
              <Heading label="Player" style={styles.name} />
              <Heading label="W" spokenLabel="Wins" style={styles.wins} />
              <Heading label="L" spokenLabel="Losses" style={styles.count} />
              {hasTies && <Heading label="T" spokenLabel="Ties" style={styles.count} />}
              <Heading label="Win%" spokenLabel="Win percentage" style={styles.percentage} />
              <Heading label="GP" spokenLabel="Games played" style={styles.count} />
            </View>
            {rows.map((row) => (
              <Row
                key={row.player.id}
                row={row}
                hasTies={hasTies}
                onOpen={() => onOpenPlayer(row.player.id)}
              />
            ))}
          </View>
        )}
      </PageScroll>
      <View role="group" aria-label="Period" style={styles.periods}>
        {PERIODS.map((choice) => (
          <View key={choice.period} style={styles.period}>
            <Choice
              label={choice.label}
              accessibleLabel={choice.name}
              isChosen={choice.period === period}
              onPress={() => onChangePeriod(choice.period)}
            />
          </View>
        ))}
      </View>
    </Page>
  );
}

type HeadingProps = {
  label: string;
  /** Read aloud in place of a label that is too short to stand alone. */
  spokenLabel?: string;
  style: StyleProp<TextStyle>;
};

function Heading({ label, spokenLabel, style }: HeadingProps) {
  return (
    <Text role="columnheader" aria-label={spokenLabel} style={[shared.small, styles.strong, style]}>
      {label}
    </Text>
  );
}

type RowProps = { row: LeaderboardRow; hasTies: boolean; onOpen: () => void };

function Row({ row, hasTies, onOpen }: RowProps) {
  const { player, rank, wins, losses, ties, winPercentage, gamesPlayed } = row;
  return (
    <View role="row" style={[styles.row, player.isYou && styles.you]}>
      <Cell style={styles.rank}>{rank}</Cell>
      <View role="cell" style={[styles.name, styles.unpositioned]}>
        <Pressable role="button" onPress={onOpen} style={styles.unpositioned}>
          <Text style={[shared.body, styles.strong]}>
            {player.name}
            {player.isYou && ' (you)'}
          </Text>
          <View style={StyleSheet.absoluteFill} />
        </Pressable>
      </View>
      <Text role="cell" style={[shared.number, styles.wins, styles.winsNumber]}>
        {wins}
      </Text>
      <Cell style={styles.count}>{losses}</Cell>
      {hasTies && <Cell style={styles.count}>{ties}</Cell>}
      <Cell style={styles.percentage}>{winPercentage.toFixed(1)}</Cell>
      <Cell style={styles.count}>{gamesPlayed}</Cell>
    </View>
  );
}

function Cell({ style, children }: { style: StyleProp<TextStyle>; children: ReactNode }) {
  return (
    <Text role="cell" style={[shared.small, styles.cell, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: targets.playing,
    paddingVertical: 6,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  you: { backgroundColor: colors.you },
  // Not grey, which is too faint on your row.
  cell: { fontVariant: ['tabular-nums'], color: colors.text },
  strong: { fontWeight: '700' },
  // Lets what fills the button spread over the whole row, above the other cells, so
  // that the row can be tapped anywhere.
  unpositioned: { position: 'static', zIndex: 1 },
  rank: { width: 20 },
  // The numbers' columns are wide enough for three digits.
  wins: { width: 52, textAlign: 'right' },
  winsNumber: { fontSize: 22, lineHeight: 26 },
  count: { width: 28, textAlign: 'right' },
  percentage: { width: 46, textAlign: 'right' },
  // Lets a long name wrap instead of pushing the numbers off the screen.
  name: { flex: 1, minWidth: 0 },
  periods: { flexDirection: 'row', gap: 8 },
  // "All time" needs more room than the others.
  period: { flexGrow: 1 },
});
