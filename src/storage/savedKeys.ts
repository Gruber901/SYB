const KEY = 'braket.keys';

/**
 * The keys that may sign this person in, on this device only. There are two while a
 * reset hasn't been confirmed: the new one, then the one before it.
 */
export type SavedKeys = {
  read(): string[];
  save(keys: string[]): void;
};

/** Keeps the keys in the browser, or until the page closes if that's blocked. */
export function createBrowserSavedKeys(): SavedKeys {
  let keys: string[] = [];
  try {
    keys = localStorage.getItem(KEY)?.split(' ') ?? [];
  } catch {
    // The browser blocks saved data.
  }
  return {
    read: () => keys,
    save(next) {
      keys = next;
      try {
        localStorage.setItem(KEY, next.join(' '));
      } catch {
        // As above.
      }
    },
  };
}
