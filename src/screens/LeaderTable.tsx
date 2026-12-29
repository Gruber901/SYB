import type { ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View } from 'react-native';

import type { LeaderboardRow, PlayerView } from '../session/groupSession';
import { colors, shared, targets } from './style';

export type LeaderColumn<Row> = {
  label: string;
  /** Read aloud in place of a label that is too short to stand alone. */
  spokenLabel?: string;
  width: number;
  /** Shown larger, as what the players are ranked by. */
  isMain?: boolean;
  valueOf: (row: Row) => ReactNode;
};

// The numbers' columns are wide enough for three digits.
const COUNT_WIDTH = 28;
export const MAIN_WIDTH = 52;

const WINS_AND_LOSSES: LeaderColumn<LeaderboardRow>[] = [
  { label: 'W', spokenLabel: 'Wins', width: MAIN_WIDTH, isMain: true, valueOf: (row) => row.wins },
  { label: 'L', spokenLabel: 'Losses', width: COUNT_WIDTH, valueOf: (row) => row.losses },
];
const TIES: LeaderColumn<LeaderboardRow> = {
  label: 'T',
  spokenLabel: 'Ties',
  width: COUNT_WIDTH,
  valueOf: (row) => row.ties,
};
const GAMES_PLAYED: LeaderColumn<LeaderboardRow> = {
  label: 'GP',
  spokenLabel: 'Games played',
  width: COUNT_WIDTH,
  valueOf: (row) => row.gamesPlayed,
};
const SHARE_AND_GAMES: LeaderColumn<LeaderboardRow>[] = [
  {
    label: 'Win%',
    spokenLabel: 'Win percentage',
    width: 46,
    valueOf: (row) => row.winPercentage.toFixed(1),
  },
  GAMES_PLAYED,
];

/** The columns of a player's record. A bowl group has no ties. */
export const RECORD_COLUMNS = [...WINS_AND_LOSSES, TIES, ...SHARE_AND_GAMES];
export const RECORD_COLUMNS_WITHOUT_TIES = [...WINS_AND_LOSSES, ...SHARE_AND_GAMES];
/** In a Mario Kart group, where a win is a ring. */
export const RING_COLUMNS: LeaderColumn<LeaderboardRow>[] = [
  { label: 'Rings', width: MAIN_WIDTH, isMain: true, valueOf: (row) => row.wins },
  { ...GAMES_PLAYED, label: 'Games', width: 60 },
];

type LeaderTableProps<Row> = {
  /** Read aloud. */
  label: string;
  /** The best first. */
  rows: Row[];
  columns: LeaderColumn<Row>[];
  onOpenPlayer: (playerId: string) => void;
};

/** Players by rank, with their numbers. */
export function LeaderTable<Row extends { player: PlayerView; rank: number }>({
  label,
  rows,
  columns,
  onOpenPlayer,
}: LeaderTableProps<Row>) {
  return (
    <View role="table" aria-label={label}>
      <View role="row" style={styles.row}>
        <Heading label="#" spokenLabel="Rank" style={styles.rank} />
        <Heading label="Player" style={styles.name} />
        {columns.map(({ label: heading, spokenLabel, width }) => (
          <Heading
            key={heading}
            label={heading}
            spokenLabel={spokenLabel}
            style={[styles.value, { width }]}
          />
        ))}
      </View>
      {rows.map((row) => {
        const { player, rank } = row;
        return (
          <View key={player.id} role="row" style={[styles.row, player.isYou && styles.you]}>
            <Text role="cell" style={[shared.small, styles.cell, styles.rank]}>
              {rank}
            </Text>
            <View role="cell" style={[styles.name, styles.unpositioned]}>
              <Pressable
                role="button"
                onPress={() => onOpenPlayer(player.id)}
                style={styles.unpositioned}
              >
                <Text style={[shared.body, styles.strong]}>
                  {player.name}
                  {player.isYou && ' (you)'}
                </Text>
                <View style={StyleSheet.absoluteFill} />
              </Pressable>
            </View>
            {columns.map(({ label: heading, width, isMain, valueOf }) => (
              <Text
                key={heading}
                role="cell"
                style={[
                  isMain ? [shared.number, styles.mainNumber] : [shared.small, styles.cell],
                  styles.value,
                  { width },
                ]}
              >
                {valueOf(row)}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
}

type HeadingProps = { label: string; spokenLabel?: string; style: StyleProp<TextStyle> };

function Heading({ label, spokenLabel, style }: HeadingProps) {
  return (
    <Text role="columnheader" aria-label={spokenLabel} style={[shared.small, styles.strong, style]}>
      {label}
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
  value: { textAlign: 'right' },
  mainNumber: { fontSize: 22, lineHeight: 26 },
  // Lets a long name wrap instead of pushing the numbers off the screen.
  name: { flex: 1, minWidth: 0 },
});
