/**
 * Given as a `ref`, scrolls to what just appeared: down only if it is out of view, and
 * sideways until it is at the left.
 */
export function scrollIntoView(view: unknown) {
  // In a browser it is an element.
  (view as HTMLElement | null)?.scrollIntoView({ block: 'nearest', inline: 'start' });
}
