import {
  bothSides,
  type DateRange,
  type GameResult,
  isCount,
  isWithin,
  type Sides,
} from './games';

/** Results from before the app, which have no dates. */
export type StartingTotals = { wins: number; losses: number; ties: number };

export const NO_STARTING_TOTALS: StartingTotals = { wins: 0, losses: 0, ties: 0 };

/** A player's record, and where it puts them among the others. */
export type Standing<Player> = {
  player: Player;
  /** Counts from 1. */
  rank: number;
} & Results;

type Results = {
  wins: number;
  losses: number;
  ties: number;
  gamesPlayed: number;
  /** From 0 to 100, with a tie counting as half a win. */
  winPercentage: number;
};

type FinishedGame = { date: string; sides: Sides<string[]>; result: GameResult };

/**
 * Ranks the players who have a record by wins, then win percentage. Players equal on
 * both share a rank, and stay in the order given. With a range, only games played
 * in it count. Without one, starting totals count too.
 */
export function rankPlayers<Player extends { id: string; startingTotals: StartingTotals }>(
  players: Player[],
  games: FinishedGame[],
  range?: DateRange,
): Standing<Player>[] {
  const counted = range ? games.filter(({ date }) => isWithin(date, range)) : games;
  const ordered = players
    .map((player) => ({
      player,
      ...countResults(
        player.id,
        counted,
        range ? NO_STARTING_TOTALS : player.startingTotals,
      ),
    }))
    .filter(({ gamesPlayed }) => gamesPlayed > 0)
    .sort(byBest);
  return addRanks(ordered, byBest);
}

/** Something that counts for a player on a calendar date, such as a bowl they won. */
export type Counted = { playerId: string; date: string };

/** How many a player has, and where that puts them among the others. */
export type CountStanding<Player> = {
  player: Player;
  /** Counts from 1. */
  rank: number;
  count: number;
};

/**
 * Ranks the players who have any by how many they have. Equal players share a rank, and
 * stay in the order given. With a range, only what is dated in it counts.
 */
export function rankByCount<Player extends { id: string }>(
  players: Player[],
  all: Counted[],
  range?: DateRange,
): CountStanding<Player>[] {
  const counted = range ? all.filter(({ date }) => isWithin(date, range)) : all;
  const byMost = (a: { count: number }, b: { count: number }) => b.count - a.count;
  const ordered = players
    .map((player) => ({
      player,
      count: counted.filter(({ playerId }) => playerId === player.id).length,
    }))
    .filter(({ count }) => count > 0)
    .sort(byMost);
  return addRanks(ordered, byMost);
}

/** Gives players in order their ranks. Those that `compare` finds equal share one. */
function addRanks<T>(ordered: T[], compare: (a: T, b: T) => number): (T & { rank: number })[] {
  return ordered.map((standing) => ({
    ...standing,
    // The place of the first player who is equal, so the ranks after them are skipped.
    rank: ordered.findIndex((other) => compare(standing, other) === 0) + 1,
  }));
}

export function areValidStartingTotals({ wins, losses, ties }: StartingTotals): boolean {
  return [wins, losses, ties].every(isCount);
}

export function hasStartingTotals({ wins, losses, ties }: StartingTotals): boolean {
  return wins + losses + ties > 0;
}

function byBest(a: Results, b: Results): number {
  return b.wins - a.wins || b.winPercentage - a.winPercentage;
}

function countResults(
  playerId: string,
  games: FinishedGame[],
  starting: StartingTotals,
): Results {
  const played = games.filter(({ sides }) => bothSides(sides).includes(playerId));
  const tiedGames = played.filter(({ result }) => result === 'tie').length;
  const wonGames = played.filter(
    ({ sides, result }) => result !== 'tie' && sides[result].includes(playerId),
  ).length;
  const wins = starting.wins + wonGames;
  const losses = starting.losses + played.length - wonGames - tiedGames;
  const ties = starting.ties + tiedGames;
  const gamesPlayed = wins + losses + ties;
  return {
    wins,
    losses,
    ties,
    gamesPlayed,
    winPercentage: (100 * (wins + ties / 2)) / gamesPlayed,
  };
}
