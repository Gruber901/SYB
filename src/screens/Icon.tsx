import { colors } from './style';

/** What each icon draws, on a square of 24. */
const PATHS = {
  play: 'M7 4v16l13-8z',
  /** A game: a scoreboard with 2 and 1 on it. */
  game: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM12 5v14M5.5 9.5h3V12h-3v2.5h3M15.8 10l1.4-.7v5.4',
  /** A bracket: two matches that lead to a third. */
  bracket: 'M3 3h6v6H3M3 15h6v6H3M9 6h5v12H9M14 12h7',
  /** A Steve Young Bowl, beside the bracket: a football. */
  bowl: 'M4 20C1.5 11 11 1.5 20 4c2.5 9-7 18.5-16 16zM9 15l6-6M10 11l3 3M12 9l3 3',
  /** Mario Kart, and a win in it: a ring with a stone. */
  ring: 'M12 7.5a7 7 0 1 1 0 14 7 7 0 1 1 0-14zM10 1.5h4L15.5 4 12 7.5 8.5 4z',
  /** A clock. */
  history: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18zM12 7v5l3.5 2',
  leaderboard: 'M3 20v-6h6M9 20V5h6v15M15 10h6v10M2 20h20',
  /** A group: two people. */
  group:
    'M9 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 1 1 0-7zM2.5 20c0-3.5 2.7-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2.2.7 3.5 2.5 3.5 5.2',
};

export type IconName = keyof typeof PATHS;

type IconProps = { name: IconName; size?: number; color?: string };

/** A line drawing. Always beside a word that says the same, so it isn't read aloud. */
export function Icon({ name, size = 24, color = colors.text }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
