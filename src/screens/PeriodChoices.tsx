import { StyleSheet, View } from 'react-native';

import type { Period } from '../session/groupSession';
import { Choice } from './Choice';

/** `name` is read aloud in place of the label, and says which period is empty. */
const PERIODS: { period: Period; label: string; name: string }[] = [
  { period: 'all', label: 'All time', name: 'All time' },
  { period: 'week', label: '1W', name: 'Past week' },
  { period: 'month', label: '1M', name: 'Past month' },
  { period: 'year', label: '1Y', name: 'Past year' },
];

/** Says that there is nothing in a period, such as "No games in the past week." */
export function describeNone(things: string, period: Period): string {
  if (period === 'all') return `No ${things} yet.`;
  const { name } = PERIODS.find((choice) => choice.period === period)!;
  return `No ${things} in the ${name.toLowerCase()}.`;
}

type PeriodChoicesProps = { period: Period; onChange: (period: Period) => void };

/** Chooses what a leaderboard covers. */
export function PeriodChoices({ period, onChange }: PeriodChoicesProps) {
  return (
    <View role="group" aria-label="Period" style={styles.periods}>
      {PERIODS.map((choice) => (
        <View key={choice.period} style={styles.period}>
          <Choice
            label={choice.label}
            accessibleLabel={choice.name}
            isChosen={choice.period === period}
            onPress={() => onChange(choice.period)}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  periods: { flexDirection: 'row', gap: 8 },
  // "All time" needs more room than the others.
  period: { flexGrow: 1 },
});
