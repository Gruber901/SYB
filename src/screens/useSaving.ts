import { useEffect, useRef, useState } from 'react';

import { useIsSlow } from './useIsSlow';

export type Saving = {
  isSaving: boolean;
  hasFailed: boolean;
  /** Whether saving has taken long enough that the connection is probably the cause. */
  isSlow: boolean;
  /**
   * Runs `action`. Returns true if it worked and the screen is still showing,
   * so that a late save doesn't act on a screen the person has left.
   */
  save(action: () => Promise<unknown>): Promise<boolean>;
};

/** Tracks a change while it is being saved. */
export function useSaving(): Saving {
  const [progress, setProgress] = useState<'idle' | 'saving' | 'failed'>('idle');
  const isShowing = useRef(false);
  useEffect(() => {
    isShowing.current = true;
    return () => {
      isShowing.current = false;
    };
  }, []);
  const isSaving = progress === 'saving';
  const isSlow = useIsSlow(isSaving);
  return {
    isSaving,
    hasFailed: progress === 'failed',
    isSlow,
    async save(action) {
      setProgress('saving');
      try {
        await action();
        setProgress('idle');
        return isShowing.current;
      } catch (error) {
        console.error(error);
        setProgress('failed');
        return false;
      }
    },
  };
}
