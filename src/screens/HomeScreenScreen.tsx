import { Text, View } from 'react-native';

import { phone } from '../homeScreen';
import { Page, type PageLink, PageScroll } from './Page';
import { shared } from './style';

const IPHONE_STEPS = [
  'On this page, tap Share.',
  'Tap “View More”, if you see it, then “Add to Home Screen”.',
  'If you see “Open as Web App”, leave it on. Tap “Add”.',
  'Open Braket from the new icon, and sign in once.',
];

// The installed app shares the browser's sign-in, so nobody signs in again.
const ANDROID_STEPS = [
  'Open your browser’s menu.',
  'Tap “Add to home screen” or “Install app”.',
  'Open Braket from the new icon.',
];

/** The steps for adding the app to the home screen. */
export function HomeScreenScreen({ back }: { back: PageLink }) {
  const steps = phone === 'iphone' ? IPHONE_STEPS : ANDROID_STEPS;
  return (
    <Page back={back}>
      <PageScroll title="Add to home screen">
        <View style={{ gap: 8 }}>
          {steps.map((step, index) => (
            <Text key={step} style={shared.body}>
              {index + 1}. {step}
            </Text>
          ))}
        </View>
      </PageScroll>
    </Page>
  );
}
