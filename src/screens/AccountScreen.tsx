import { Text } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type AccountScreenProps = {
  session: GroupSession;
  email: string;
  hasUnsharedChanges: boolean;
  onChangePassword: () => void;
  back: PageLink;
};

/** Shows whose account this is, and signs out. */
export function AccountScreen(props: AccountScreenProps) {
  const { session, email, hasUnsharedChanges, onChangePassword, back } = props;
  const saving = useSaving();
  const signOut = () => saving.save(session.signOut);

  return (
    <Page back={back}>
      <PageScroll title="Account">
        <Text style={shared.body}>
          You’re signed in as <Text style={{ fontWeight: '700' }}>{email}</Text>. Only you
          see your email.
        </Text>
        <Button
          label="Change password"
          look="plain"
          disabled={saving.isSaving}
          onPress={onChangePassword}
        />
        {hasUnsharedChanges ? (
          <ButtonWithWarning
            label="Sign out"
            warning="Some of your changes haven’t been shared yet. If you sign out now, they’re shared only if you sign in here again."
            confirmLabel="Yes, sign out"
            disabled={saving.isSaving}
            onConfirm={signOut}
          />
        ) : (
          <Button
            label="Sign out"
            look="plain"
            disabled={saving.isSaving}
            onPress={signOut}
          />
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="You’re still signed in." />
    </Page>
  );
}
