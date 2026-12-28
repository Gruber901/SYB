import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupType } from '../session/groupSession';
import { GroupBadge } from './GroupBadge';
import { GROUP_TYPES } from './groupTypes';
import { colors, shared } from './style';

type GroupTypeCardProps = {
  type: GroupType;
  isChosen: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** One of the types a new group can have, outlined in its accent color when it is chosen. */
export function GroupTypeCard({ type, isChosen, disabled, onPress }: GroupTypeCardProps) {
  const { name, description, accent } = GROUP_TYPES[type];
  return (
    <Pressable
      role="button"
      aria-pressed={isChosen}
      disabled={disabled}
      onPress={onPress}
      style={[styles.card, isChosen && { borderColor: accent }]}
    >
      <GroupBadge type={type} />
      <View style={styles.words}>
        <Text style={shared.heading}>{name}</Text>
        <Text style={shared.small}>{description}</Text>
      </View>
      <Text aria-hidden style={[shared.heading, styles.mark, { color: accent }]}>
        {isChosen && '✓'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    // As wide when it isn't chosen, so that nothing moves.
    borderWidth: 3,
    borderColor: colors.line,
    borderRadius: 12,
  },
  words: { flex: 1 },
  mark: { width: 18 },
});
