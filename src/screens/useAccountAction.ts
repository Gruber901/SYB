import { useState } from 'react';

import type { AccountProblem } from '../session/groupSession';
import { type Saving, useSaving } from './useSaving';

export type AccountAction = {
  saving: Saving;
  /** Why the last try didn't work, if the person can do something about it. */
  problem?: AccountProblem;
  /** Returns true if it worked and the screen is still showing. */
  run(action: () => Promise<AccountProblem | undefined>): Promise<boolean>;
  clearProblem(): void;
};

/** Tracks something about an account while it is being done. */
export function useAccountAction(): AccountAction {
  const [problem, setProblem] = useState<AccountProblem>();
  const saving = useSaving();
  return {
    saving,
    problem,
    async run(action) {
      let found: AccountProblem | undefined;
      setProblem(undefined);
      const isDone = await saving.save(async () => {
        found = await action();
      });
      setProblem(found);
      return isDone && !found;
    },
    clearProblem: () => setProblem(undefined),
  };
}
