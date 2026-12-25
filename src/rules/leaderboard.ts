import { bothSides, type GameResult, type Sides } from './games';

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

type FinishedGame = { sides: Sides<string[]>; result: GameResult };

/**
 * Ranks the players who have a game by wins, then win percentage. Players equal on
 * both share a rank, and stay in the order given.
 */
export function rankPlayers<Player extends { id: string }>(
  players: Player[],
  games: FinishedGame[],
): Standing<Player>[] {
  const ordered = players
    .map((player) => ({ player, ...countResults(player.id, games) }))
    .filter(({ gamesPlayed }) => gamesPlayed > 0)
    .sort(byBest);
  return ordered.map((standing) => ({
    ...standing,
    // The place of the first player who is equal, so the ranks after them are skipped.
    rank: ordered.findIndex((other) => byBest(standing, other) === 0) + 1,
  }));
}

function byBest(a: Results, b: Results): number {
  return b.wins - a.wins || b.winPercentage - a.winPercentage;
}

function countResults(playerId: string, games: FinishedGame[]): Results {
  const played = games.filter(({ sides }) => bothSides(sides).includes(playerId));
  const ties = played.filter(({ result }) => result === 'tie').length;
  const wins = played.filter(
    ({ sides, result }) => result !== 'tie' && sides[result].includes(playerId),
  ).length;
  const gamesPlayed = played.length;
  return {
    wins,
    losses: gamesPlayed - wins - ties,
    ties,
    gamesPlayed,
    winPercentage: (100 * (wins + ties / 2)) / gamesPlayed,
  };
}
