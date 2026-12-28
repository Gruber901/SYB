/**
 * The address of the page that a home screen icon is made from. `public/index.html`
 * leaves the manifest out there, since its fixed starting address would replace the key.
 */
const PATH = '/home-screen';
const DISMISSED = 'braket.isHomeScreenLineDismissed';

/** Whether this is the home screen app, rather than a browser. */
export const isHomeScreenApp =
  ('standalone' in navigator && navigator.standalone === true) ||
  matchMedia('(display-mode: standalone)').matches;

/** The phone in use, or nothing on a computer. */
export const phone: 'iphone' | 'android' | undefined = findPhone();

function findPhone() {
  if (/android/i.test(navigator.userAgent)) return 'android';
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return 'iphone';
  // iPads say that they are Macs, which have no touch screen.
  const isIPad = /macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  return isIPad ? 'iphone' : undefined;
}

/** Whether the page for making an icon was loaded, and not the icon itself opened. */
export const isMakingIcon = window.location.pathname === PATH && !isHomeScreenApp;

/** The key in the address, if there is one. */
export function readKey(): string | undefined {
  return new URLSearchParams(window.location.hash.slice(1)).get('key') ?? undefined;
}

/**
 * Loads the page that an icon is made from, unless it is open with this key already.
 * `wasReset` is whether the page says so once it has loaded.
 */
export function loadPageWithKey(key: string, wasReset = false) {
  const address = `${PATH}#key=${key}`;
  if (window.location.pathname + window.location.hash === address) return;
  // Changing only the part after "#" wouldn't load the page.
  window.history.replaceState({ wasReset }, '', address);
  window.location.reload();
}

/** Whether the page was loaded because the key was just reset. */
export function wasKeyReset(): boolean {
  return window.history.state?.wasReset === true;
}

/**
 * Removes the key or invite from the address. The home screen app stays on the page its
 * icon was made from: on another, an iPhone shows the browser's bars.
 */
export function clearAddress() {
  window.history.replaceState(null, '', isHomeScreenApp ? window.location.pathname : '/');
}

export function isLineDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED) !== null;
  } catch {
    return false;
  }
}

export function dismissLine() {
  try {
    localStorage.setItem(DISMISSED, 'true');
  } catch {
    // The browser blocks saved data. The line comes back next time.
  }
}
