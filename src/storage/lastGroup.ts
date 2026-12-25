import type { LastGroup } from '../session/groupSession';

const KEY = 'braket.lastGroupId';

/** Keeps the last group used in the browser, or until the page closes if that's blocked. */
export function createBrowserLastGroup(): LastGroup {
  let lastGroupId: string | undefined;
  try {
    lastGroupId = localStorage.getItem(KEY) ?? undefined;
  } catch {
    // The browser blocks saved data. Another group may open next time.
  }
  return {
    read: () => lastGroupId,
    save(groupId) {
      lastGroupId = groupId;
      try {
        localStorage.setItem(KEY, groupId);
      } catch {
        // As above.
      }
    },
  };
}
