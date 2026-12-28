import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { clearAddress, isHomeScreenApp, loadPageWithKey, phone, wasKeyReset } from '../homeScreen';
import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { Missing } from './Missing';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type HomeScreenScreenProps = { session: GroupSession; back: PageLink };

/** The steps for adding the app to the home screen. An iPhone's icon carries the key. */
export function HomeScreenScreen({ session, back }: HomeScreenScreenProps) {
  if (phone === 'iphone') return <KeyPage session={session} back={back} />;
  return (
    <Page back={back}>
      <PageScroll title="Add to home screen">
        <Steps
          steps={[
            'Open your browser’s menu.',
            'Tap “Add to home screen” or “Install app”.',
            'Open Braket from the new icon.',
          ]}
        />
      </PageScroll>
    </Page>
  );
}

function KeyPage({ session, back }: HomeScreenScreenProps) {
  const title = isHomeScreenApp ? 'Your key' : 'Add to home screen';
  const [key, setKey] = useState<string>();
  const [copied, setCopied] = useState<'copied' | 'failed'>();
  const [isReset, setIsReset] = useState(wasKeyReset);
  const making = useSaving();
  const resetting = useSaving();

  /** Shows the key, which in a browser has to be in the address as the page loads. */
  function use(next: string, wasReset = false) {
    setKey(next);
    if (!isHomeScreenApp) loadPageWithKey(next, wasReset);
  }

  const make = () => making.save(async () => use(await session.createKey()));
  useEffect(() => {
    make();
    return clearAddress;
    // Only when the screen opens; after a failure, the person tries again.
  }, []);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('copied');
    } catch (error) {
      console.error(error);
      setCopied('failed');
    }
  }

  async function reset() {
    setCopied(undefined);
    setIsReset(await resetting.save(async () => use(await session.resetKey(), true)));
  }

  if (key === undefined) {
    return (
      <Page
        back={back}
        main={
          making.hasFailed ? (
            <Button label="Try again" onPress={make} />
          ) : (
            <Missing text="Getting ready…" />
          )
        }
      >
        <PageScroll title={title} />
        <SavingProblem saving={making} failure="This page isn’t ready yet." />
      </Page>
    );
  }

  return (
    <Page back={back}>
      <PageScroll title={title}>
        {isHomeScreenApp ? (
          <Text style={shared.body}>
            You’re using the home screen app. To be yourself in another copy too, copy your
            key and paste it there.
          </Text>
        ) : (
          <>
            <Text style={shared.body}>
              Already have a Braket icon? Delete it first. If you created a group in it,
              copy that group’s invite link before you do. You’ll need the link to get back
              in, and you won’t be its creator any more.
            </Text>
            <Steps
              steps={[
                'On this page, tap Share.',
                'Tap “View More”, if you see it, then “Add to Home Screen”.',
                'If you see “Open as Web App”, leave it on. Tap “Add”.',
                'Open Braket from the new icon. Your groups are there.',
              ]}
            />
            <Text role="heading" style={shared.heading}>
              Your key
            </Text>
          </>
        )}
        <Text style={shared.body}>
          {!isHomeScreenApp &&
            'The icon signs you in with a private key. If it opens without your groups, copy the key and paste it there. '}
          Anyone who has your key can act as you, so don’t share it.
        </Text>
        <Button
          label="Copy key"
          look="plain"
          disabled={resetting.isSaving}
          onPress={() => copy(key)}
        />
        {copied === 'copied' && (
          <Text role="status" style={shared.body}>
            The key was copied.
          </Text>
        )}
        {copied === 'failed' && (
          <>
            <Text role="alert" style={shared.problem}>
              The key couldn’t be copied. Select it here and copy it.
            </Text>
            <Text selectable style={shared.body}>
              {key}
            </Text>
          </>
        )}
        <ButtonWithWarning
          // Asks afresh once the key has changed.
          key={key}
          label="Reset key"
          warning="Reset the key? The current one stops working, and your other copies of Braket are signed out. An icon you already have needs to be deleted and added again."
          confirmLabel="Yes, reset"
          disabled={resetting.isSaving}
          onConfirm={reset}
        />
        {isReset && (
          <Text role="status" style={shared.body}>
            The key was reset.
          </Text>
        )}
      </PageScroll>
      <SavingProblem saving={resetting} failure="The key wasn’t reset." />
    </Page>
  );
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <View style={{ gap: 8 }}>
      {steps.map((step, index) => (
        <Text key={step} style={shared.body}>
          {index + 1}. {step}
        </Text>
      ))}
    </View>
  );
}
