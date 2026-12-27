import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlayerView } from '../session/groupSession';
import { colors, shared, targets, teamColor } from './style';

type TeamBlockProps = {
  number: number;
  players: PlayerView[];
  /** Given when the whole block is one button. Its players can't be tapped then. */
  onPress?: () => void;
  /** Given when each player is a button. */
  playerButtons?: {
    /** The player picked out, waiting for a team to be tapped. */
    chosenId?: string;
    /** Read aloud after a name, when a tap does something at once. */
    hint?: string;
    disabled: boolean;
    onPress: (playerId: string) => void;
  };
};

/** A team as a block of its color. Goes in a `shared.grid`, which puts two side by side. */
export function TeamBlock({ number, players, onPress, playerButtons }: TeamBlockProps) {
  const color = teamColor(number);
  const content = (
    <>
      <Text role={onPress ? undefined : 'heading'} style={[shared.number, styles.title]}>
        Team {number}
      </Text>
      {players.length === 0 && <Text style={shared.body}>No players</Text>}
      {players.map((player) => {
        const { id, name, isYou } = player;
        if (!playerButtons) {
          return (
            <View key={id} style={styles.player}>
              <PlayerName player={player} />
            </View>
          );
        }
        const { chosenId, hint, disabled } = playerButtons;
        const isChosen = id === chosenId;
        return (
          <Pressable
            key={id}
            role="button"
            aria-label={[name, isYou && 'you', hint].filter(Boolean).join(', ')}
            aria-pressed={hint ? undefined : isChosen}
            disabled={disabled}
            onPress={() => playerButtons.onPress(id)}
            style={[styles.player, isChosen && styles.chosen]}
          >
            <PlayerName player={player} isChosen={isChosen} />
          </Pressable>
        );
      })}
    </>
  );
  if (!onPress) {
    return (
      <View style={[styles.block, { backgroundColor: color, borderColor: color }]}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={[styles.block, styles.button, { backgroundColor: color }]}
    >
      {content}
    </Pressable>
  );
}

function PlayerName({ player, isChosen }: { player: PlayerView; isChosen?: boolean }) {
  return (
    <>
      <Text style={[shared.body, styles.name, isChosen && styles.chosenText]}>
        {isChosen && '✓ '}
        {player.name}
      </Text>
      {player.isYou && <Text style={[shared.small, styles.you]}>You</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  block: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    // Always there, so that nothing moves when the block becomes a button.
    borderWidth: 4,
    borderRadius: 16,
  },
  button: { borderColor: colors.action },
  title: { paddingHorizontal: 6, fontSize: 24, lineHeight: 30 },
  player: {
    minHeight: targets.playing,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // "You" goes under a name that leaves no room beside it.
    flexWrap: 'wrap',
    alignContent: 'center',
    columnGap: 6,
    borderTopWidth: 1,
    borderColor: colors.text,
  },
  // Without the least width, a long word would run out of the block instead of breaking.
  name: { flexShrink: 1, minWidth: 0, fontSize: 20, fontWeight: '700' },
  chosen: { backgroundColor: colors.action },
  chosenText: { color: colors.actionText },
  you: {
    paddingHorizontal: 6,
    borderRadius: 6,
    fontWeight: '700',
    color: colors.text,
    backgroundColor: colors.background,
  },
});
