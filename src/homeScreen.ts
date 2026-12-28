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
