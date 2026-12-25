import { useEffect, useState } from 'react';

const SLOW_AFTER_MS = 8000;

/**
 * Whether `waiting` has been true for a while: unless given another time, long
 * enough that the connection is probably the cause.
 */
export function useIsSlow(waiting: boolean, slowAfterMs = SLOW_AFTER_MS): boolean {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setIsSlow(true), slowAfterMs);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [waiting, slowAfterMs]);
  return isSlow;
}
