import { useEffect, useState } from 'react';

const SLOW_AFTER_MS = 8000;

/** Whether `waiting` has been true long enough that the connection is probably the cause. */
export function useIsSlow(waiting: boolean): boolean {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [waiting]);
  return isSlow;
}
