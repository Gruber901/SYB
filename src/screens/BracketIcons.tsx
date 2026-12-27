import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';

type BracketIconsProps = { isBowl: boolean; size?: number };

/** Marks a bracket, with a football beside it for a Steve Young Bowl. */
export function BracketIcons({ isBowl, size }: BracketIconsProps) {
  return (
    <View style={styles.icons}>
      <Icon name="bracket" size={size} />
      {isBowl && <Icon name="bowl" size={size} />}
    </View>
  );
}

const styles = StyleSheet.create({ icons: { flexDirection: 'row', gap: 4 } });
