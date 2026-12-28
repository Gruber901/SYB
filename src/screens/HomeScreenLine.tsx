import { useState } from 'react';
import { View } from 'react-native';

import { dismissLine, isHomeScreenApp, isLineDismissed, phone } from '../homeScreen';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { shared } from './style';

/** On the first tab, leads to the steps for adding the app to the home screen, until dismissed. */
export function HomeScreenLine({ onOpen }: { onOpen: () => void }) {
  const [isDismissed, setIsDismissed] = useState(isLineDismissed);
  if (!phone || isHomeScreenApp || isDismissed) return null;
  return (
    <View style={[shared.column, { paddingHorizontal: 16, paddingBottom: 14 }]}>
      <ButtonPair
        left={<Button label="Add to home screen" look="plain" onPress={onOpen} />}
        right={
          <Button
            label="Not now"
            accessibleLabel="Don’t show “Add to home screen” here again"
            look="plain"
            onPress={() => {
              dismissLine();
              setIsDismissed(true);
            }}
          />
        }
      />
    </View>
  );
}
