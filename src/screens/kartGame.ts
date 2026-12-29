import {
  canRace,
  type GameDetails,
  MAX_RACERS,
  MIN_RACERS,
  type PlayerView,
} from '../session/groupSession';

/** What is still needed before a Mario Kart game can be saved. */
export function describeMissingRacers(
  racers: PlayerView[],
  winner: PlayerView | undefined,
): string | undefined {
  if (!canRace(racers.length)) return `Tap the ${MIN_RACERS} to ${MAX_RACERS} who are racing`;
  if (!winner) return 'Tap who gets the ring to save';
  return undefined;
}

/** How a Mario Kart game is saved: the winner on side A, and everyone else on side B. */
export function toKartGame(
  racers: PlayerView[],
  winner: PlayerView,
): Pick<GameDetails, 'sides' | 'outcome'> {
  const others = racers.filter(({ id }) => id !== winner.id);
  return { sides: { a: [winner.id], b: others.map(({ id }) => id) }, outcome: 'a' };
}
