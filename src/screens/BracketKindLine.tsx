import { StyleSheet, Text, View } from 'react-native';

import { BracketIcons } from './BracketIcons';
import { shared } from './style';

/** Says which kind of bracket a page shows, above its name. */
export function BracketKindLine({ isBowl }: { isBowl: boolean }) {
  return (
    <View style={styles.line}>
      <BracketIcons isBowl={isBowl} size={18} />
      <Text style={shared.small}>{isBowl ? 'Steve Young Bowl' : 'Team bracket'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
