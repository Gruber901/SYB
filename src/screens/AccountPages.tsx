import { useState } from 'react';

import type { GroupSession } from '../session/groupSession';
import { AccountScreen } from './AccountScreen';
import { ChangePasswordScreen } from './ChangePasswordScreen';
import { DeleteAccountScreen } from './DeleteAccountScreen';
import type { PageLink } from './Page';

type AccountPagesProps = {
  session: GroupSession;
  email: string;
  hasUnsharedChanges: boolean;
  /** Leaves the account pages. */
  back: PageLink;
};

/** Moves between the pages about this person's account. */
export function AccountPages({ session, email, hasUnsharedChanges, back }: AccountPagesProps) {
  const [page, setPage] = useState<'account' | 'change-password' | 'delete'>('account');
  const toAccount: PageLink = { label: 'Account', onPress: () => setPage('account') };
  switch (page) {
    case 'account':
      return (
        <AccountScreen
          session={session}
          email={email}
          hasUnsharedChanges={hasUnsharedChanges}
          onChangePassword={() => setPage('change-password')}
          onDelete={() => setPage('delete')}
          back={back}
        />
      );
    case 'change-password':
      return <ChangePasswordScreen session={session} email={email} back={toAccount} />;
    case 'delete':
      return <DeleteAccountScreen session={session} email={email} back={toAccount} />;
  }
}
