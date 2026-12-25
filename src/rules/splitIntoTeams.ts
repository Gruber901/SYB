export const MIN_TEAMS = 2;

/** Whether the players can make that many teams, with at least one player on each. */
export function canSplit(playerCount: number, teamCount: number): boolean {
  return Number.isInteger(teamCount) && teamCount >= MIN_TEAMS && teamCount <= playerCount;
}

/**
 * Splits the players at random into teams whose sizes differ by at most one.
 * Which teams get the extra players is random too. `random` returns a number
 * from 0 up to but not including 1. Check `canSplit` first.
 */
export function splitIntoTeams(
  playerIds: string[],
  teamCount: number,
  random: () => number,
): string[][] {
  const teams = Array.from({ length: teamCount }, (): string[] => []);
  // The first teams dealt to get the extras.
  const dealingOrder = shuffle(teams, random);
  shuffle(playerIds, random).forEach((playerId, position) => {
    dealingOrder[position % teamCount].push(playerId);
  });
  return teams;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const shuffled = [...items];
  for (let last = shuffled.length - 1; last > 0; last--) {
    const chosen = Math.floor(random() * (last + 1));
    [shuffled[last], shuffled[chosen]] = [shuffled[chosen], shuffled[last]];
  }
  return shuffled;
}
