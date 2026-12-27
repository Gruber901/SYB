import { ScrollView, Text, View } from 'react-native';

import { Button } from './Button';
import { shared } from './style';

/** Shown when the app can't open. Opened from the home screen, it has no reload button. */
export function ProblemScreen({ problem }: { problem: string }) {
  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="alert" style={shared.problem}>
          {problem}
        </Text>
      </ScrollView>
      <Button label="Try again" onPress={() => window.location.reload()} />
    </View>
  );
}
