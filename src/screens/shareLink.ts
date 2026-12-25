export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Opens the phone's share menu, or copies the link in browsers that have none. */
export async function shareLink(title: string, url: string): Promise<ShareResult> {
  if ('share' in navigator) {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // The browser has the menu but won't open it here, so copy instead.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch (error) {
    console.error(error);
    return 'failed';
  }
}
