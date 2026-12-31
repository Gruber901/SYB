import {
  canStartBowl,
  countOffense,
  countTouchdowns,
  type Drive,
  drawCaptains,
  dropAfterDecided,
  forfeitWinnerOf,
  hasExtraReceiver,
  isDecided,
  isValidOffense,
  MAX_BOWL_PLAYERS,
  MIN_BOWL_PLAYERS,
  nextDriver,
  type OffenseAndDefense,
  otherSide,
  overtimeRoundOf,
  pairKey,
  winnerAfter,
} from '../rules/bowl';
import {
  advancingFrom,
  arrangeRounds,
  type BracketMatch,
  canMakeBracket,
  type MatchPosition,
  MAX_BRACKET_TEAMS,
  MIN_BRACKET_TEAMS,
  isSamePosition,
  listLaterMatches,
  previousPosition,
} from '../rules/bracket';
import {
  areSameSides,
  areValidSides,
  bothSides,
  type DateRange,
  type GameResult,
  isCalendarDate,
  isValidScore,
  type Period,
  resultOfScore,
  type Score,
  type SideKey,
  type Sides,
  startOfPeriod,
  toCalendarDate,
} from '../rules/games';
import { canRace, isKartGame, MAX_RACERS, MIN_RACERS } from '../rules/kart';
import {
  areValidStartingTotals,
  type Counted,
  type CountStanding,
  hasStartingTotals,
  NO_STARTING_TOTALS,
  rankByCount,
  rankPlayers,
  type Standing,
  type StartingTotals,
} from '../rules/leaderboard';
import { shuffle } from '../rules/shuffle';
import { canSplit, MIN_TEAMS, splitIntoTeams } from '../rules/splitIntoTeams';
import {
  type Account,
  type AccountProblem,
  accountProblemOf,
  type BracketRecord,
  type BracketTeam,
  type CurrentTeamsRecord,
  type DriveRecord,
  type GameRecord,
  type GroupData,
  type GroupRecord,
  type GroupType,
  type GuestRecord,
  type InvitedGroupData,
  type InviteRecord,
  isRefusal,
  type MatchupRecord,
  type MemberRecord,
  type Membership,
  type PlayerRecord,
  type RecordChanges,
  type RecordFields,
  type RecordUpdate,
  type Storage,
  type StoredRecord,
  type Unsubscribe,
} from '../storage/storage';

export {
  canMakeBracket,
  canRace,
  canStartBowl,
  type MatchPosition,
  MAX_BOWL_PLAYERS,
  MAX_BRACKET_TEAMS,
  MAX_RACERS,
  MIN_BOWL_PLAYERS,
  MIN_BRACKET_TEAMS,
  MIN_RACERS,
  MIN_TEAMS,
  otherSide,
  previousPosition,
};
export {
  bothSides,
  type GameResult,
  hasStartingTotals,
  type Period,
  resultOfScore,
  type Score,
  type SideKey,
  type Sides,
  type StartingTotals,
};
export type { AccountProblem, GroupType };
export const MAX_NAME_LENGTH = 40;
export const MIN_PASSWORD_LENGTH = 8;

export type PlayerView = {
  id: string;
  name: string;
  /** Whether this is the player linked to this phone. */
  isYou: boolean;
  isCreator: boolean;
  /** Results from before the app. They count only in the leaderboard for all time. */
  startingTotals: StartingTotals;
  /** Whether the player can be deleted outright, rather than only hidden. */
  canDelete: boolean;
  /** Whether this person may remove the access of the member who is this player. */
  canRemoveAccess: boolean;
};

export type TeamView = {
  /** Counts from 1. */
  number: number;
  /** By name. Can be empty once players have been moved by hand. */
  players: PlayerView[];
};

export type CurrentTeamsView = {
  teams: TeamView[];
  /** The teams that have a player, so that a game can be recorded for them. */
  playable: TeamView[];
  /** Whether enough players are left to give every team one. */
  canReshuffle: boolean;
};

export type GameView = {
  id: string;
  /** The calendar date it was played, such as "2026-12-25". */
  date: string;
  /** By name. Includes players who have since been hidden. */
  sides: Sides<PlayerView[]>;
  result: GameResult;
  /** Missing if only the winner or tie was recorded. */
  score?: Score;
  /** The player linked to the phone that last changed it. */
  lastChangedBy?: PlayerView;
  /** The bracket match it decides, or was meant to before an earlier result changed. */
  bracketMatch?: MatchPosition & {
    bracketId: string;
    bracketName: string;
    /** Whether that bracket is a Steve Young Bowl. */
    isBowl: boolean;
    roundCount: number;
  };
  /**
   * The later matches in its bracket that were played because of who won it, the
   * next one first. They are cleared if another side turns out to have won, or if
   * the game is deleted. In a bowl, some may have only drives, without a result.
   */
  laterMatches: MatchPosition[];
  /** Why a deleted game can't be restored for now. Missing if it can be. */
  restoreProblem?: RestoreProblem;
};

/**
 * Either the game's bracket is deleted too, or its match doesn't have the same side A
 * and side B any more, as after an earlier result or the order changed, or its matchup
 * has new drives, or sides that don't fit who caught a touchdown. Or its match was
 * forfeited since, and a later match was played because of that.
 */
export type RestoreProblem =
  | 'bracket-deleted'
  | 'sides-changed'
  | 'matchup-changed'
  | 'later-match-played';

export type BracketTeamView = {
  id: string;
  /** In a bowl, the quarterback's name. */
  name: string;
  /** By name. Includes players who have since been hidden. */
  players: PlayerView[];
  /** Whether this quarterback left the bowl. Always false for a team. */
  hasLeft: boolean;
};

export type BracketMatchView = BracketMatch<BracketTeamView, GameView> & {
  /**
   * Only in a bowl, once both quarterbacks are known. Missing if one left before the
   * first drive, since it is never played.
   */
  matchup?: MatchupView;
};

/** What a match in a bowl has besides its two quarterbacks. */
export type MatchupView = {
  /** Which side's quarterback picks the offense. */
  captain: SideKey;
  /**
   * Everyone in the bowl but the two quarterbacks and those who left, by name. That
   * includes those already knocked out as quarterbacks. From the first drive on, everyone
   * who was picked.
   */
  available: PlayerView[];
  /** How many of those go on offense. The rest go on defense. */
  offenseSize: number;
  /** Whether offense has one more than defense, so that a receiver sits out each play. */
  hasExtraReceiver: boolean;
  /** Who plays with and against both quarterbacks, by name. Missing until picked. */
  sides?: OffenseAndDefense<PlayerView>;
  /**
   * Whether a touchdown has to name who caught it, which it does while someone on offense
   * is still in the bowl.
   */
  needsCatcher: boolean;
  /** Whether the sides can be picked or changed, which they can until the first drive. */
  canPickSides: boolean;
  /** Whether who drives first can change: once sides are picked, until the first drive. */
  canSwapFirst: boolean;
  /** In order. Empty for a matchup that was won before the app had drives. */
  drives: DriveView[];
  /** The touchdowns of each quarterback so far. */
  touchdowns: Score;
  /** Whose drive is next. Missing until sides are picked, and once there is a winner. */
  next?: {
    side: SideKey;
    /** How many drives came before it. */
    order: number;
    /** Counts from 1. Missing in regulation. */
    overtimeRound?: number;
  };
  /**
   * Who wins if the matchup is ended now. Only without a result or forfeit, and only if the drives
   * decide it or the quarterback with one left can't draw level.
   */
  winnerIfEnded?: SideKey;
};

export type DriveView = Drive & {
  /**
   * Missing without a touchdown, if nobody was left on offense, or if it was recorded when the
   * app didn't ask for a catch.
   */
  caughtBy?: PlayerView;
  /** Counts from 1. Missing in regulation. */
  overtimeRound?: number;
};

/** What someone enters about a drive. A defensive touchdown isn't a touchdown here. */
export type DriveResult =
  | { isTouchdown: false }
  | {
      isTouchdown: true;
      /** The ID of someone on offense. Can be left out only without a `needsCatcher`. */
      caughtBy?: string;
    };

/** What correcting a drive would do besides changing the score. */
export type DriveChange = {
  /** Who goes on from the matchup after it. Missing if the matchup is then open. */
  advancing?: SideKey;
  /** How many overtime tries it removes, since the matchup is decided before them. */
  removedTries: number;
  /** The later matches it clears because someone else goes on, or nobody yet. */
  matchesToClear: MatchPosition[];
};

export type BracketView = {
  id: string;
  name: string;
  /** Whether it is a Steve Young Bowl, where each team is one quarterback. */
  isBowl: boolean;
  /** With the top position first. */
  teams: BracketTeamView[];
  /**
   * The first round first, and the final last. The winners of each two
   * neighbouring matches meet in the next round.
   */
  rounds: BracketMatchView[][];
  /**
   * The matchup being played: the first with a drive but no result or forfeit. Always
   * missing between teams, since only their results are recorded.
   */
  playing?: MatchPosition;
  /** The one being played, or else the first left to play. Missing without any. */
  nextToPlay?: MatchPosition;
  /** Missing until the final is played or forfeited. */
  champion?: BracketTeamView;
  /**
   * The calendar date of the final, once there is a champion. If the final was forfeited,
   * the last date that someone played or left.
   */
  finishedOn?: string;
  /** Whether the order can change, which it can until the first result or drive. */
  canReorder: boolean;
  /** How many games stop counting if the bracket is deleted. */
  gameCount: number;
};

export type DeletedBracketView = {
  id: string;
  name: string;
  /** How many games are restored with it. */
  gameCount: number;
  /** The player linked to the phone that deleted it. */
  deletedBy?: PlayerView;
};

/** What someone enters about a bracket match that was played. */
export type MatchResult = {
  /** Whoever has more points, if there is a score that isn't level. */
  winner: SideKey;
  score?: Score;
  /** Unless given, today, or the date it already has when a result is corrected. */
  date?: string;
};

/** What someone enters about a new bracket. */
export type BracketDetails = {
  name: string;
  /** In any order, since the bracket's order is drawn at random. */
  teams: { name: string; playerIds: string[] }[];
};

/** What someone enters about a new bowl. */
export type BowlDetails = {
  name: string;
  /** Everyone who showed up, in any order. Each is entered as a quarterback. */
  playerIds: string[];
};

export type LeaderboardRow = Standing<PlayerView>;

/** The leaderboard for a period. */
export type PeriodLeaderboard = {
  /** Everyone with a record in the period, the best first. */
  rows: LeaderboardRow[];
  /** The first date covered. The last is today. Missing for all time. */
  from?: string;
};

/** How many of something a player has, such as bowls won. */
export type CountRow = CountStanding<PlayerView>;

/** Who has the most in a period, without those who have none. */
export type BowlLeaders = {
  /** By the date a bowl finished. */
  bowlsWon: CountRow[];
  /** Touchdowns as quarterback, by the date they were recorded. */
  thrown: CountRow[];
  /** The same touchdowns, for whoever caught them. */
  caught: CountRow[];
};

/** A player's touchdowns in every bowl. */
export type TouchdownTotals = { asQuarterback: number; caught: number };

/** What someone enters about a game. */
export type GameDetails = {
  /** A calendar date, such as "2026-12-25". */
  date: string;
  /** IDs of the players on each side. */
  sides: Sides<string[]>;
  /** A score decides the result by itself, so the two can't disagree. */
  outcome: GameResult | Score;
};

/**
 * The parts of a game to change. An outcome means nothing without knowing the
 * sides it was entered for, so the two are always given together.
 */
export type GameChanges = { date?: string } & (
  | Pick<GameDetails, 'sides' | 'outcome'>
  | { sides?: undefined; outcome?: undefined }
);

export type GroupView = {
  id: string;
  name: string;
  type: GroupType;
  /** Everyone who isn't hidden, by name. */
  players: PlayerView[];
  hiddenPlayers: PlayerView[];
  /** Missing until teams are first made. */
  currentTeams?: CurrentTeamsView;
  /** Newest first. */
  games: GameView[];
  /** The last one deleted first. Those that went with a deleted bracket aren't listed. */
  deletedGames: GameView[];
  /** The latest one made first. */
  brackets: BracketView[];
  /** Those with a champion, the last one finished first. */
  finishedBrackets: BracketView[];
  /** Brackets that can be restored, the last one deleted first. */
  deletedBrackets: DeletedBracketView[];
  /** For all time: everyone with a record, hidden players included, the best first. */
  leaderboard: LeaderboardRow[];
  /** Whether this person may delete the group. */
  canDelete: boolean;
  /** Missing until `createInvite` has been called once for the group. */
  inviteLink?: string;
};

export type ListedPlayer = { id: string; name: string };

/** A listed player whose name was typed, and whether someone else already is them. */
export type NameMatch = ListedPlayer & { isTaken: boolean };

export type GroupSummary = { id: string; name: string; type: GroupType };

/** A group that someone created, and the other members, who could take it over. */
export type CreatedGroup = { id: string; name: string; others: ListedPlayer[] };

/**
 * What becomes of each group that someone created, by its ID: the player ID of its new
 * creator, or null to delete it, which only a group without other members can be.
 */
export type SettledGroups = Record<string, string | null>;

export type SessionState =
  /** Nobody is signed in on this browser. */
  | {
      status: 'signed-out';
      /** Whether an invite link is open, which continues after signing in. */
      isOpeningInvite: boolean;
    }
  /** Someone is signed in, but hasn't confirmed their email yet. */
  | {
      status: 'unconfirmed';
      email: string;
      /** Whether the email with the link couldn't be sent the last time. */
      isEmailUnsent: boolean;
    }
  | {
      status: 'loading';
      /** Whether this is for an invite link, which needs signal. */
      isOpeningInvite: boolean;
      /** Groups to open instead, in case this one can't be loaded without signal. */
      otherGroups: GroupSummary[];
    }
  | { status: 'failed' }
  /** `email` and `hasUnsharedChanges` are as with a group. */
  | { status: 'no-group'; email: string; hasUnsharedChanges: boolean }
  /** An invite link is open, and this person can join its group. */
  | {
      status: 'invited';
      groupName: string;
      groupType: GroupType;
      /** Everyone whose name is free, hidden players included, by name. */
      players: ListedPlayer[];
    }
  /** The open invite link is incomplete or no longer works. */
  | { status: 'invite-refused' }
  | {
      status: 'group';
      group: GroupView;
      /** Every group this person belongs to, by name. */
      groups: GroupSummary[];
      /** This person's own, which other members never see. */
      email: string;
      /** Whether changes made on this phone are still waiting to be shared. */
      hasUnsharedChanges: boolean;
      /**
       * Whether a change to this group was undone because it couldn't be saved,
       * as when the database refuses it. True until `dismissRefusedChange` is
       * called. Not known for changes made before the app was last closed.
       */
      wasChangeRefused: boolean;
    };

export type GroupSession = {
  /** Keeps the state up to date until the returned function is called. */
  start(): Unsubscribe;
  getState(): SessionState;
  /** Calls `listener` whenever the state changes. */
  subscribe(listener: () => void): Unsubscribe;

  // These need signal. They return what went wrong if the person can do something about it.

  /**
   * Creates an account, signs in to it and emails a link to confirm the address. Refused
   * for a password under `MIN_PASSWORD_LENGTH`.
   */
  createAccount(email: string, password: string): Promise<AccountProblem | undefined>;
  signIn(email: string, password: string): Promise<AccountProblem | undefined>;
  /** Emails a link that sets a new password, if the address has an account. */
  sendPasswordReset(email: string): Promise<AccountProblem | undefined>;
  /** Emails the link that confirms the address again. */
  sendConfirmation(): Promise<AccountProblem | undefined>;
  /** Gives up an account whose email isn't confirmed, to use a different one. */
  discardAccount(): Promise<AccountProblem | undefined>;

  /**
   * Replaces the password of whoever is signed in. Refused for a new one under
   * `MIN_PASSWORD_LENGTH`.
   */
  changePassword(current: string, next: string): Promise<AccountProblem | undefined>;

  /** Finds the groups to settle before `deleteAccount`. Fails without signal. */
  loadCreatedGroups(): Promise<CreatedGroup[]>;
  /**
   * Deletes the account of whoever is signed in, for good. Their player in each group is
   * hidden, and its name is free. If this fails halfway, doing it again finishes it.
   * Changes nothing while there are unshared changes, or a group they created that isn't
   * settled as its members are now.
   */
  deleteAccount(
    password: string,
    settled?: SettledGroups,
  ): Promise<AccountProblem | undefined>;

  /**
   * Signs out, with or without signal. Changes that weren't shared yet are kept, and
   * shared once the same person signs in here again.
   */
  signOut(): Promise<void>;

  /**
   * Creates a group and opens it. Its type can't change afterwards. Fails without signal,
   * and is not done later.
   */
  createGroup(details: {
    type: GroupType;
    groupName: string;
    playerName: string;
  }): Promise<void>;
  /** Switches to another group this person belongs to. */
  openGroup(groupId: string): void;

  /**
   * Follows a link that may be an invite, and returns whether it is one. Anything
   * else is ignored.
   */
  openInviteLink(link: string): boolean;
  /**
   * Joins the invited group as a new player, and opens it. If the name is
   * already listed, returns that player without joining, to ask "Is this you?", or
   * for a different name if it is taken.
   */
  join(name: string): Promise<NameMatch | undefined>;
  /**
   * Joins the invited group as a listed player whose name is free, and opens it.
   * Returns false without joining if the name was just taken.
   */
  joinAs(playerId: string): Promise<boolean>;
  /** Leaves the open invite link without joining. */
  dismissInvite(): void;

  /** Stops saying that a change was refused. */
  dismissRefusedChange(): void;

  // These act on the open group. Teams, team brackets and starting totals are refused
  // outside a basic group, bowls outside a bowl group, and casual games in a bowl group.
  // All but deleting a player or the group, and what concerns invites and access, work
  // without signal: they finish once this phone shows the change, which is shared when
  // there is signal.
  renameGroup(name: string): Promise<void>;
  /** Refused unless the group's `canDelete` is true. */
  deleteGroup(): Promise<void>;
  /** Returns the new player's ID. */
  addPlayer(name: string): Promise<string>;
  renamePlayer(playerId: string, name: string): Promise<void>;
  /** Leaves the player out of the active list, keeping everything linked to them. */
  hidePlayer(playerId: string): Promise<void>;
  restorePlayer(playerId: string): Promise<void>;
  /** Replaces the player's starting totals. Refused unless all are whole numbers from 0. */
  setStartingTotals(playerId: string, totals: StartingTotals): Promise<void>;
  /** Refused unless the player's `canDelete` is true. */
  deletePlayer(playerId: string): Promise<void>;
  /**
   * Splits the players who showed up into random teams of even size, which
   * replace the group's current teams. Refused for hidden players, and unless
   * there are at least `MIN_TEAMS` teams and a player for each.
   */
  makeTeams(playerIds: string[], teamCount: number): Promise<void>;
  /**
   * Splits the players on the current teams again, into as many teams unless
   * given another number. Moves made by hand are lost. Refused unless there is a
   * player for each team, which `canReshuffle` says for the same number of teams.
   */
  reshuffleTeams(teamCount?: number): Promise<void>;
  /** Moves a player from one current team to another, however uneven that makes them. */
  movePlayer(playerId: string, teamNumber: number): Promise<void>;
  /** The calendar date where this phone is, such as "2026-12-25". */
  today(): string;
  /**
   * The leaderboard for all time, or from only the games played from a week, month or
   * year ago to today. It is worked out when called, so call it again when the state
   * changes.
   */
  leaderboardFor(period: Period): PeriodLeaderboard;
  /** For the same period as `leaderboardFor`, and worked out when called too. */
  bowlLeadersFor(period: Period): BowlLeaders;
  /** Worked out when called, so call it again when the state changes. */
  touchdownTotals(playerId: string): TouchdownTotals;
  /**
   * Saves a finished game. Hidden players can be in it, but not deleted ones.
   * Refused for a date or score that isn't one, and unless each side has a player
   * and nobody is on both. In a Mario Kart group, the winner is alone on side A, the
   * others are on side B, `MIN_RACERS` to `MAX_RACERS` in all, and there is no score.
   */
  recordGame(details: GameDetails): Promise<void>;
  /**
   * Changes only the given parts of a game, so that a change made to another part
   * on another phone is kept. Refused as in `recordGame`, except that anyone
   * already in the game can stay in it. For a bracket match only the date can be
   * given, since `recordMatch` corrects the rest.
   */
  editGame(gameId: string, changes: GameChanges): Promise<void>;
  /**
   * Moves a game to the deleted games, so that it stops counting. A bracket match is
   * then unplayed again, and the games of its `laterMatches` are deleted too. As in
   * `recordMatch`, refused unless all of those are in `matchesToClear`.
   */
  deleteGame(gameId: string, matchesToClear?: MatchPosition[]): Promise<void>;
  /**
   * Returns a deleted game to the games, with everything as it was. Refused while it
   * has a `restoreProblem`.
   */
  restoreGame(gameId: string): Promise<void>;
  /**
   * Makes a bracket between the teams in random order, and returns its ID. Refused
   * unless there are `MIN_BRACKET_TEAMS` to `MAX_BRACKET_TEAMS` teams, each has a
   * player, and nobody is on two. Hidden players can be on them, but not deleted ones.
   */
  createBracket(details: BracketDetails): Promise<string>;
  /**
   * Starts a Steve Young Bowl, a bracket where each player is a team, and returns its
   * ID. Refused unless there are `MIN_BOWL_PLAYERS` to `MAX_BOWL_PLAYERS`, and nobody
   * is listed twice. Hidden players can be in it, but not deleted ones.
   */
  createBowl(details: BowlDetails): Promise<string>;
  /** Puts a bracket's teams in a new random order. Refused unless `canReorder` is true. */
  redrawBracket(bracketId: string): Promise<void>;
  /** Swaps the positions of two teams in a bracket. Refused unless `canReorder` is true. */
  swapBracketTeams(bracketId: string, teamId: string, otherTeamId: string): Promise<void>;
  /**
   * Puts players on offense for a whole matchup in a bowl, and everyone else who is
   * `available` on defense. Replaces an earlier pick. Refused unless there are
   * `offenseSize` of them, all available, and unless `canPickSides` is true.
   */
  pickOffense(
    bracketId: string,
    position: MatchPosition,
    playerIds: string[],
  ): Promise<void>;
  /** Chooses who drives first in a matchup. Refused unless `canSwapFirst` is true. */
  setFirstDrive(bracketId: string, position: MatchPosition, side: SideKey): Promise<void>;
  /**
   * Saves the next drive of a matchup, given its `order` so that one that another phone
   * just recorded isn't taken for the one after it. A matchup level after its drives goes
   * on to overtime, whose tries are drives too. The drive that decides it also ends the
   * matchup, and the winner advances. Refused unless a touchdown was caught by someone on
   * offense, if any of them are left.
   */
  recordDrive(
    bracketId: string,
    position: MatchPosition,
    order: number,
    result: DriveResult,
  ): Promise<void>;
  /**
   * Corrects a drive that was recorded, given its `order`. The score, and who won, follow,
   * and a matchup left level goes on to overtime. Refused unless a touchdown was caught by
   * someone on offense, if any of them are left. It can be someone who has left since.
   *
   * Refused too if it removes more tries or clears other matches than in `agreed`, which
   * is what `checkDriveChange` returned and the person agreed to.
   */
  changeDrive(
    bracketId: string,
    position: MatchPosition,
    order: number,
    result: DriveResult,
    agreed?: DriveChange,
  ): Promise<void>;
  /** Says what `changeDrive` would do, without doing it. */
  checkDriveChange(
    bracketId: string,
    position: MatchPosition,
    order: number,
    result: DriveResult,
  ): DriveChange;
  /** Ends a matchup with a drive left. Refused unless it has a `winnerIfEnded`. */
  endMatchup(bracketId: string, position: MatchPosition): Promise<void>;
  /**
   * Takes a player out of a bowl for good. They can't be picked for offense or defense in
   * matchups without a drive yet, and any matchup they still have as a quarterback goes to
   * their opponent without a game. Of two who left, whoever left last goes on. Refused if
   * they already left, and once there is a champion.
   */
  leaveBowl(bracketId: string, playerId: string): Promise<void>;
  /** Moves a bracket to the deleted brackets. Its games go with it, and stop counting. */
  deleteBracket(bracketId: string): Promise<void>;
  /** Returns a deleted bracket and its games, except games deleted before it was. */
  restoreBracket(bracketId: string): Promise<void>;
  /**
   * Saves who won a bracket match as a game, and the winner advances. For a match
   * already played, corrects its game. Refused for a bye, until both teams are known, if
   * the score says otherwise, and in a bowl, where drives decide.
   *
   * Correcting who won also deletes the games of the game's `laterMatches`. Refused
   * unless all of those are in `matchesToClear`, the ones the person agreed to, since
   * another phone may just have recorded one more.
   */
  recordMatch(
    bracketId: string,
    position: MatchPosition,
    result: MatchResult,
    matchesToClear?: MatchPosition[],
  ): Promise<void>;
  /** Makes the group's invite link, unless it already has one. */
  createInvite(): Promise<void>;
  /** Replaces the invite link, so the old one stops working. Members stay in. */
  resetInvite(): Promise<void>;
  /**
   * Removes the access of the member who is this player, and resets the invite so
   * they can't rejoin with it. The player stays, and their name is free again.
   * Refused unless the player's `canRemoveAccess` is true.
   */
  removeAccess(playerId: string): Promise<void>;
};

/** Remembers, on this device only, which group was used last. */
export type LastGroup = {
  read(): string | undefined;
  save(groupId: string): void;
};

export type SessionDependencies = {
  storage: Storage;
  lastGroup: LastGroup;
  now: () => Date;
  createId: () => string;
  /** Returns a number from 0 up to but not including 1, like `Math.random`. */
  random: () => number;
  /** Where the app is published, such as `https://example.com`. */
  siteUrl: string;
};

type GameOrDriveUpdate = Extract<RecordUpdate, { record: GameRecord | DriveRecord }>;

/** An invite link that is open. */
type Invitation = {
  groupId: string;
  code: string;
  /** What the invite lets this person see, once loaded. */
  data?: InvitedGroupData;
  isRefused: boolean;
  /** Set once the invite's code has been sent to the database. */
  stop?: Unsubscribe;
};

/** The single entry point screens use to act on groups and to see them. */
export function createGroupSession({
  storage,
  lastGroup,
  now,
  createId,
  random,
  siteUrl,
}: SessionDependencies): GroupSession {
  const listeners = new Set<() => void>();
  let state: SessionState = {
    status: 'loading',
    isOpeningInvite: false,
    otherGroups: [],
  };
  /** The open group's records, once loaded. */
  let openGroupData: GroupData | undefined;
  /** This person's sign-in ID, while they are signed in with a confirmed email. */
  let signedInUserId: string | undefined;
  let invitation: Invitation | undefined;
  let isEmailUnsent = false;
  let hasUnsharedChanges = false;
  /** The group in which a change was last refused. */
  let refusedInGroupId: string | undefined;
  /** Works out the state again. Set while the session is running. */
  let refresh: (() => void) | undefined;

  function setState(next: SessionState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function requireUserId(): string {
    if (signedInUserId === undefined) throw new Error('Nobody is signed in');
    return signedInUserId;
  }

  /** Runs an action, and returns what went wrong if the person can do something about it. */
  async function runForProblem(
    action: () => Promise<AccountProblem | undefined | void>,
  ): Promise<AccountProblem | undefined> {
    try {
      return (await action()) ?? undefined;
    } catch (error) {
      const problem = accountProblemOf(error);
      if (!problem) throw error;
      return problem;
    }
  }

  /** Like `runForProblem`, for someone who is signed in, so they typed only a password. */
  async function runWithPassword(action: () => Promise<void>) {
    const problem = await runForProblem(action);
    return problem === 'wrong-email-or-password' ? 'wrong-password' : problem;
  }

  function requireLongEnough(password: string) {
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`A password needs ${MIN_PASSWORD_LENGTH} characters`);
    }
  }

  /** The person's groups. Nobody can change a deleted one, or open it again. */
  async function loadCurrentMemberships(userId: string): Promise<Membership[]> {
    const memberships = await storage.loadMemberships(userId);
    return memberships.filter(({ group }) => !group.deleted);
  }

  /** The players in a group who are members, other than this person. */
  async function loadOtherMembers(groupId: string, userId: string): Promise<PlayerRecord[]> {
    const players = await storage.loadPlayers(groupId);
    return players.filter(({ memberId }) => memberId !== null && memberId !== userId);
  }

  /** The changes that take someone out of a group, or nothing if it isn't settled. */
  async function changesToLeave(
    { member, group, player }: Membership,
    settled: SettledGroups,
  ): Promise<RecordUpdate[] | undefined> {
    const userId = member.id;
    const changed = changedBy(userId);
    const leaving: RecordUpdate[] = [
      { record: member, changes: { ...changed, deleted: true } },
      { record: player, changes: { ...changed, memberId: null, hidden: true } },
    ];
    if (group.creatorId !== userId) return leaving;
    const others = await loadOtherMembers(group.id, userId);
    if (others.length === 0) {
      if (settled[group.id] !== null) return undefined;
      return [{ record: group, changes: { ...changed, deleted: true } }];
    }
    const creatorId = others.find(({ id }) => id === settled[group.id])?.memberId;
    if (!creatorId) return undefined;
    return [{ record: group, changes: { ...changed, creatorId } }, ...leaving];
  }

  /**
   * Saves changes after which this person isn't in the group any more, or it is deleted.
   * When the answer to them is lost, they are sent again and then refused, because the
   * first time worked. So a refusal counts only while the person still has the group.
   */
  async function leaveNow(groupId: string, updates: RecordUpdate[]) {
    try {
      await storage.updateNow(updates);
    } catch (error) {
      if (!isRefusal(error)) throw error;
      const memberships = await loadCurrentMemberships(requireUserId());
      if (memberships.some(({ group }) => group.id === groupId)) throw error;
    }
  }

  async function sendConfirmation() {
    try {
      await storage.sendConfirmation();
      isEmailUnsent = false;
    } catch (error) {
      isEmailUnsent = true;
      throw error;
    } finally {
      if (state.status === 'unconfirmed') setState({ ...state, isEmailUnsent });
    }
  }

  function newRecord(id: string, userId: string): RecordFields {
    const time = now().getTime();
    return { id, createdAt: time, updatedAt: time, updatedBy: userId, deleted: false };
  }

  function newPlayer(
    id: string,
    userId: string,
    groupId: string,
    name: string,
    memberId: string | null,
  ): PlayerRecord {
    return {
      ...newRecord(id, userId),
      kind: 'player',
      groupId,
      name,
      memberId,
      hidden: false,
      startingTotals: NO_STARTING_TOTALS,
    };
  }

  function newMember(userId: string, groupId: string, playerId: string): MemberRecord {
    return { ...newRecord(userId, userId), kind: 'member', groupId, playerId };
  }

  /** Shows an invite's code to the database. Refused unless it is the current one. */
  function newGuest(userId: string, { groupId, code }: Invitation): GuestRecord {
    return { ...newRecord(userId, userId), kind: 'guest', groupId, code };
  }

  function requireInvitation() {
    if (!invitation?.data) throw new Error('No invite is open');
    return { invitation, data: invitation.data };
  }

  /** Saves records that are refused only if the invite's code isn't the current one. */
  async function writeAsGuest(records: StoredRecord[]) {
    const used = invitation;
    try {
      await storage.write(records);
    } catch (error) {
      // The code changed after the link was opened.
      if (used && isRefusal(error)) {
        used.isRefused = true;
        refresh?.();
      }
      throw error;
    }
  }

  function closeInvitation() {
    invitation?.stop?.();
    invitation = undefined;
  }

  function requireOpenGroup(): GroupData {
    if (!openGroupData) throw new Error('No group is open');
    return openGroupData;
  }

  /** The open group. Refuses what groups of any other type than the given ones don't have. */
  function requireGroupOf(...types: GroupType[]): GroupData {
    const data = requireOpenGroup();
    if (!types.includes(data.group.type)) {
      throw new Error(`That isn't possible in a ${data.group.type} group`);
    }
    return data;
  }

  function requirePlayer(playerId: string): PlayerRecord {
    const player = requireOpenGroup().players.find((p) => p.id === playerId && !p.deleted);
    if (!player) throw new Error(`There is no player ${playerId}`);
    return player;
  }

  /** Finds a game among those that count, or among those deleted by themselves. */
  function requireGame(gameId: string, { deleted } = { deleted: false }): GameRecord {
    const data = requireOpenGroup();
    const games = deleted ? listDeletedGames(data) : listCountedGames(data);
    const game = games.find((g) => g.id === gameId);
    if (!game) throw new Error(`There is no ${deleted ? 'deleted ' : ''}game ${gameId}`);
    return game;
  }

  /** Finds a bracket among those that aren't deleted, or among those that are. */
  function requireBracket(
    bracketId: string,
    { deleted } = { deleted: false },
  ): BracketRecord {
    const bracket = requireOpenGroup().brackets.find(
      (b) => b.id === bracketId && b.deleted === deleted,
    );
    if (!bracket) {
      throw new Error(`There is no ${deleted ? 'deleted ' : ''}bracket ${bracketId}`);
    }
    return bracket;
  }

  /** Finds a bracket whose order can still change. */
  function requireUnplayedBracket(bracketId: string): BracketRecord {
    const bracket = requireBracket(bracketId);
    if (!canReorder(bracket, requireOpenGroup())) {
      throw new Error('The order can’t change after the first result or drive');
    }
    return bracket;
  }

  /** Saves a new bracket with its teams in random order, and returns its ID. */
  async function saveBracket(
    name: string,
    teams: BracketDetails['teams'],
    ownFields: Pick<BracketRecord, 'bowl'> = {},
  ): Promise<string> {
    const data = requireOpenGroup();
    const cleaned = cleanName(name);
    checkBracketTeams(teams, listPlayerIds(data));
    const entered = teams.map(
      (team): BracketTeam => ({
        id: createId(),
        name: cleanName(team.name),
        playerIds: team.playerIds,
      }),
    );
    const userId = requireUserId();
    const bracketId = createId();
    await untilShown(
      storage.write([
        {
          ...newRecord(bracketId, userId),
          kind: 'bracket',
          groupId: data.group.id,
          name: cleaned,
          teams: shuffle(entered, random),
          ...ownFields,
        },
      ]),
    );
    return bracketId;
  }

  /** Finds a match in a bowl whose two quarterbacks are known. */
  function requireMatchup(bracketId: string, { round, slot }: MatchPosition) {
    const data = requireOpenGroup();
    const bracket = requireBracket(bracketId);
    const match = arrangeBracket(bracket, data.games)[round]?.[slot];
    const progress = match && readMatchup(bracket, match, data);
    if (!progress) throw new Error('There is no such matchup');
    return progress;
  }

  /** Works out everything that follows from correcting a drive. */
  function planDriveChange(
    bracketId: string,
    position: MatchPosition,
    order: number,
    result: DriveResult,
  ) {
    const data = requireOpenGroup();
    const bracket = requireBracket(bracketId);
    const matchup = requireMatchup(bracketId, position);
    const { quarterbacks, record, drives, game } = matchup;
    const drive = drives[order];
    if (!record || !drive) throw new Error(`There is no drive ${order} to correct`);
    const outcome = readDriveResult(result, record, matchup.needsCatcher);
    const corrected = drives.map((each) => (each === drive ? { ...each, ...outcome } : each));
    const kept = dropAfterDecided(corrected);
    // One that was ended early stays over while the other still can't draw level.
    const winner = game || isDecided(kept) ? winnerAfter(kept) : undefined;
    const forfeitWinner = findForfeitWinner(bracket, {
      a: [quarterbacks.a],
      b: [quarterbacks.b],
    });
    const advancing = winner ?? forfeitWinner;
    const rounds = arrangeBracket(bracket, data.games);
    return {
      drive,
      outcome,
      kept,
      winner,
      advancing,
      quarterbacks,
      game,
      removedTries: drives.length - kept.length,
      toClear:
        advancing === (game?.result ?? forfeitWinner)
          ? []
          : listPlayedFrom(position, rounds, bracket, data),
    };
  }

  /** A new game that says who won a match between the two sides. */
  function newMatchGame(
    userId: string,
    { bracketId, round, slot }: MatchPosition & { bracketId: string },
    fields: Pick<GameRecord, 'sides' | 'result' | 'score'> & { date?: string },
  ): GameRecord {
    return {
      ...newRecord(`${bracketId}-${round}-${slot}`, userId),
      kind: 'game',
      groupId: requireOpenGroup().group.id,
      date: toCalendarDate(now()),
      ...fields,
      bracketMatch: { bracketId, round, slot },
    };
  }

  function newDrive(
    userId: string,
    matchup: MatchupRecord,
    fields: Pick<DriveRecord, 'order' | 'quarterbackId' | 'isTouchdown' | 'caughtBy'>,
  ): DriveRecord {
    return {
      ...newRecord(`${matchup.id}-${fields.order}`, userId),
      kind: 'drive',
      groupId: matchup.groupId,
      matchupId: matchup.id,
      ...fields,
    };
  }

  /** The game that ends a matchup after the drives. Refused if nobody has won. */
  function newMatchupGame(
    userId: string,
    match: MatchPosition & { bracketId: string },
    { a, b }: Sides<string>,
    drives: Drive[],
    /** Today, unless given. */
    date?: string,
  ): GameRecord {
    const winner = winnerAfter(drives);
    if (!winner) throw new Error('Nobody has won the matchup yet');
    return newMatchGame(userId, match, {
      sides: { a: [a], b: [b] },
      result: winner,
      score: countTouchdowns(drives),
      ...(date !== undefined && { date }),
    });
  }

  /** The dates a period covers. Missing for all time. */
  function rangeOf(period: Period): DateRange | undefined {
    if (period === 'all') return undefined;
    const today = toCalendarDate(now());
    return { from: startOfPeriod(period, today), to: today };
  }

  function requireCurrentTeams(): CurrentTeamsRecord {
    const { currentTeams } = requireOpenGroup();
    if (!currentTeams) throw new Error('The group has no teams');
    return currentTeams;
  }

  async function makeTeams(playerIds: string[], teamCount: number) {
    const data = requireGroupOf('basic');
    const groupId = data.group.id;
    const activeIds = new Set(listActivePlayers(data).map(({ id }) => id));
    if (!playerIds.every((id) => activeIds.has(id))) {
      throw new Error('Only players on the active list can be put on teams');
    }
    if (new Set(playerIds).size !== playerIds.length) {
      throw new Error('A player can only be on one team');
    }
    if (!canSplit(playerIds.length, teamCount)) {
      throw new Error(`${playerIds.length} players can't make ${teamCount} teams`);
    }
    const teams = splitIntoTeams(playerIds, teamCount, random);
    const userId = requireUserId();
    // Replaces the whole record, so that it works whether or not another phone
    // has just made the group's first teams.
    await untilShown(
      storage.write([
        {
          ...newRecord(groupId, userId),
          kind: 'current-teams',
          groupId,
          teams: teams.map((ids) => ({ playerIds: ids })),
        },
      ]),
    );
  }

  function requireInvite(): InviteRecord {
    const { invite } = requireOpenGroup();
    if (!invite) throw new Error('The group has no invite');
    return invite;
  }

  /** Waits for the database, so without signal this doesn't finish. */
  async function changeOnceAccepted<T extends StoredRecord>(record: T, changes: RecordChanges<T>) {
    const userId = requireUserId();
    await storage.update(record, { ...changes, ...changedBy(userId) });
  }

  /**
   * Needs signal. A delete that arrived later could take away a player someone had
   * joined as meanwhile, leaving them no way to choose another.
   */
  async function deleteNow(record: PlayerRecord) {
    const changes = { deleted: true, ...changedBy(requireUserId()) };
    await storage.updateNow([{ record, changes }]);
  }

  /** Finishes once this phone shows the change, with or without signal. */
  async function change<T extends StoredRecord>(record: T, changes: RecordChanges<T>) {
    const userId = requireUserId();
    await untilShown(storage.update(record, { ...changes, ...changedBy(userId) }));
  }

  /** Like `change`, for several records: either all of them change or none do. */
  async function changeTogether(updates: GameOrDriveUpdate[], created: GameRecord[] = []) {
    const changed = changedBy(requireUserId());
    await untilShown(
      storage.updateTogether(
        updates.map(
          ({ record, changes }) =>
            ({ record, changes: { ...changes, ...changed } }) as RecordUpdate,
        ),
        created,
      ),
    );
  }

  /**
   * Waits only until a change shows on this phone, so that recording works
   * without signal.
   */
  async function untilShown(accepted: Promise<void>) {
    const groupId = openGroupData?.group.id;
    accepted.catch((error) => {
      console.error(error);
      refusedInGroupId = groupId;
      refresh?.();
    });
    await storage.changesShown();
  }

  function changedBy(userId: string) {
    return { updatedAt: now().getTime(), updatedBy: userId };
  }

  function openGroup(groupId: string) {
    lastGroup.save(groupId);
    refresh?.();
  }

  /** Follows the groups of the person who is signed in, until the returned function is called. */
  function followGroups({ id: userId, email }: Account): Unsubscribe {
    let stopped = false;
    let failed = false;
    /** The groups this person can use, once loaded. */
    let memberships: MemberRecord[] | undefined;
    /** Groups that refused this person, until their membership is reported as removed. */
    const refusedGroupIds = new Set<string>();
    /** The group record of each membership, once loaded. */
    const groupRecords = new Map<string, GroupRecord>();
    const groupRecordStops = new Map<string, Unsubscribe>();
    let openGroupId: string | undefined;
    let stopMemberships: Unsubscribe = () => {};
    let stopUnshared: Unsubscribe = () => {};
    let stopOpenGroup: Unsubscribe = () => {};

    const fail = (error: unknown) => {
      if (stopped) return;
      console.error(error);
      failed = true;
      setState({ status: 'failed' });
    };

    function setMemberships(records: MemberRecord[]) {
      const current = records.filter((record) => !record.deleted);
      for (const groupId of refusedGroupIds) {
        if (!current.some((member) => member.groupId === groupId)) {
          refusedGroupIds.delete(groupId);
        }
      }
      applyMemberships(current);
    }

    function applyMemberships(records: MemberRecord[] | undefined) {
      memberships = records?.filter(({ groupId }) => !refusedGroupIds.has(groupId));
      watchGroupRecords();
      refresh?.();
    }

    /**
     * Someone whose access was removed may be refused the group before hearing
     * that they are no longer a member. Their other groups must stay open.
     */
    const onGroupError = (groupId: string) => (error: unknown) => {
      if (stopped) return;
      if (!isRefusal(error)) return fail(error);
      refusedGroupIds.add(groupId);
      applyMemberships(memberships);
    };

    function watchGroupRecords() {
      const groupIds = new Set(memberships?.map(({ groupId }) => groupId));
      for (const [groupId, stop] of groupRecordStops) {
        if (groupIds.has(groupId)) continue;
        stop();
        groupRecordStops.delete(groupId);
        groupRecords.delete(groupId);
        if (groupId === openGroupId) watchOpenGroup(undefined);
      }
      for (const groupId of groupIds) {
        if (groupRecordStops.has(groupId)) continue;
        groupRecordStops.set(
          groupId,
          storage.watchGroupRecord(
            groupId,
            (record) => {
              groupRecords.set(groupId, record);
              refresh?.();
            },
            onGroupError(groupId),
          ),
        );
      }
    }

    /** The last group used, or else the one joined most recently. */
    function pickGroup(): GroupRecord | 'loading' | undefined {
      if (!memberships) return 'loading';
      const last = groupRecords.get(lastGroup.read() ?? '');
      if (last && !last.deleted) return last;
      if (memberships.some(({ groupId }) => !groupRecords.has(groupId))) return 'loading';
      return [...memberships]
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(({ groupId }) => groupRecords.get(groupId))
        .find((record) => record && !record.deleted);
    }

    /**
     * The group that `pickGroup` most likely gives once all the records are loaded. It is
     * loaded meanwhile, since each wait for the database is long on a phone.
     */
    function guessGroupId(): string | undefined {
      const groupIds = [...(memberships ?? [])]
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(({ groupId }) => groupId);
      return groupIds.find((groupId) => groupId === lastGroup.read()) ?? groupIds[0];
    }

    function listGroups(): GroupSummary[] {
      return [...groupRecords.values()]
        .filter((record) => !record.deleted)
        .map(({ id, name, type }) => ({ id, name, type }))
        .sort(byName);
    }

    function watchOpenGroup(groupId: string | undefined) {
      if (groupId === openGroupId) return;
      stopOpenGroup();
      openGroupId = groupId;
      openGroupData = undefined;
      if (groupId === undefined) return;
      stopOpenGroup = storage.watchGroup(
        groupId,
        (data) => {
          openGroupData = settleMatchups(data);
          groupRecords.set(groupId, data.group);
          refresh?.();
        },
        onGroupError(groupId),
      );
    }

    /** Shows the invite's code to the database, then watches what it lets this person see. */
    async function enter(entered: Invitation) {
      const { groupId } = entered;
      const onError = (error: unknown) => {
        if (invitation !== entered) return;
        if (!isRefusal(error)) return fail(error);
        entered.isRefused = true;
        refresh?.();
      };
      entered.stop = () => {};
      try {
        await storage.write([newGuest(userId, entered)]);
        if (stopped || invitation !== entered) return;
        entered.stop = storage.watchInvitedGroup(
          groupId,
          (data) => {
            entered.data = data;
            refresh?.();
          },
          onError,
        );
      } catch (error) {
        onError(error);
      }
    }

    /**
     * Moves the open invite link along, and returns what to show for it.
     * Returns nothing once there is no link or its group can simply open.
     */
    function followInvitation(): SessionState | undefined {
      if (!invitation) return undefined;
      const { groupId, data, isRefused, stop } = invitation;
      if (isRefused || data?.group.deleted) return { status: 'invite-refused' };
      if (!memberships) return { status: 'loading', isOpeningInvite: true, otherGroups: [] };
      if (memberships.some((member) => member.groupId === groupId)) {
        closeInvitation();
        lastGroup.save(groupId);
        return undefined;
      }
      if (!stop) enter(invitation);
      if (!data) return { status: 'loading', isOpeningInvite: true, otherGroups: [] };
      return {
        status: 'invited',
        groupName: data.group.name,
        groupType: data.group.type,
        players: listFreePlayers(data, userId),
      };
    }

    setState({ status: 'loading', isOpeningInvite: !!invitation, otherGroups: [] });
    signedInUserId = userId;
    refresh = () => {
      if (failed) return;
      const invited = followInvitation();
      if (invited) {
        setState(invited);
        return;
      }
      const picked = pickGroup();
      watchOpenGroup(picked === 'loading' ? guessGroupId() : picked?.id);
      if (picked === undefined) {
        setState({ status: 'no-group', email, hasUnsharedChanges });
      } else if (picked === 'loading' || !openGroupData) {
        const loadingId = picked === 'loading' ? lastGroup.read() : picked.id;
        setState({
          status: 'loading',
          isOpeningInvite: false,
          otherGroups: listGroups().filter(({ id }) => id !== loadingId),
        });
      } else {
        setState({
          status: 'group',
          group: viewGroup(openGroupData, userId, siteUrl),
          groups: listGroups(),
          email,
          hasUnsharedChanges,
          wasChangeRefused: refusedInGroupId === openGroupData.group.id,
        });
      }
    };
    stopUnshared = storage.watchUnshared((hasUnshared) => {
      hasUnsharedChanges = hasUnshared;
      refresh?.();
    });
    stopMemberships = storage.watchMemberships(userId, setMemberships, fail);

    return () => {
      stopped = true;
      refresh = undefined;
      signedInUserId = undefined;
      openGroupData = undefined;
      stopMemberships();
      stopUnshared();
      stopOpenGroup();
      if (invitation) {
        invitation.stop?.();
        // So that starting again shows the code again.
        invitation.stop = undefined;
      }
      groupRecordStops.forEach((stop) => stop());
    };
  }

  return {
    start() {
      let stopFollowing: Unsubscribe = () => {};
      setState({ status: 'loading', isOpeningInvite: !!invitation, otherGroups: [] });
      const stopAccount = storage.watchAccount((account) => {
        stopFollowing();
        stopFollowing = () => {};
        if (!account) {
          isEmailUnsent = false;
          hasUnsharedChanges = false;
          refusedInGroupId = undefined;
          refresh = () => setState({ status: 'signed-out', isOpeningInvite: !!invitation });
          refresh();
          stopFollowing = () => {
            refresh = undefined;
          };
        } else if (!account.isConfirmed) {
          setState({ status: 'unconfirmed', email: account.email, isEmailUnsent });
        } else {
          stopFollowing = followGroups(account);
        }
      });
      return () => {
        stopAccount();
        stopFollowing();
      };
    },

    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async createAccount(email, password) {
      requireLongEnough(password);
      const problem = await runForProblem(() => storage.createAccount(email.trim(), password));
      // The account is there even if this fails, so the state says so instead.
      if (!problem) await sendConfirmation().catch(console.error);
      return problem;
    },

    signIn: (email, password) => runForProblem(() => storage.signIn(email.trim(), password)),

    sendPasswordReset: (email) =>
      runForProblem(() => storage.sendPasswordReset(email.trim())),

    sendConfirmation: () => runForProblem(sendConfirmation),

    discardAccount: () => runForProblem(() => storage.discardAccount()),

    async changePassword(current, next) {
      requireLongEnough(next);
      return runWithPassword(() => storage.changePassword(current, next));
    },

    async loadCreatedGroups() {
      const userId = requireUserId();
      const memberships = await loadCurrentMemberships(userId);
      const created = memberships.filter(({ group }) => group.creatorId === userId);
      const groups = await Promise.all(
        created.map(async ({ group }) => ({
          id: group.id,
          name: group.name,
          others: listPlayers({ players: await loadOtherMembers(group.id, userId) }),
        })),
      );
      return groups.sort(byName);
    },

    async deleteAccount(password, settled = {}) {
      if (hasUnsharedChanges) return 'unshared-changes';
      const userId = requireUserId();
      const checked = await runWithPassword(() => storage.checkPassword(password));
      if (checked) return checked;
      return runForProblem(async () => {
        const memberships = await loadCurrentMemberships(userId);
        const leaving = await Promise.all(
          memberships.map((membership) => changesToLeave(membership, settled)),
        );
        // Before any of them is left, since that can't be undone.
        if (!leaving.every((updates) => updates !== undefined)) return 'unsettled-groups';
        for (const [index, updates] of leaving.entries()) {
          await leaveNow(memberships[index].group.id, updates);
        }
        // Last, since only its owner can do the rest.
        await storage.deleteAccount();
        return undefined;
      });
    },

    signOut: () => storage.signOut(),

    async createGroup({ type, groupName, playerName }) {
      const name = cleanName(groupName);
      const creatorName = cleanName(playerName);
      const userId = requireUserId();
      const groupId = createId();
      const playerId = createId();
      await storage.writeNow([
        { ...newRecord(groupId, userId), kind: 'group', name, type, creatorId: userId },
        newPlayer(playerId, userId, groupId, creatorName, userId),
        newMember(userId, groupId, playerId),
      ]);
      openGroup(groupId);
    },

    openGroup,

    openInviteLink(link) {
      const invite = readInviteLink(link);
      if (!invite) return false;
      closeInvitation();
      invitation = invite;
      refresh?.();
      return true;
    },

    dismissInvite() {
      closeInvitation();
      refresh?.();
    },

    dismissRefusedChange() {
      refusedInGroupId = undefined;
      refresh?.();
    },

    async join(name) {
      const { data } = requireInvitation();
      const groupId = data.group.id;
      const cleaned = cleanName(name);
      const userId = requireUserId();
      const hasName = (player: ListedPlayer) => isSameName(player.name, cleaned);
      const free = listFreePlayers(data, userId).find(hasName);
      if (free) return { ...free, isTaken: false };
      const taken = listPlayers(data).find(hasName);
      if (taken) return { ...taken, isTaken: true };
      const playerId = createId();
      await writeAsGuest([
        newPlayer(playerId, userId, groupId, cleaned, userId),
        newMember(userId, groupId, playerId),
      ]);
      return undefined;
    },

    async joinAs(playerId) {
      const { invitation, data } = requireInvitation();
      const userId = requireUserId();
      const isFree = listFreePlayers(data, userId).some(({ id }) => id === playerId);
      const player = data.players.find(({ id }) => id === playerId);
      if (!isFree || !player) return false;
      try {
        await storage.updateTogether(
          [{ record: player, changes: { ...changedBy(userId), memberId: userId } }],
          [newMember(userId, data.group.id, playerId)],
        );
        return true;
      } catch (error) {
        if (!isRefusal(error)) throw error;
        // Unless the code changed, which showing it again tells, the name was just taken.
        await writeAsGuest([newGuest(userId, invitation)]);
        return false;
      }
    },

    async renameGroup(name) {
      await change(requireOpenGroup().group, { name: cleanName(name) });
    },

    async deleteGroup() {
      const { group } = requireOpenGroup();
      if (!canDeleteGroup(group, requireUserId())) {
        throw new Error('Only the creator can delete a group');
      }
      await leaveNow(group.id, [
        { record: group, changes: { deleted: true, ...changedBy(requireUserId()) } },
      ]);
    },

    async addPlayer(name) {
      const groupId = requireOpenGroup().group.id;
      const cleaned = cleanName(name);
      const userId = requireUserId();
      const playerId = createId();
      await untilShown(storage.write([newPlayer(playerId, userId, groupId, cleaned, null)]));
      return playerId;
    },

    async renamePlayer(playerId, name) {
      await change(requirePlayer(playerId), { name: cleanName(name) });
    },

    async hidePlayer(playerId) {
      await change(requirePlayer(playerId), { hidden: true });
    },

    async restorePlayer(playerId) {
      await change(requirePlayer(playerId), { hidden: false });
    },

    async setStartingTotals(playerId, { wins, losses, ties }) {
      requireGroupOf('basic');
      const startingTotals = { wins, losses, ties };
      if (!areValidStartingTotals(startingTotals)) {
        throw new Error('Starting totals must be whole numbers from 0 up');
      }
      await change(requirePlayer(playerId), { startingTotals });
    },

    async deletePlayer(playerId) {
      const player = requirePlayer(playerId);
      if (!canDeletePlayer(player, requireOpenGroup())) {
        throw new Error('A player with a record or an account can only be hidden');
      }
      await deleteNow(player);
    },

    makeTeams,

    async reshuffleTeams(teamCount) {
      const teams = listTeams(requireCurrentTeams(), requireOpenGroup());
      await makeTeams(
        teams.flat().map(({ id }) => id),
        teamCount ?? teams.length,
      );
    },

    async movePlayer(playerId, teamNumber) {
      const record = requireCurrentTeams();
      const teams = listTeams(record, requireOpenGroup());
      if (!teams.flat().some(({ id }) => id === playerId)) {
        throw new Error(`Player ${playerId} is not on a team`);
      }
      if (!teams[teamNumber - 1]) throw new Error(`There is no team ${teamNumber}`);
      await change(record, {
        teams: record.teams.map(({ playerIds }, index) => {
          const others = playerIds.filter((id) => id !== playerId);
          return { playerIds: index === teamNumber - 1 ? [...others, playerId] : others };
        }),
      });
    },

    today: () => toCalendarDate(now()),

    leaderboardFor(period) {
      const range = rangeOf(period);
      return {
        rows: viewLeaderboard(requireOpenGroup(), requireUserId(), range),
        from: range?.from,
      };
    },

    bowlLeadersFor(period) {
      const data = requireOpenGroup();
      const everyone = viewEveryone(data, requireUserId());
      const range = rangeOf(period);
      const touchdowns = listTouchdowns(data);
      const dateOf = ({ createdAt }: DriveRecord) => toCalendarDate(new Date(createdAt));
      const thrown = touchdowns.map((touchdown) => ({
        playerId: touchdown.quarterbackId,
        date: dateOf(touchdown),
      }));
      const caught = touchdowns.flatMap((touchdown) =>
        touchdown.caughtBy === null
          ? []
          : [{ playerId: touchdown.caughtBy, date: dateOf(touchdown) }],
      );
      return {
        bowlsWon: rankByCount(everyone, listBowlWins(data), range),
        thrown: rankByCount(everyone, thrown, range),
        caught: rankByCount(everyone, caught, range),
      };
    },

    touchdownTotals(playerId) {
      const touchdowns = listTouchdowns(requireOpenGroup());
      return {
        asQuarterback: touchdowns.filter((d) => d.quarterbackId === playerId).length,
        caught: touchdowns.filter(({ caughtBy }) => caughtBy === playerId).length,
      };
    },

    async recordGame({ date, sides, outcome }) {
      const data = requireGroupOf('basic', 'kart');
      const groupId = data.group.id;
      const fields = {
        date: checkDate(date),
        ...readPlayed({ sides, outcome }, listPlayerIds(data), data.group.type),
      };
      const userId = requireUserId();
      await untilShown(
        storage.write([
          { ...newRecord(createId(), userId), kind: 'game', groupId, ...fields },
        ]),
      );
    },

    async editGame(gameId, { date, sides, outcome }) {
      const game = requireGame(gameId);
      if (game.bracketMatch && sides) {
        throw new Error('A bracket match is corrected in its bracket');
      }
      const data = requireOpenGroup();
      const allowedIds = [...listPlayerIds(data), ...bothSides(game.sides)];
      await change(game, {
        ...(date !== undefined && { date: checkDate(date) }),
        ...(sides && readPlayed({ sides, outcome }, allowedIds, data.group.type)),
      });
    },

    async deleteGame(gameId, matchesToClear = []) {
      const game = requireGame(gameId);
      const data = requireOpenGroup();
      const bracket = bracketOf(game, data.brackets);
      if (!bracket) return change(game, { deleted: true });
      const rounds = arrangeBracket(bracket, data.games);
      const later = listPlayedAfter(game, rounds, bracket, data);
      checkClearing(later, matchesToClear);
      await changeTogether(clearingOf([{ game, drives: [] }, ...later], data));
    },

    async restoreGame(gameId) {
      const game = requireGame(gameId, { deleted: true });
      const data = requireOpenGroup();
      const problem = findRestoreProblem(game, data);
      if (problem) throw new Error(`The game can't be restored: ${problem}`);
      const drives = listDrivesDeletedWith(game, data);
      await changeTogether([
        { record: game, changes: { deleted: false } },
        ...drives.map((record) => ({ record, changes: { deleted: false } })),
      ]);
    },

    async createBracket({ name, teams }) {
      requireGroupOf('basic');
      return saveBracket(name, teams);
    },

    async createBowl({ name, playerIds }) {
      const { players } = requireGroupOf('bowl');
      if (!canStartBowl(playerIds.length)) {
        throw new Error(`A bowl needs ${MIN_BOWL_PLAYERS} to ${MAX_BOWL_PLAYERS} players`);
      }
      const teams = playerIds.map((id) => ({
        name: players.find((player) => player.id === id)?.name ?? id,
        playerIds: [id],
      }));
      return saveBracket(name, teams, {
        bowl: { captains: drawCaptains(playerIds, random) },
      });
    },

    async redrawBracket(bracketId) {
      const bracket = requireUnplayedBracket(bracketId);
      await change(bracket, { teams: shuffle(bracket.teams, random) });
    },

    async swapBracketTeams(bracketId, teamId, otherTeamId) {
      const bracket = requireUnplayedBracket(bracketId);
      const find = (id: string) => {
        const team = bracket.teams.find((t) => t.id === id);
        if (!team) throw new Error(`There is no team ${id} in the bracket`);
        return team;
      };
      const [team, other] = [find(teamId), find(otherTeamId)];
      await change(bracket, {
        teams: bracket.teams.map((t) => (t === team ? other : t === other ? team : t)),
      });
    },

    async pickOffense(bracketId, position, playerIds) {
      const { group } = requireOpenGroup();
      const matchup = requireMatchup(bracketId, position);
      const { quarterbacks, available, firstQuarterbackId } = matchup;
      if (!matchup.canPickSides) {
        throw new Error('The sides can’t change after the first drive or the result');
      }
      if (!isValidOffense(playerIds, available)) {
        throw new Error(
          `The offense needs ${countOffense(available.length)} players who aren’t quarterbacks`,
        );
      }
      const userId = requireUserId();
      // Replaces the whole record, so that it works whether or not another phone has
      // just picked too.
      await untilShown(
        storage.write([
          {
            ...newRecord(matchupId(bracketId, quarterbacks), userId),
            kind: 'matchup',
            groupId: group.id,
            bracketId,
            quarterbackIds: [quarterbacks.a, quarterbacks.b].sort(),
            sides: {
              offense: playerIds,
              defense: available.filter((id) => !playerIds.includes(id)),
            },
            ...(firstQuarterbackId !== undefined && { firstQuarterbackId }),
          },
        ]),
      );
    },

    async setFirstDrive(bracketId, position, side) {
      const { quarterbacks, record, canSwapFirst } = requireMatchup(bracketId, position);
      if (!record) throw new Error('A matchup needs its sides before its drives');
      if (!canSwapFirst) throw new Error('Who goes first can’t change after the first drive');
      await change(record, { firstQuarterbackId: quarterbacks[side] });
    },

    async recordDrive(bracketId, position, order, result) {
      const { drives: allDrives } = requireOpenGroup();
      const matchup = requireMatchup(bracketId, position);
      const { quarterbacks, record, drives, next } = matchup;
      if (!record) throw new Error('A matchup needs its sides before its drives');
      if (!next) throw new Error('The matchup is over');
      if (order !== next.order) throw new Error(`Drive ${order} isn’t the next one`);
      const outcome = readDriveResult(result, record, matchup.needsCatcher);
      const userId = requireUserId();
      const drive = newDrive(userId, record, {
        order,
        quarterbackId: quarterbacks[next.side],
        ...outcome,
      });
      // Left by a phone that didn't know the matchup was deleted, to be played again.
      const leftovers = allDrives
        .filter((d) => d.matchupId === record.id && !d.deleted && d.order > order)
        .map((d) => ({ ...d, deleted: true, ...changedBy(userId) }));
      const all = [...drives, { side: next.side, isTouchdown: outcome.isTouchdown }];
      const match = { bracketId, ...position };
      await untilShown(
        storage.write([
          drive,
          ...leftovers,
          ...(isDecided(all) ? [newMatchupGame(userId, match, quarterbacks, all)] : []),
        ]),
      );
    },

    async changeDrive(bracketId, position, order, result, agreed) {
      const data = requireOpenGroup();
      const plan = planDriveChange(bracketId, position, order, result);
      const { drive, outcome, kept, winner, quarterbacks, game, toClear } = plan;
      if (outcome.isTouchdown === drive.isTouchdown) return change(drive, outcome);
      if (plan.removedTries > (agreed?.removedTries ?? 0)) {
        throw new Error('Overtime tries would be removed');
      }
      checkClearing(toClear, agreed?.matchesToClear ?? []);
      // With any that didn't count, left by a phone without signal.
      const removed = data.drives.filter(
        (d) => d.matchupId === drive.matchupId && !d.deleted && d.order >= kept.length,
      );
      const updates: GameOrDriveUpdate[] = [
        { record: drive, changes: outcome },
        ...removed.map((record) => ({ record, changes: { deleted: true } })),
        ...clearingOf(toClear, data),
      ];
      if (game && winner) {
        const { sides } = game;
        const changes = { sides, result: winner, score: countTouchdowns(kept) };
        return changeTogether([...updates, { record: game, changes }]);
      }
      if (game) return changeTogether([...updates, deletionOf(game)]);
      const userId = requireUserId();
      const match = { bracketId, ...position };
      // The correction may be made on a later day than the matchup was played.
      const playedAt = Math.max(...kept.map(({ createdAt }) => createdAt));
      const date = toCalendarDate(new Date(playedAt));
      await changeTogether(
        updates,
        winner ? [newMatchupGame(userId, match, quarterbacks, kept, date)] : [],
      );
    },

    checkDriveChange(bracketId, position, order, result) {
      const { advancing, removedTries, toClear } = planDriveChange(
        bracketId,
        position,
        order,
        result,
      );
      return { advancing, removedTries, matchesToClear: toClear.map((later) => later.position) };
    },

    async endMatchup(bracketId, position) {
      const { quarterbacks, record, drives, winnerIfEnded } = requireMatchup(
        bracketId,
        position,
      );
      if (!record || !winnerIfEnded) throw new Error('The matchup can’t end yet, or is over');
      const userId = requireUserId();
      const result = newMatchupGame(userId, { bracketId, ...position }, quarterbacks, drives);
      // With a drive, so that the database refuses this if the drives were deleted meanwhile.
      // Writing it again changes its date, which matters only for touchdowns. A matchup can
      // only end early at two touchdowns to none, so the other quarterback has missed.
      const { order, quarterbackId } = drives.find(({ isTouchdown }) => !isTouchdown)!;
      const missed = newDrive(userId, record, {
        order,
        quarterbackId,
        isTouchdown: false,
        caughtBy: null,
      });
      await untilShown(storage.write([missed, result]));
    },

    async leaveBowl(bracketId, playerId) {
      const bracket = requireBracket(bracketId);
      const isPlaying = bracket.teams.some(({ playerIds }) => playerIds.includes(playerId));
      if (!bracket.bowl || !isPlaying) throw new Error('Only a player in a bowl can leave it');
      if (listLeftIds(bracket).includes(playerId)) throw new Error('The player already left');
      const [final] = arrangeBracket(bracket, requireOpenGroup().games).at(-1)!;
      if (advancingFrom(final)) throw new Error('The bowl is over');
      await change(bracket, {
        departures: [
          ...(bracket.departures ?? []),
          { playerId, date: toCalendarDate(now()) },
        ],
      });
    },

    async deleteBracket(bracketId) {
      // Its games are left as they are, since they count only while it isn't deleted.
      // So restoring it can't bring back a game that was deleted earlier.
      await change(requireBracket(bracketId), { deleted: true });
    },

    async restoreBracket(bracketId) {
      await change(requireBracket(bracketId, { deleted: true }), { deleted: false });
    },

    async recordMatch(bracketId, { round, slot }, { date, ...result }, matchesToClear = []) {
      const data = requireOpenGroup();
      const bracket = requireBracket(bracketId);
      if (bracket.bowl) throw new Error('A matchup is decided by its drives');
      const rounds = arrangeBracket(bracket, data.games);
      const match = rounds[round]?.[slot];
      if (!match) throw new Error('There is no such match in the bracket');
      const { a, b } = match.sides;
      if (!a || !b) throw new Error('A match needs two teams before it is played');
      const fields = {
        ...readMatchResult(result),
        ...(date !== undefined && { date: checkDate(date) }),
      };
      const sides = { a: a.playerIds, b: b.playerIds };
      const { game } = match;
      if (game) {
        const toClear =
          result.winner === game.result ? [] : listPlayedAfter(game, rounds, bracket, data);
        checkClearing(toClear, matchesToClear);
        // With its sides, so that this can't decide a match that is between other
        // teams by the time it arrives.
        return changeTogether([
          { record: game, changes: { ...fields, sides } },
          ...toClear.flatMap((later) => (later.game ? deletionOf(later.game) : [])),
        ]);
      }
      const userId = requireUserId();
      const played = newMatchGame(userId, { bracketId, round, slot }, { sides, ...fields });
      await untilShown(storage.write([played]));
    },

    async createInvite() {
      const { group, invite } = requireOpenGroup();
      if (invite) return;
      const userId = requireUserId();
      await storage.write([
        {
          ...newRecord(group.id, userId),
          kind: 'invite',
          groupId: group.id,
          code: createId(),
        },
      ]);
    },

    async resetInvite() {
      await changeOnceAccepted(requireInvite(), { code: createId() });
    },

    async removeAccess(playerId) {
      const userId = requireUserId();
      const player = requirePlayer(playerId);
      const member = findRemovableMember(player, requireOpenGroup(), userId);
      if (!member) {
        throw new Error('Only the creator can remove access, and only someone else’s');
      }
      const changed = changedBy(userId);
      await storage.updateTogether([
        { record: member, changes: { ...changed, deleted: true } },
        { record: player, changes: { ...changed, memberId: null } },
        { record: requireInvite(), changes: { ...changed, code: createId() } },
      ]);
    },
  };
}

function cleanName(name: string): string {
  const cleaned = name.trim();
  if (cleaned === '' || cleaned.length > MAX_NAME_LENGTH) {
    throw new Error(`A name must have 1 to ${MAX_NAME_LENGTH} characters`);
  }
  return cleaned;
}

function writeInviteLink(siteUrl: string, groupId: string, code: string): string {
  return `${siteUrl}/join/${groupId}/${code}`;
}

/** Returns nothing for a link that isn't an invite. An incomplete one is refused. */
function readInviteLink(link: string): Invitation | undefined {
  let path: string;
  try {
    path = new URL(link).pathname;
  } catch {
    // Not a link at all, such as other text that was pasted.
    return undefined;
  }
  const [, page, groupId = '', code = ''] = path.split('/');
  if (page !== 'join') return undefined;
  const isWhole = [groupId, code].every((part) => /^[a-z0-9-]+$/i.test(part));
  return { groupId, code, isRefused: !isWhole };
}

/** Ignores capital letters. Saved names have no surrounding spaces. */
function isSameName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/**
 * The players that this person can join as. One they already have is among them, since
 * this phone shows it as theirs before the database accepts that they joined.
 */
function listFreePlayers({ players }: InvitedGroupData, userId: string) {
  return listPlayers({
    players: players.filter(({ memberId }) => memberId === null || memberId === userId),
  });
}

function listPlayers({ players }: Pick<GroupData, 'players'>): ListedPlayer[] {
  return players
    .filter((player) => !player.deleted)
    .map(({ id, name }) => ({ id, name }))
    .sort(byName);
}

/** Everyone who isn't deleted, hidden players included. */
function listPlayerIds({ players }: Pick<GroupData, 'players'>): string[] {
  return players.filter((player) => !player.deleted).map(({ id }) => id);
}

function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name);
}

/** The latest date first, and within a date the last one recorded. */
function byNewest(a: GameRecord, b: GameRecord): number {
  return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
}

/** For deleted records. Deleting was their last change, since they can't be edited. */
function byLastDeleted(a: RecordFields, b: RecordFields): number {
  return b.updatedAt - a.updatedAt;
}

/** The fields to store for an outcome. They must always be saved together. */
function readOutcome(outcome: GameResult | Score): Pick<GameRecord, 'result' | 'score'> {
  if (typeof outcome === 'string') return { result: outcome, score: null };
  if (!isValidScore(outcome)) throw new Error('A score must be whole numbers from 0 up');
  return { result: resultOfScore(outcome), score: { a: outcome.a, b: outcome.b } };
}

/**
 * Refuses a catch by anyone who isn't on offense in the matchup, and a touchdown without
 * a catch if it needs one.
 */
function readDriveResult(
  result: DriveResult,
  { sides }: MatchupRecord,
  needsCatcher: boolean,
): Pick<DriveRecord, 'isTouchdown' | 'caughtBy'> {
  const caughtBy = (result.isTouchdown && result.caughtBy) || null;
  if (caughtBy !== null && !sides.offense.includes(caughtBy)) {
    throw new Error('Only someone on offense can catch a touchdown');
  }
  if (result.isTouchdown && caughtBy === null && needsCatcher) {
    throw new Error('A touchdown needs whoever caught it');
  }
  return { isTouchdown: result.isTouchdown, caughtBy };
}

/** Like `readOutcome`, for a bracket match, which someone always wins. */
function readMatchResult({
  winner,
  score,
}: Omit<MatchResult, 'date'>): Pick<GameRecord, 'result' | 'score'> {
  if (!score) return { result: winner, score: null };
  const outcome = readOutcome(score);
  if (outcome.result !== 'tie' && outcome.result !== winner) {
    throw new Error('The side with more points must be the winner');
  }
  return { ...outcome, result: winner };
}

function checkDate(date: string): string {
  if (!isCalendarDate(date)) throw new Error(`"${date}" is not a date`);
  return date;
}

/** The fields to store for who played and won, if a group of this type can have such a game. */
function readPlayed(
  { sides, outcome }: Pick<GameDetails, 'sides' | 'outcome'>,
  allowedIds: string[],
  type: GroupType,
): Pick<GameRecord, 'sides' | 'result' | 'score'> {
  const played = { sides: checkSides(sides, allowedIds), ...readOutcome(outcome) };
  if (type === 'kart' && !isKartGame(played)) {
    throw new Error(`A Mario Kart game needs one winner and ${MIN_RACERS} to ${MAX_RACERS} racers`);
  }
  return played;
}

function checkSides(sides: Sides<string[]>, allowedIds: string[]): Sides<string[]> {
  if (!areValidSides(sides)) {
    throw new Error('Each side needs a player, and nobody can be listed twice');
  }
  if (!bothSides(sides).every((id) => allowedIds.includes(id))) {
    throw new Error('Only players in the group can be put in a game');
  }
  return sides;
}

function checkBracketTeams(teams: BracketDetails['teams'], allowedIds: string[]) {
  if (!canMakeBracket(teams.length)) {
    throw new Error(`A bracket needs ${MIN_BRACKET_TEAMS} to ${MAX_BRACKET_TEAMS} teams`);
  }
  if (teams.some(({ playerIds }) => playerIds.length === 0)) {
    throw new Error('Each team needs a player');
  }
  const all = teams.flatMap(({ playerIds }) => playerIds);
  if (new Set(all).size !== all.length) {
    throw new Error('A player can only be on one team in a bracket');
  }
  if (!all.every((id) => allowedIds.includes(id))) {
    throw new Error('Only players in the group can be put in a bracket');
  }
}

/** Everyone who isn't hidden or deleted, by name. */
function listActivePlayers({ players }: Pick<GroupData, 'players'>): PlayerRecord[] {
  return players.filter((player) => !player.deleted && !player.hidden).sort(byName);
}

/** The active players on each of the teams, by name. */
function listTeams({ teams }: CurrentTeamsRecord, data: GroupData): PlayerRecord[][] {
  const active = listActivePlayers(data);
  return teams.map(({ playerIds }) => active.filter(({ id }) => playerIds.includes(id)));
}

function canDeleteGroup(group: GroupRecord, userId: string): boolean {
  return group.creatorId === userId;
}

/** Deleted games and brackets count too, because they can be restored. */
function canDeletePlayer(
  { id, memberId, startingTotals }: PlayerRecord,
  { games, brackets }: GroupData,
): boolean {
  const hasGames = games.some((g) => bothSides(g.sides).includes(id));
  const isInBracket = brackets.some(({ teams }) =>
    teams.some(({ playerIds }) => playerIds.includes(id)),
  );
  return memberId === null && !hasGames && !isInBracket && !hasStartingTotals(startingTotals);
}

/** The member who is this player, if this person may remove their access. */
function findRemovableMember(
  { memberId }: PlayerRecord,
  { group, members }: GroupData,
  userId: string,
): MemberRecord | undefined {
  if (group.creatorId !== userId || memberId === userId) return undefined;
  return members.find(({ id }) => id === memberId);
}

function playerIdOf(memberId: string, { members }: GroupData): string | undefined {
  return members.find((member) => member.id === memberId)?.playerId;
}

function viewPlayer(player: PlayerRecord, data: GroupData, userId: string): PlayerView {
  const { id, name, startingTotals } = player;
  return {
    id,
    name,
    isYou: id === playerIdOf(userId, data),
    isCreator: id === playerIdOf(data.group.creatorId, data),
    startingTotals,
    canDelete: canDeletePlayer(player, data),
    canRemoveAccess: findRemovableMember(player, data, userId) !== undefined,
  };
}

/**
 * Every player by name, hidden ones included. Deleted players are kept, in case one
 * was put in a game as they were deleted.
 */
function viewEveryone(data: GroupData, userId: string): PlayerView[] {
  return [...data.players].sort(byName).map((player) => viewPlayer(player, data, userId));
}

/** All but those that were deleted, by themselves or with their bracket. */
function listCountedGames({ games, brackets }: GroupData): GameRecord[] {
  const deletedIds = new Set(brackets.filter((b) => b.deleted).map(({ id }) => id));
  return games.filter(
    ({ deleted, bracketMatch }) =>
      !deleted && !(bracketMatch && deletedIds.has(bracketMatch.bracketId)),
  );
}

/** Those deleted by themselves, rather than with their bracket. */
function listDeletedGames({ games }: GroupData): GameRecord[] {
  return games.filter((game) => game.deleted);
}

/** The games that come and go with a bracket. */
function listBracketGames({ id }: BracketRecord, games: GameRecord[]): GameRecord[] {
  return games.filter((g) => !g.deleted && g.bracketMatch?.bracketId === id);
}

/** For all time, unless given a range. */
function viewLeaderboard(
  data: GroupData,
  userId: string,
  range?: DateRange,
): LeaderboardRow[] {
  return rankPlayers(viewEveryone(data, userId), listCountedGames(data), range);
}

/**
 * A bracket's matches with the games played so far. A game counts only between the
 * teams that earlier results put in its match, since those may have changed later.
 */
function arrangeBracket(
  bracket: BracketRecord,
  games: GameRecord[],
): BracketMatch<BracketTeam, GameRecord>[][] {
  const played = listBracketGames(bracket, games);
  return arrangeRounds(
    bracket.teams,
    ({ round, slot }, { a, b }) =>
      played.find(
        ({ bracketMatch, sides }) =>
          bracketMatch !== undefined &&
          isSamePosition(bracketMatch, { round, slot }) &&
          areSameSides(sides, { a: a.playerIds, b: b.playerIds }),
      ),
    ({ a, b }) =>
      findForfeitWinner(bracket, { a: a.playerIds, b: b.playerIds }),
  );
}

/**
 * The later matches in its bracket that were played because of who won the given game,
 * the next one first. In a bowl, one can have only drives: it is underway, or was when
 * a quarterback left.
 */
function listPlayedAfter(
  game: GameRecord,
  rounds: BracketMatch<BracketTeam, GameRecord>[][],
  bracket: BracketRecord,
  data: GroupData,
): { position: MatchPosition; game?: GameRecord; drives: DriveRecord[] }[] {
  if (!game.bracketMatch) return [];
  const { round, slot } = game.bracketMatch;
  // It decides nothing if an earlier result changed who plays in its match, or if the
  // winner would go on anyway because the other quarterback left.
  if (rounds[round]?.[slot]?.game !== game) return [];
  if (findForfeitWinner(bracket, game.sides) === game.result) return [];
  return listPlayedFrom({ round, slot }, rounds, bracket, data);
}

/** The matches after the one at `position` that have a game or drives, the next one first. */
function listPlayedFrom(
  position: MatchPosition,
  rounds: BracketMatch<BracketTeam, GameRecord>[][],
  bracket: BracketRecord,
  data: GroupData,
) {
  return listLaterMatches(rounds, position)
    .map(({ position: later, match }) => ({
      position: later,
      game: match.game,
      drives: readMatchup(bracket, match, data)?.drives ?? [],
    }))
    .filter((later) => later.game || later.drives.length > 0);
}

/** Refuses to clear any match that the person hasn't agreed to. */
function checkClearing(toClear: { position: MatchPosition }[], agreed: MatchPosition[]) {
  const isAgreed = toClear.every(({ position }) =>
    agreed.some((other) => isSamePosition(other, position)),
  );
  if (!isAgreed) throw new Error('Later matches would be cleared');
}

/**
 * The change that deletes a bracket match's game. It has the sides too, so that the
 * database refuses it if the match was played again by other teams meanwhile.
 */
function deletionOf(record: GameRecord) {
  return { record, changes: { deleted: true, sides: record.sides } };
}

/** The changes that delete matches' games and drives. Without a game, only `drives`. */
function clearingOf(
  matches: { game?: GameRecord; drives: DriveRecord[] }[],
  data: Pick<GroupData, 'drives'>,
): GameOrDriveUpdate[] {
  const drives = matches.flatMap((match) =>
    match.game ? listDrivesOf(match.game, data).filter((d) => !d.deleted) : match.drives,
  );
  return [
    ...matches.flatMap(({ game }) => (game ? deletionOf(game) : [])),
    ...drives.map((record) => ({ record, changes: { deleted: true } })),
  ];
}

/** Every drive between a game's two quarterbacks, deleted ones included. */
function listDrivesOf(
  { bracketMatch, sides }: GameRecord,
  { drives }: Pick<GroupData, 'drives'>,
): DriveRecord[] {
  if (!bracketMatch) return [];
  const id = matchupId(bracketMatch.bracketId, { a: sides.a[0], b: sides.b[0] });
  return drives.filter((drive) => drive.matchupId === id);
}

/**
 * The drives that were deleted along with a game. Changed together, they have the same
 * time. Others are left from when the matchup was played before that.
 */
function listDrivesDeletedWith(
  game: GameRecord,
  data: Pick<GroupData, 'drives'>,
): DriveRecord[] {
  return listDrivesOf(game, data).filter(
    ({ deleted, updatedAt }) => deleted && updatedAt === game.updatedAt,
  );
}

/**
 * A match has only one game, so if it was played again there is no deleted game left
 * to restore.
 */
function findRestoreProblem(
  game: GameRecord,
  data: GroupData,
): RestoreProblem | undefined {
  const { brackets, games, matchups, drives } = data;
  const { bracketMatch, sides } = game;
  const bracket = bracketOf(game, brackets);
  if (!bracketMatch || !bracket) return undefined;
  if (bracket.deleted) return 'bracket-deleted';
  const rounds = arrangeBracket(bracket, games);
  const match = rounds[bracketMatch.round][bracketMatch.slot];
  const { a, b } = match.sides;
  const isSame = a && b && areSameSides(sides, { a: a.playerIds, b: b.playerIds });
  if (!isSame) return 'sides-changed';
  if (!bracket.bowl) return undefined;
  const quarterbacks = { a: sides.a[0], b: sides.b[0] };
  const id = matchupId(bracket.id, quarterbacks);
  const offense = matchups.find((matchup) => matchup.id === id)?.sides.offense ?? [];
  const ownDrives = listDrivesDeletedWith(game, data);
  // A correction deleted only the game, and its drives were changed or cleared since.
  const lostDrives = ownDrives.length === 0 && listDrivesOf(game, data).length > 0;
  const fitsOffense = ownDrives.every(
    ({ caughtBy }) => caughtBy === null || offense.includes(caughtBy),
  );
  const hasNewDrives = listDrives(bracket.id, quarterbacks, drives).length > 0;
  if (hasNewDrives || lostDrives || !fitsOffense) return 'matchup-changed';
  const changesWinner = match.forfeitWinner !== game.result;
  const isLaterPlayed = listPlayedFrom(bracketMatch, rounds, bracket, data).length > 0;
  return changesWinner && isLaterPlayed ? 'later-match-played' : undefined;
}

function bracketOf(
  { bracketMatch }: GameRecord,
  brackets: BracketRecord[],
): BracketRecord | undefined {
  return brackets.find(({ id }) => id === bracketMatch?.bracketId);
}

/** Who advances without a game between the two sides, because the other one left. */
function findForfeitWinner(
  bracket: BracketRecord,
  { a, b }: Sides<string[]>,
): SideKey | undefined {
  return forfeitWinnerOf({ a: a[0], b: b[0] }, listLeftIds(bracket));
}

/**
 * Who won a bracket and the date of its final. If that was forfeited, it is the last date
 * that someone played or left. Missing until there is a champion.
 */
function findFinish(
  bracket: BracketRecord,
  rounds: BracketMatch<BracketTeam, GameRecord>[][],
  games: GameRecord[],
): { champion: BracketTeam; date: string } | undefined {
  const [final] = rounds[rounds.length - 1];
  const champion = advancingFrom(final);
  const date = final.game?.date ?? findLastDate(bracket, games);
  return champion && date !== undefined ? { champion, date } : undefined;
}

/** Whoever won each bowl that isn't deleted, and when. */
function listBowlWins({ brackets, games }: GroupData): Counted[] {
  return brackets
    .filter(({ bowl, deleted }) => bowl && !deleted)
    .flatMap((bracket) => {
      const finish = findFinish(bracket, arrangeBracket(bracket, games), games);
      return finish ? [{ playerId: finish.champion.playerIds[0], date: finish.date }] : [];
    });
}

/** The latest calendar date on which someone played in a bowl or left it. */
function findLastDate(bracket: BracketRecord, games: GameRecord[]): string | undefined {
  return [...listBracketGames(bracket, games), ...(bracket.departures ?? [])]
    .map(({ date }) => date)
    .sort()
    .at(-1);
}

/** The IDs of those who left a bowl, in that order. */
function listLeftIds({ departures = [] }: BracketRecord): string[] {
  return departures.map(({ playerId }) => playerId);
}

/** The IDs of the two who meet in a match of a bowl, once both are known. */
function quarterbacksOf(
  { bowl }: BracketRecord,
  { a, b }: Partial<Sides<BracketTeam>>,
): Sides<string> | undefined {
  return bowl && a && b ? { a: a.playerIds[0], b: b.playerIds[0] } : undefined;
}

/** The IDs of everyone still in a bowl who isn't a quarterback in the matchup. */
function listAvailable(bracket: BracketRecord, { a, b }: Sides<string>): string[] {
  const goneIds = [a, b, ...listLeftIds(bracket)];
  return bracket.teams
    .flatMap(({ playerIds }) => playerIds)
    .filter((id) => !goneIds.includes(id));
}

function matchupId(bracketId: string, { a, b }: Sides<string>): string {
  return `${bracketId}-${pairKey(a, b)}`;
}

/**
 * The drives of a matchup so far, in order. Without signal, two phones can leave a gap,
 * and then the ones after it don't count until it is filled. They can also leave overtime
 * tries after drives that decide the matchup, and those don't count either.
 */
function listDrives(
  bracketId: string,
  quarterbacks: Sides<string>,
  drives: DriveRecord[],
): (DriveRecord & Drive)[] {
  const id = matchupId(bracketId, quarterbacks);
  const recorded = drives
    .filter((drive) => drive.matchupId === id && !drive.deleted)
    .sort((one, other) => one.order - other.order)
    .filter(({ order }, index) => order === index)
    .map((drive): DriveRecord & Drive => ({
      ...drive,
      side: drive.quarterbackId === quarterbacks.a ? 'a' : 'b',
    }));
  return dropAfterDecided(recorded);
}

/**
 * The touchdowns of every bowl that isn't deleted, even in matchups underway or forfeited.
 * Leaves out matchups that aren't in the bowl since an earlier result changed.
 */
function listTouchdowns(data: GroupData): DriveRecord[] {
  return data.brackets
    .filter((bracket) => !bracket.deleted)
    .flatMap((bracket) =>
      arrangeBracket(bracket, data.games)
        .flat()
        .flatMap((match) => readMatchup(bracket, match, data)?.drives ?? []),
    )
    .filter(({ isTouchdown }) => isTouchdown);
}

function findNext(
  rounds: BracketMatchView[][],
): Pick<BracketView, 'playing' | 'nextToPlay'> {
  const left = rounds
    .flatMap((matches, round) => matches.map((_, slot) => ({ round, slot })))
    .filter(({ round, slot }) => {
      const { isBye, game, forfeitWinner } = rounds[round][slot];
      return !isBye && !game && !forfeitWinner;
    });
  const playing = left.find(({ round, slot }) => rounds[round][slot].matchup?.drives.length);
  return { playing, nextToPlay: playing ?? left[0] };
}

/**
 * What has happened in a match of a bowl, once both quarterbacks are known. Nothing has
 * if it was forfeited before its first drive.
 */
function readMatchup(
  bracket: BracketRecord,
  { sides, game, forfeitWinner }: BracketMatch<BracketTeam, GameRecord>,
  data: Pick<GroupData, 'matchups' | 'drives'>,
) {
  const quarterbacks = quarterbacksOf(bracket, sides);
  if (!bracket.bowl || !quarterbacks) return undefined;
  const { a, b } = quarterbacks;
  const id = matchupId(bracket.id, quarterbacks);
  const saved = data.matchups.find((matchup) => matchup.id === id);
  const drives = listDrives(bracket.id, quarterbacks, data.drives);
  if (forfeitWinner && drives.length === 0) return undefined;
  const isOver = game !== undefined || forfeitWinner !== undefined;
  const isUnderway = game !== undefined || drives.length > 0;
  const savedIds = saved && [...saved.sides.offense, ...saved.sides.defense];
  const stillAvailable = listAvailable(bracket, quarterbacks);
  // Until the first drive, sides with someone who left have to be picked again.
  const record =
    isUnderway || savedIds?.every((playerId) => stillAvailable.includes(playerId))
      ? saved
      : undefined;
  const captainId = bracket.bowl.captains[pairKey(a, b)];
  // Who did go first says more than who was meant to.
  const firstId = drives[0]?.quarterbackId ?? saved?.firstQuarterbackId ?? captainId;
  const nextSide =
    record && !isOver ? nextDriver(firstId === a ? 'a' : 'b', drives) : undefined;
  const captain: SideKey = captainId === a ? 'a' : 'b';
  return {
    quarterbacks,
    captain,
    available: (isUnderway && savedIds) || stillAvailable,
    /** Missing until sides are picked. */
    record,
    /** Missing unless it was swapped. Kept when the sides have to be picked again. */
    firstQuarterbackId: saved?.firstQuarterbackId,
    drives,
    game,
    next: nextSide && {
      side: nextSide,
      order: drives.length,
      overtimeRound: overtimeRoundOf(drives.length),
    },
    needsCatcher:
      record?.sides.offense.some((id) => !listLeftIds(bracket).includes(id)) ?? false,
    canPickSides: !isUnderway,
    canSwapFirst: record !== undefined && !isUnderway,
    winnerIfEnded: isOver ? undefined : winnerAfter(drives),
  };
}

/**
 * Makes each game of a bowl say what the matchup's drives say. The two can differ once
 * two phones without signal recorded the same drive. If the drives leave the matchup
 * open, its game is left out, so that it can go on.
 */
function settleMatchups(data: GroupData): GroupData {
  const games = data.games.flatMap((game) => {
    const bracket = bracketOf(game, data.brackets);
    if (!bracket?.bowl || game.deleted) return [game];
    const quarterbacks = { a: game.sides.a[0], b: game.sides.b[0] };
    const drives = listDrives(bracket.id, quarterbacks, data.drives);
    // It was won before the app had drives.
    if (drives.length === 0) return [game];
    const winner = winnerAfter(drives);
    return winner ? [{ ...game, result: winner, score: countTouchdowns(drives) }] : [];
  });
  return { ...data, games };
}

function canReorder(bracket: BracketRecord, data: GroupData): boolean {
  const hasDrives = arrangeBracket(bracket, data.games)
    .flat()
    .some((match) => (readMatchup(bracket, match, data)?.drives.length ?? 0) > 0);
  return listBracketGames(bracket, data.games).length === 0 && !hasDrives;
}

function viewGroup(data: GroupData, userId: string, siteUrl: string): GroupView {
  const { group, players, games, brackets, currentTeams, invite } = data;
  const view = (player: PlayerRecord) => viewPlayer(player, data, userId);
  const teams = currentTeams && listTeams(currentTeams, data);
  const teamViews = teams?.map(
    (team, index): TeamView => ({ number: index + 1, players: team.map(view) }),
  );
  const everyone = viewEveryone(data, userId);
  const viewPlayers = (playerIds: string[]) =>
    everyone.filter(({ id }) => playerIds.includes(id));
  // With the deleted ones, to say which bracket a deleted game was in.
  const arranged = [...brackets]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((bracket) => ({ bracket, rounds: arrangeBracket(bracket, games) }));
  const viewChanger = ({ updatedBy }: RecordFields) =>
    everyone.find((player) => player.id === playerIdOf(updatedBy, data));
  const viewGame = (game: GameRecord): GameView => {
    const { id, date, sides, result, score, bracketMatch } = game;
    const inBracket = arranged.find(({ bracket }) => bracket.id === bracketMatch?.bracketId);
    return {
      id,
      date,
      sides: { a: viewPlayers(sides.a), b: viewPlayers(sides.b) },
      result,
      score: score ?? undefined,
      lastChangedBy: viewChanger(game),
      bracketMatch: bracketMatch &&
        inBracket && {
          ...bracketMatch,
          bracketName: inBracket.bracket.name,
          isBowl: inBracket.bracket.bowl !== undefined,
          roundCount: inBracket.rounds.length,
        },
      laterMatches: inBracket
        ? listPlayedAfter(game, inBracket.rounds, inBracket.bracket, data).map(
            ({ position }) => position,
          )
        : [],
    };
  };
  const viewTeam = (team: BracketTeam, bracket: BracketRecord): BracketTeamView => {
    const { id, name, playerIds } = team;
    const players = viewPlayers(playerIds);
    return {
      id,
      name: bracket.bowl ? (players[0]?.name ?? name) : name,
      players,
      hasLeft: listLeftIds(bracket).includes(playerIds[0]),
    };
  };
  const viewMatchup = (
    bracket: BracketRecord,
    match: BracketMatch<BracketTeam, GameRecord>,
  ): MatchupView | undefined => {
    const matchup = readMatchup(bracket, match, data);
    if (!matchup) return undefined;
    const { captain, available, record, drives, next, winnerIfEnded } = matchup;
    return {
      captain,
      available: viewPlayers(available),
      offenseSize: countOffense(available.length),
      hasExtraReceiver: hasExtraReceiver(available.length),
      sides: record && {
        offense: viewPlayers(record.sides.offense),
        defense: viewPlayers(record.sides.defense),
      },
      needsCatcher: matchup.needsCatcher,
      canPickSides: matchup.canPickSides,
      canSwapFirst: matchup.canSwapFirst,
      drives: drives.map(({ side, isTouchdown, caughtBy, order }) => ({
        side,
        isTouchdown,
        overtimeRound: overtimeRoundOf(order),
        caughtBy: everyone.find(({ id }) => id === caughtBy),
      })),
      touchdowns: countTouchdowns(drives),
      next,
      winnerIfEnded,
    };
  };
  const current = arranged.filter(({ bracket }) => !bracket.deleted);
  const bracketViews = current.map(({ bracket, rounds: matchesByRound }): BracketView => {
    const isBowl = bracket.bowl !== undefined;
    const rounds = matchesByRound.map((matches) =>
      matches.map((match): BracketMatchView => {
        const { a, b } = match.sides;
        return {
          sides: { a: a && viewTeam(a, bracket), b: b && viewTeam(b, bracket) },
          isBye: match.isBye,
          game: match.game && viewGame(match.game),
          forfeitWinner: match.forfeitWinner,
          matchup: viewMatchup(bracket, match),
        };
      }),
    );
    const finish = findFinish(bracket, matchesByRound, games);
    return {
      id: bracket.id,
      name: bracket.name,
      isBowl,
      teams: bracket.teams.map((team) => viewTeam(team, bracket)),
      rounds,
      ...findNext(rounds),
      champion: finish && viewTeam(finish.champion, bracket),
      finishedOn: finish?.date,
      canReorder: canReorder(bracket, data),
      gameCount: listBracketGames(bracket, games).length,
    };
  });
  return {
    id: group.id,
    name: group.name,
    type: group.type,
    players: listActivePlayers(data).map(view),
    hiddenPlayers: players
      .filter((player) => !player.deleted && player.hidden)
      .sort(byName)
      .map(view),
    currentTeams: teamViews && {
      teams: teamViews,
      playable: teamViews.filter(({ players }) => players.length > 0),
      canReshuffle: canSplit(
        teamViews.flatMap(({ players }) => players).length,
        teamViews.length,
      ),
    },
    games: listCountedGames(data).sort(byNewest).map(viewGame),
    deletedGames: listDeletedGames(data).sort(byLastDeleted).map((game) => ({
      ...viewGame(game),
      restoreProblem: findRestoreProblem(game, data),
    })),
    brackets: bracketViews,
    finishedBrackets: bracketViews
      .filter(({ champion }) => champion)
      .sort((a, b) => b.finishedOn!.localeCompare(a.finishedOn!)),
    deletedBrackets: brackets
      .filter((bracket) => bracket.deleted)
      .sort(byLastDeleted)
      .map((bracket) => ({
        id: bracket.id,
        name: bracket.name,
        gameCount: listBracketGames(bracket, games).length,
        deletedBy: viewChanger(bracket),
      })),
    leaderboard: viewLeaderboard(data, userId),
    canDelete: canDeleteGroup(group, userId),
    inviteLink: invite && writeInviteLink(siteUrl, group.id, invite.code),
  };
}
