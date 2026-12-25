import { StyleSheet, Text, View } from 'react-native';

import { Button } from './Button';
import { shared } from './style';

type Step = {
  /** A symbol, such as "+". */
  symbol: string;
  accessibleLabel: string;
  disabled: boolean;
  onPress: () => void;
};

/** A label between two buttons that step through what it says. */
export function Stepper({ label, back, next }: { label: string; back: Step; next: Step }) {
  const button = ({ symbol, ...step }: Step) => (
    <View style={styles.step}>
      <Button label={symbol} look="plain" {...step} />
    </View>
  );
  return (
    <View style={styles.row}>
      {button(back)}
      <Text role="status" style={[shared.heading, styles.label]}>
        {label}
      </Text>
      {button(next)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  step: { width: 64 },
  label: { flex: 1, textAlign: 'center' },
});
