import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { colors, shared, targets } from './style';

const TABS = [
  { name: 'play', label: 'Play', icon: 'play' },
  { name: 'games', label: 'Games', icon: 'game' },
  { name: 'brackets', label: 'Brackets', icon: 'bracket' },
  { name: 'leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
  { name: 'groups', label: 'Groups', icon: 'group' },
] as const satisfies { name: string; label: string; icon: IconName }[];

/** The first page of each part of the app. */
export type Tab = (typeof TABS)[number]['name'];

type TabsProps = {
  /** The name of the tab that the open page belongs to. */
  current: string;
  onOpen: (tab: Tab) => void;
};

/** The parts of the app, always at the bottom. The current one has a bar above it. */
export function Tabs({ current, onOpen }: TabsProps) {
  return (
    <View role="tablist" aria-label="Parts of the app" style={[shared.column, styles.tabs]}>
      {TABS.map(({ name, label, icon }) => {
        const isCurrent = name === current;
        return (
          <Pressable
            key={name}
            role="tab"
            aria-selected={isCurrent}
            onPress={() => onOpen(name)}
            style={[styles.tab, isCurrent && styles.current]}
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
  current: { borderColor: colors.text, backgroundColor: colors.current },
  // The same for the current one, so that the tabs don't move.
  label: { fontSize: 13, lineHeight: 16, fontWeight: '700', color: colors.text },
});
