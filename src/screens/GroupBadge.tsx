import { StyleSheet, View } from 'react-native';

import type { GroupType } from '../session/groupSession';
import { GROUP_TYPES } from './groupTypes';
import { Icon } from './Icon';
import { colors } from './style';

/** A group's icon on its accent color. Always beside the name of its type. */
export function GroupBadge({ type }: { type: GroupType }) {
  const { icon, accent } = GROUP_TYPES[type];
  return (
    <View style={[styles.badge, { backgroundColor: accent }]}>
      <Icon name={icon} color={colors.actionText} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
