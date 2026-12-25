/**
 * Lets the site open without signal after a first visit. Left out during
 * development, where a saved copy would hide changes to the code.
 */
export function registerServiceWorker() {
  if (__DEV__ || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/service-worker.js').catch((error) => {
    // The site still works, but needs signal to open.
    console.error(error);
  });
}
