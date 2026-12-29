import type { GroupType } from '../session/groupSession';
import type { IconName } from './Icon';
import { colors } from './style';

/** The first page of each part of the app. A type of group has some of them. */
export const TABS = {
  play: { label: 'Play', icon: 'play' },
  games: { label: 'Games', icon: 'game' },
  brackets: { label: 'Brackets', icon: 'bracket' },
  leaderboard: { label: 'Leaderboard', icon: 'leaderboard' },
  bowl: { label: 'Bowl', icon: 'bowl' },
  history: { label: 'History', icon: 'history' },
  leaders: { label: 'Leaders', icon: 'leaderboard' },
  rings: { label: 'Rings', icon: 'ring' },
  groups: { label: 'Groups', icon: 'group' },
} as const satisfies Record<string, { label: string; icon: IconName }>;

export type Tab = keyof typeof TABS;

type GroupTypeEntry = {
  name: string;
  /** What it is for, for whoever is choosing one. */
  description: string;
  icon: IconName;
  accent: string;
  /** In order. The app opens on the first. */
  tabs: readonly [Tab, ...Tab[]];
};

/** Everything that sets the types of group apart by look, in the order they are offered. */
export const GROUP_TYPES: Record<GroupType, GroupTypeEntry> = {
  basic: {
    name: 'Basic',
    description: 'Team games and brackets, with random teams and a leaderboard.',
    icon: 'bracket',
    accent: colors.basic,
    tabs: ['play', 'games', 'brackets', 'leaderboard', 'groups'],
  },
  bowl: {
    name: 'Steve Young Bowl',
    description: 'Brackets between quarterbacks, played with drives.',
    icon: 'bowl',
    accent: colors.bowl,
    tabs: ['bowl', 'history', 'leaders', 'groups'],
  },
  kart: {
    name: 'Mario Kart',
    description: 'Games of 2 to 4 players. The winner gets a ring.',
    icon: 'ring',
    accent: colors.kart,
    tabs: ['play', 'history', 'rings', 'groups'],
  },
};
