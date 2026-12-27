import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, shared, targets } from './style';

type TeamChoiceProps = {
  name: string;
  /** A line for each player, or how many there are. */
  players: string[];
  /** Left out in a bracket, whose teams have none. */
  color?: string;
  isChosen: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** A whole team to tap, such as the one that won. Goes in a `shared.grid`. */
export function TeamChoice(props: TeamChoiceProps) {
  const { name, players, color, isChosen, disabled = false, onPress } = props;
  return (
    <Pressable
      role="button"
      aria-pressed={isChosen}
      disabled={disabled}
      onPress={onPress}
      style={[styles.team, { backgroundColor: color }]}
    >
      <Text style={[shared.number, styles.name, isChosen && styles.chosen]}>
        {isChosen && '✓ '}
        {name}
      </Text>
      {players.map((player, index) => (
        <Text key={index} style={[shared.body, styles.player]}>
          {player}
        </Text>
      ))}
      {players.length === 0 && <Text style={[shared.body, styles.player]}>No players</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  team: {
    minHeight: targets.playing,
    paddingBottom: 6,
    borderWidth: 4,
    borderColor: colors.action,
    borderRadius: 16,
    overflow: 'hidden',
  },
  name: { paddingHorizontal: 8, paddingVertical: 4, fontSize: 22, lineHeight: 28 },
  // The color stays, so that the team can still be told by it.
  chosen: { color: colors.actionText, backgroundColor: colors.action },
  player: { paddingHorizontal: 8, fontWeight: '600' },
});
