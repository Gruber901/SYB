/** How long the app is away before it may restart, which loses a half-typed score. */
const BREAK_MS = 30 * 60 * 1000;
/** How long after returning it may still restart, before somebody is typing again. */
const RESTART_WITHIN_MS = 5000;

/**
 * Restarts the app into a newly published version when it is returned to after a long
 * break. By itself, it looks for one only when it starts.
 */
export function restartAfterBreak() {
  let leftAt: number | undefined;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      leftAt = Date.now();
      return;
    }
    const returnedAt = Date.now();
    if (leftAt === undefined || returnedAt - leftAt < BREAK_MS) return;
    // The service worker answers once the latest version is saved, so that the restart
    // opens it. Without signal, it doesn't answer.
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data: latestFiles }: MessageEvent<string[]>) => {
      const isInTime = Date.now() - returnedAt < RESTART_WITHIN_MS;
      if (isInTime && !isRunning(latestFiles)) window.location.reload();
    };
    navigator.serviceWorker?.controller?.postMessage('save-latest', [port2]);
  });
}

/** Whether the code now running is that of the version made of these files. */
function isRunning(files: string[]) {
  const scripts = [...document.querySelectorAll('script[src^="/"]')];
  return scripts.every((script) => files.includes(script.getAttribute('src')!));
}
