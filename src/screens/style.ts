import { StyleSheet } from 'react-native';

/** The only place colors are named. The spec's "Look" table says what each is for. */
export const colors = {
  background: '#ffffff',
  text: '#1d1d1d',
  /** Text that matters less. */
  secondary: '#555555',
  /** Outlines of buttons, fields and boxes. */
  border: '#555555',
  /** Lines between rows. */
  line: '#c6c6c6',
  /** Main buttons and chosen options. */
  action: '#1d1d1d',
  actionText: '#ffffff',
  /** Behind what is missing, in place of the main button. */
  missing: '#e6e6e6',
  /** Being played now, and the current tab. */
  current: '#ffec53',
  /** Your row on the leaderboard. */
  you: '#00cffa',
  champion: '#ffce38',
  /** Winners and losers in the full bracket. */
  winner: '#0b7d2b',
  loser: '#c8102e',
  /** Errors and delete buttons. */
  problem: '#9b1c1c',
  /** The accent of each type of group. */
  basic: '#0b5cad',
  bowl: '#7b4a1e',
  kart: '#6a2c9c',
};

/** Blue, orange, cyan and gold. Text on them is `colors.text`, since white is too faint. */
const TEAM_COLORS = ['#008dcb', '#f47d4a', '#00cffa', '#ffce38'];

/** The color of a team by its number, from 1. They repeat after Team 4. */
export function teamColor(teamNumber: number): string {
  return TEAM_COLORS[(teamNumber - 1) % TEAM_COLORS.length];
}

/** The least height of something to tap. */
export const targets = {
  /** A page's main button. */
  main: 60,
  /** Anything tapped while playing. */
  playing: 48,
  /** Anything else. */
  other: 44,
};

/** Styles that browsers know and React Native's types don't. */
function webOnly(styles: Record<string, string>): object {
  return styles;
}

/** Archivo comes from the site itself. `public/index.html` names its files. */
export const fontFamily = 'Archivo, system-ui, sans-serif';

/** Extra wide and heavy, for titles and large numbers. */
const wide = { fontFamily, fontWeight: '800', ...webOnly({ fontStretch: '125%' }) } as const;

/** Shared by every screen: large, high contrast, main action at the bottom. */
export const shared = StyleSheet.create({
  /** Around everything. Keeps it clear of the notch and home bar, on every side. */
  app: {
    flex: 1,
    backgroundColor: colors.background,
    ...webOnly({
      paddingTop: 'env(safe-area-inset-top)',
      paddingRight: 'env(safe-area-inset-right)',
      paddingBottom: 'env(safe-area-inset-bottom)',
      paddingLeft: 'env(safe-area-inset-left)',
    }),
  },
  /** Around what isn't wider than a column, even in a wide window. */
  column: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  /** Goes with `column`, except for what needs the whole width. */
  screen: {
    flex: 1,
    padding: 16,
    gap: 14,
    // Scrolls as a whole when `scroll` is at its least height, such as with enlarged
    // text or sideways.
    ...webOnly({ overflowX: 'hidden', overflowY: 'auto' }),
  },
  /** The part of a screen that scrolls, above the buttons. Always leaves some to see. */
  scroll: { minHeight: 160 },
  content: { flexGrow: 1, gap: 14 },
  /** Around a title with a button beside it. The title takes `besideButton` too. */
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  besideButton: { flex: 1 },
  /** Two columns of equal width, such as for teams or names. */
  grid: webOnly({
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '10px',
  }),
  /** A whole team as one block. Its border keeps it from moving when it becomes a button. */
  teamBlock: { borderWidth: 4, borderRadius: 16 },
  /** The matchup being played, in either view of a bracket. */
  playing: { borderWidth: 3, borderColor: colors.text, backgroundColor: colors.current },
  title: { ...wide, fontSize: 28, lineHeight: 32, color: colors.text },
  /** A large number, such as a score. Digits are equally wide. */
  number: {
    ...wide,
    fontSize: 32,
    lineHeight: 36,
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
  heading: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  body: { fontFamily, fontSize: 17, lineHeight: 24, color: colors.text },
  /** Dates, column headings and other details. Nothing is smaller than 13. */
  small: { fontFamily, fontSize: 15, lineHeight: 20, color: colors.secondary },
  problem: {
    fontFamily,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    color: colors.problem,
  },
  input: {
    minHeight: targets.playing,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    fontFamily,
    // Under 16, iPhones zoom in on a field when it is tapped.
    fontSize: 18,
    color: colors.text,
    backgroundColor: colors.background,
  },
  button: {
    minHeight: targets.playing,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.action,
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: {
    fontFamily,
    fontSize: 18,
    fontWeight: '700',
    // Long labels wrap, within a word if they have to.
    maxWidth: '100%',
    textAlign: 'center',
    color: colors.actionText,
  },
});
