/** Such as "Fri, Dec 25, 2026", in the phone's language. */
export function describeDate(date: string): string {
  // Read and written in the same zone, so that it can't become the day before.
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
