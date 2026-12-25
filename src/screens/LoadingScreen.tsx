import { Text, View } from 'react-native';

import { shared } from './style';
import { useIsSlow } from './useIsSlow';

export function LoadingScreen() {
  const isSlow = useIsSlow(true);
  return (
    <View style={shared.screen}>
      <Text style={shared.body}>Loading…</Text>
      {isSlow && (
        <Text role="alert" style={shared.problem}>
          This is taking a while. Check your connection.
        </Text>
      )}
    </View>
  );
}
