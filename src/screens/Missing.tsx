import { StyleSheet, Text, View } from 'react-native';

import { colors, shared, targets } from './style';

/** Says what is still needed, in place of a page's main button and as tall as one. */
export function Missing({ text }: { text: string }) {
  return (
    <View role="status" style={styles.missing}>
      <Text style={[shared.body, styles.text]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  missing: {
    minHeight: targets.main,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    justifyContent: 'center',
    backgroundColor: colors.missing,
  },
  text: { textAlign: 'center' },
});
