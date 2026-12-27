import { StyleSheet, Text, View } from 'react-native';

import type { SideKey, Sides } from '../session/groupSession';
import { NumberInput } from './NumberInput';
import type { Points } from './points';
import { shared } from './style';

type ScoreFieldsProps = {
  names: Sides<string>;
  points: Points;
  /** Whether the score says who won, so that it can't be tapped. */
  isDeciding: boolean;
  onChange: (side: SideKey, digits: string) => void;
};

/** Where the score of a game can be entered, under the teams it belongs to. */
export function ScoreFields({ names, points, isDeciding, onChange }: ScoreFieldsProps) {
  const field = (side: SideKey) => (
    <View style={styles.field}>
      <Text style={[shared.body, styles.name]}>{names[side]}</Text>
      <View style={styles.input}>
        <NumberInput
          accessibleLabel={`${names[side]} score`}
          value={points[side]}
          onChange={(digits) => onChange(side, digits)}
        />
      </View>
    </View>
  );
  return (
    <View style={styles.score}>
      <Text role="status" style={shared.heading}>
        {isDeciding ? 'The score sets who won' : 'Score (optional)'}
      </Text>
      <View style={shared.grid}>
        {field('a')}
        {field('b')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  score: { gap: 8 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, minWidth: 0 },
  input: { width: 76 },
});
