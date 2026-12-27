import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { BracketView } from '../session/groupSession';
import { BracketIcons } from './BracketIcons';
import { count } from './count';
import { nameRound } from './matchNames';
import { colors, shared } from './style';

type BracketCardProps = { bracket: BracketView; onPress: () => void };

/** A bracket in a list: an outlined card, unlike the rows of groups and games. */
export function BracketCard({ bracket, onPress }: BracketCardProps) {
  const { name, isBowl, teams, rounds, nextToPlay, champion } = bracket;
  // Short, so that it fits on one line on Play.
  const kind = isBowl ? 'Bowl' : 'Team bracket';
  const details = champion
    ? [`Won by ${champion.players.map((player) => player.name).join(', ')}`]
    : [
        count(teams.length, isBowl ? 'player' : 'team'),
        nextToPlay && nameRound(nextToPlay.round, rounds.length),
      ];
  return (
    <Pressable role="button" onPress={onPress} style={styles.card}>
      <BracketIcons isBowl={isBowl} />
      <View style={styles.words}>
        <Text style={[shared.body, styles.name]}>{name}</Text>
        <Text style={shared.small}>
          {[kind, ...details].filter(Boolean).join(' · ')}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
  },
  words: { flex: 1 },
  name: { fontWeight: '700' },
});
