import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupType } from '../session/groupSession';
import { GROUP_TYPES, type Tab, TABS } from './groupTypes';
import { Icon } from './Icon';
import { colors, shared, targets } from './style';

type TabsProps = {
  /** Of the open group. */
  type: GroupType;
  /** The name of the tab that the open page belongs to. */
  current: string;
  onOpen: (tab: Tab) => void;
};

/** The parts of the app, always at the bottom. The current one has a bar above it. */
export function Tabs({ type, current, onOpen }: TabsProps) {
  const { tabs, accent } = GROUP_TYPES[type];
  return (
    <View role="tablist" aria-label="Parts of the app" style={[shared.column, styles.tabs]}>
      {tabs.map((name) => {
        const { label, icon } = TABS[name];
        const isCurrent = name === current;
        return (
          <Pressable
            key={name}
            role="tab"
            aria-selected={isCurrent}
            onPress={() => onOpen(name)}
            style={[styles.tab, isCurrent && styles.current, isCurrent && { borderColor: accent }]}
          >
            <Icon name={icon} />
            <Text style={[shared.small, styles.label]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: colors.line,
  },
  tab: {
    minHeight: targets.playing,
    // Longer names get more room.
    flexGrow: 1,
    flexShrink: 1,
    paddingHorizontal: 2,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 4,
    borderColor: 'transparent',
  },
  current: { backgroundColor: colors.current },
  // The same for the current one, so that the tabs don't move.
  label: { fontSize: 13, lineHeight: 16, fontWeight: '700', color: colors.text },
});
