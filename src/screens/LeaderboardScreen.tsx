import type { ReactNode } from 'react';
import {
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from 'react-native';

import type { LeaderboardRow } from '../session/groupSession';
import { Button } from './Button';
import { colors, shared } from './style';

type LeaderboardScreenProps = {
  /** The best first. */
  leaderboard: LeaderboardRow[];
  onBack: () => void;
};

/** Shows everyone's record from the games that count. */
export function LeaderboardScreen({ leaderboard, onBack }: LeaderboardScreenProps) {
  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Leaderboard
        </Text>
        {leaderboard.length === 0 ? (
          <Text style={shared.body}>No games yet.</Text>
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
              <Row key={row.player.id} row={row} />
            ))}
          </View>
        )}
      </ScrollView>
      <Button label="Back" look="plain" onPress={onBack} />
    </View>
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
    <Text role="columnheader" aria-label={spokenLabel} style={[styles.heading, style]}>
      {label}
    </Text>
  );
}

function Row({ row }: { row: LeaderboardRow }) {
  const { player, rank, wins, losses, ties, winPercentage, gamesPlayed } = row;
  return (
    <View role="row" style={styles.row}>
      <Cell style={styles.rank}>{rank}</Cell>
      <Cell style={[styles.name, styles.strong]}>
        {player.name}
        {player.isYou && ' (you)'}
      </Cell>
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
  rank: { width: 24 },
  // Wide enough for three digits in an iPhone's font, which is wider than most.
  count: { width: 34, textAlign: 'right' },
  percentage: { width: 50, textAlign: 'right' },
  // Lets a long name wrap instead of pushing the numbers off the screen.
  name: { flex: 1, minWidth: 0 },
});
