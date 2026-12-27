import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, shared, targets } from './style';

const TABS = [
  { name: 'play', label: 'Play' },
  { name: 'leaderboard', label: 'Leaderboard' },
  { name: 'brackets', label: 'Brackets' },
  { name: 'history', label: 'History' },
] as const;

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
    <View role="tablist" aria-label="Parts of the app" style={styles.tabs}>
      {TABS.map(({ name, label }) => {
        const isCurrent = name === current;
        return (
          <Pressable
            key={name}
            role="tab"
            aria-selected={isCurrent}
            onPress={() => onOpen(name)}
            style={[styles.tab, isCurrent && styles.current]}
          >
            <Text style={[shared.small, styles.label]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: colors.line,
  },
  tab: {
    minHeight: targets.playing,
    // Longer names get more room.
    flexGrow: 1,
    flexShrink: 1,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 4,
    borderColor: 'transparent',
  },
  current: { borderColor: colors.text, backgroundColor: colors.current },
  // The same for the current one, so that the tabs don't move.
  label: { fontWeight: '700', color: colors.text },
});
