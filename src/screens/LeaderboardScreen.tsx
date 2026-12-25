import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from 'react-native';

import type {
  DateRange,
  GroupSession,
  GroupView,
  LeaderboardRow,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { Choice } from './Choice';
import { DateField } from './DateField';
import { colors, shared } from './style';

/**
 * What the leaderboard covers. The dates are kept while they aren't used. One is
 * missing until it is changed, and empty while it is incomplete.
 */
export type Period = { isAllTime: boolean } & Partial<DateRange>;

type LeaderboardScreenProps = {
  session: GroupSession;
  group: GroupView;
  period: Period;
  onChangePeriod: (period: Period) => void;
  onOpenPlayer: (playerId: string) => void;
  onBack: () => void;
};

/** Shows everyone's record from the games that count, for all time or between two dates. */
export function LeaderboardScreen(props: LeaderboardScreenProps) {
  const { session, group, period, onChangePeriod, onOpenPlayer, onBack } = props;
  const { isAllTime } = period;
  // This year so far, unless changed. Worked out here, so that an app left open
  // overnight includes the new day.
  const today = session.today();
  const range = { from: period.from ?? `${today.slice(0, 4)}-01-01`, to: period.to ?? today };
  const problem = isAllTime ? undefined : describeProblem(range);
  const leaderboard = isAllTime ? group.leaderboard : session.leaderboardBetween(range);

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Leaderboard
        </Text>
        {problem || leaderboard.length === 0 ? (
          <Text role="status" style={shared.body}>
            {problem ?? (isAllTime ? 'No games yet.' : 'No games between these dates.')}
          </Text>
        ) : (
          <View role="table" aria-label="Leaderboard">
            <View role="row" style={styles.row}>
              <Heading label="#" spokenLabel="Rank" style={styles.rank} />
              <Heading label="Player" style={styles.name} />
              <Heading label="W" spokenLabel="Wins" style={styles.count} />
              <Heading label="L" spokenLabel="Losses" style={styles.count} />
              <Heading label="T" spokenLabel="Ties" style={styles.count} />
              <Heading label="Win%" spokenLabel="Win percentage" style={styles.percentage} />
              <Heading label="GP" spokenLabel="Games played" style={styles.count} />
            </View>
            {leaderboard.map((row) => (
              <Row key={row.player.id} row={row} onOpen={() => onOpenPlayer(row.player.id)} />
            ))}
          </View>
        )}
      </ScrollView>
      {!isAllTime && (
        <ButtonPair
          left={
            <DateField
              label="From"
              value={range.from}
              onChange={(from) => onChangePeriod({ ...period, from })}
            />
          }
          right={
            <DateField
              label="To"
              value={range.to}
              onChange={(to) => onChangePeriod({ ...period, to })}
            />
          }
        />
      )}
      <ButtonPair
        left={
          <Choice
            label="All time"
            isChosen={isAllTime}
            onPress={() => onChangePeriod({ ...period, isAllTime: true })}
          />
        }
        right={
          <Choice
            label="Date range"
            isChosen={!isAllTime}
            onPress={() => onChangePeriod({ ...period, isAllTime: false })}
          />
        }
      />
      <Button label="Back" look="plain" onPress={onBack} />
    </View>
  );
}

function describeProblem({ from, to }: DateRange): string | undefined {
  if (from === '' || to === '') return 'Choose both dates.';
  if (from > to) return 'The “From” date is after the “To” date.';
  return undefined;
}

type HeadingProps = {
  label: string;
  /** Read aloud in place of a label that is too short to stand alone. */
  spokenLabel?: string;
  style: StyleProp<TextStyle>;
};

function Heading({ label, spokenLabel, style }: HeadingProps) {
  return (
    <Text role="columnheader" aria-label={spokenLabel} style={[styles.heading, style]}>
      {label}
    </Text>
  );
}

function Row({ row, onOpen }: { row: LeaderboardRow; onOpen: () => void }) {
  const { player, rank, wins, losses, ties, winPercentage, gamesPlayed } = row;
  return (
    <View role="row" style={styles.row}>
      <Cell style={styles.rank}>{rank}</Cell>
      <View role="cell" style={[styles.name, styles.unpositioned]}>
        <Pressable role="button" onPress={onOpen} style={styles.unpositioned}>
          <Text style={[styles.cell, styles.strong]}>
            {player.name}
            {player.isYou && ' (you)'}
          </Text>
          <View style={StyleSheet.absoluteFill} />
        </Pressable>
      </View>
      <Cell style={[styles.count, styles.strong]}>{wins}</Cell>
      <Cell style={styles.count}>{losses}</Cell>
      <Cell style={styles.count}>{ties}</Cell>
      <Cell style={styles.percentage}>{winPercentage.toFixed(1)}</Cell>
      <Cell style={styles.count}>{gamesPlayed}</Cell>
    </View>
  );
}

function Cell({ style, children }: { style: StyleProp<TextStyle>; children: ReactNode }) {
  return (
    <Text role="cell" style={[styles.cell, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  heading: { fontSize: 15, fontWeight: '700', color: colors.text },
  cell: { fontSize: 17, color: colors.text, fontVariant: ['tabular-nums'] },
  strong: { fontWeight: '700' },
  // Lets what fills the button spread over the whole row, above the other cells, so
  // that the row can be tapped anywhere.
  unpositioned: { position: 'static', zIndex: 1 },
  rank: { width: 24 },
  // Wide enough for three digits in an iPhone's font, which is wider than most.
  count: { width: 34, textAlign: 'right' },
  percentage: { width: 50, textAlign: 'right' },
  // Lets a long name wrap instead of pushing the numbers off the screen.
  name: { flex: 1, minWidth: 0 },
});
