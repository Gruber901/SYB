import type { OffenseAndDefense } from '../rules/bowl';
import type { MatchPosition } from '../rules/bracket';
import type { GameResult, Score, Sides } from '../rules/games';
import type { StartingTotals } from '../rules/leaderboard';

/** Fields every stored record has. Times are milliseconds since 1970. */
export type RecordFields = {
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Sign-in ID of whoever last changed the record. */
  updatedBy: string;
  deleted: boolean;
};

export type GroupRecord = RecordFields & {
  kind: 'group';
  name: string;
  /** Sign-in ID of the member who created the group. */
  creatorId: string;
};

export type PlayerRecord = RecordFields & {
  kind: 'player';
  groupId: string;
  name: string;
  /** Whether the player is left out of attendance and active lists. */
  hidden: boolean;
  /** Kept as one field, so that all three change together. */
  startingTotals: StartingTotals;
};

/** A member's `id` is their sign-in ID, so a person has one per group. */
export type MemberRecord = RecordFields & {
  kind: 'member';
  groupId: string;
  playerId: string;
};

export type GameRecord = RecordFields & {
  kind: 'game';
  groupId: string;
  /** The calendar date it was played, such as "2026-12-25", the same on every phone. */
  date: string;
  /** IDs of the players on each side. Kept as one field, so that both change together. */
  sides: Sides<string[]>;
  /**
   * Follows from the score, if there is one. But a bracket match is never a tie, so
   * with a level score it is the side that was said to win.
   */
  result: GameResult;
  /** Null without a score, since Firestore can't store a missing value. */
  score: Score | null;
  /**
   * Only for a game that decides a bracket match. The `id` follows from it, so that
   * a match has one game however many phones record it.
   */
  bracketMatch?: MatchPosition & { bracketId: string };
};

/**
 * The latest result of the team maker. A group has one, whose `id` is the
 * group's. Everyone who showed up is on exactly one team.
 */
export type CurrentTeamsRecord = RecordFields & {
  kind: 'current-teams';
  groupId: string;
  /** In order: the first is Team 1. Firestore can't store lists within lists. */
  teams: { playerIds: string[] }[];
};

/**
 * A single elimination bracket between teams of players, or a Steve Young Bowl, where
 * each team is one quarterback.
 */
export type BracketRecord = RecordFields & {
  kind: 'bracket';
  groupId: string;
  name: string;
  /** With the top position first. No player is on two of them. */
  teams: BracketTeam[];
  /**
   * Only for a bowl. The player ID of the captain for every two quarterbacks who could
   * meet, by their `pairKey`. Drawn with the bowl, so that all phones show the same one.
   */
  bowl?: { captains: Record<string, string> };
  /**
   * Only for a bowl. Who left it, in that order, which decides who goes on if two of them
   * meet. Missing until someone does.
   */
  departures?: Departure[];
};

/** The date is a calendar date, such as "2026-12-25". */
export type Departure = { playerId: string; date: string };

/** In a bowl, the name is the quarterback's when it was started. */
export type BracketTeam = { id: string; name: string; playerIds: string[] };

/**
 * Who plays on offense and defense while two quarterbacks meet in a bowl. The `id`
 * follows from the bowl and the two, so that they have one however many phones pick, and
 * keep it wherever they meet. What happened is in its drives, and who won is a game, as in
 * any bracket.
 */
export type MatchupRecord = RecordFields & {
  kind: 'matchup';
  groupId: string;
  bracketId: string;
  /** IDs of the two players, in the order that `pairKey` has them. */
  quarterbackIds: string[];
  /** IDs of the players. Kept as one field, so that both change together. */
  sides: OffenseAndDefense<string>;
  /** Who has the first drive. Missing if that was never swapped, so it is the captain. */
  firstQuarterbackId?: string;
};

/**
 * One quarterback's turn on offense in a matchup. The `id` follows from the matchup and
 * the order, so that a drive has one record however many phones record it.
 */
export type DriveRecord = RecordFields & {
  kind: 'drive';
  groupId: string;
  matchupId: string;
  /** Counts from 0. */
  order: number;
  quarterbackId: string;
  isTouchdown: boolean;
  /** ID of the player. Null without a touchdown or a catch. */
  caughtBy: string | null;
};

/** A group has one invite, whose `id` is the group's. Resetting it changes the code. */
export type InviteRecord = RecordFields & {
  kind: 'invite';
  groupId: string;
  /** The secret that lets someone in. */
  code: string;
};

/**
 * Someone who opened an invite link. While its code is the current one, they can
 * see the group's name and players, and join. The `id` is their sign-in ID.
 */
export type GuestRecord = RecordFields & {
  kind: 'guest';
  groupId: string;
  code: string;
};

export type StoredRecord =
  | GroupRecord
  | PlayerRecord
  | MemberRecord
  | GameRecord
  | CurrentTeamsRecord
  | BracketRecord
  | MatchupRecord
  | DriveRecord
  | InviteRecord
  | GuestRecord;

/** The fields of a record that can change after it is created. */
export type RecordChanges<T extends StoredRecord> = Partial<
  Omit<T, 'kind' | 'id' | 'groupId' | 'createdAt'>
>;

/** One record and the fields of it to change. */
export type RecordUpdate = {
  [K in StoredRecord['kind']]: {
    record: Extract<StoredRecord, { kind: K }>;
    changes: RecordChanges<Extract<StoredRecord, { kind: K }>>;
  };
}[StoredRecord['kind']];

export type GroupData = {
  group: GroupRecord;
  players: PlayerRecord[];
  members: MemberRecord[];
  games: GameRecord[];
  brackets: BracketRecord[];
  matchups: MatchupRecord[];
  drives: DriveRecord[];
  /** Missing until someone first makes teams. */
  currentTeams?: CurrentTeamsRecord;
  /** Missing until someone first invites a friend. */
  invite?: InviteRecord;
};

/** What a guest can see of a group. */
export type InvitedGroupData = Pick<GroupData, 'group' | 'players'>;

export type Unsubscribe = () => void;

function hasCode(error: unknown, code: string): boolean {
  return (error as { code?: unknown } | undefined)?.code === code;
}

/** Whether the database refused something, rather than being out of reach. */
export function isRefusal(error: unknown): boolean {
  return hasCode(error, 'permission-denied');
}

/** Whether too many new people have signed in from this network in the last hour. */
export function isSignInLimit(error: unknown): boolean {
  return hasCode(error, 'auth/too-many-requests');
}

/** Whether signing in failed because the network couldn't be reached. */
export function isOutOfReach(error: unknown): boolean {
  return hasCode(error, 'auth/network-request-failed');
}

/** Whether a key is incomplete, or was reset. */
export function isKeyRefusal(error: unknown): boolean {
  return ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].some(
    (code) => hasCode(error, code),
  );
}

/**
 * Everything the group session needs from the shared database. Errors for what
 * the access rules don't allow satisfy `isRefusal`.
 */
export interface Storage {
  /**
   * Signs in without asking the person anything, and returns their sign-in ID.
   * The error satisfies `isSignInLimit` when the network has reached its limit, and
   * `isOutOfReach` without signal. Someone who signed in before needs no signal.
   */
  signIn(): Promise<string>;

  /** Whether someone signed in on this device before. */
  isSignedIn(): Promise<boolean>;

  /**
   * Signs in as the person the key belongs to, in place of anyone signed in now, and
   * returns their sign-in ID. The error satisfies `isKeyRefusal` for a wrong key.
   */
  signInWithKey(key: string): Promise<string>;

  /**
   * Returns a key that signs in as this person elsewhere, and makes it the first time.
   * Used only after `signIn`, like `resetKey`.
   */
  createKey(): Promise<string>;

  /** Replaces the key, and signs out everywhere but here. Returns the new one. */
  resetKey(): Promise<string>;

  /**
   * Saves the records together: either all of them are saved or none are.
   *
   * This, `update` and `updateTogether` change what this phone shows at once, and
   * resolve when the database accepts the change. Without signal that waits, even
   * if the app is closed meanwhile, and the change is sent on reconnecting. The
   * last change to reach the database wins.
   */
  write(records: StoredRecord[]): Promise<void>;

  /**
   * Saves only the given fields of an existing record, so that it can't undo
   * someone else's change to another field.
   */
  update<T extends StoredRecord>(record: T, changes: RecordChanges<T>): Promise<void>;

  /**
   * Like `update`, for several records, and saves any `created` ones as `write` does:
   * either all of it happens or none does.
   */
  updateTogether(updates: RecordUpdate[], created?: StoredRecord[]): Promise<void>;

  /** Like `write`, but only if the database can be reached, as in `updateNow`. */
  writeNow(records: StoredRecord[]): Promise<void>;

  /**
   * Like `update`, but only if the database can be reached: otherwise it fails and
   * the change is not kept. This phone shows it only once it is accepted.
   */
  updateNow<T extends StoredRecord>(record: T, changes: RecordChanges<T>): Promise<void>;

  /** Resolves once the watches have reported every change this phone made so far. */
  changesShown(): Promise<void>;

  /**
   * Reports now and after every change whether any change made on this phone, even
   * before the app was last closed, is still waiting to reach the database. Used
   * only after `signIn`.
   */
  watchUnshared(onData: (hasUnshared: boolean) => void): Unsubscribe;

  /** Reports the person's member records now and after every change. */
  watchMemberships(
    userId: string,
    onData: (members: MemberRecord[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;

  /** Reports only the group's own record now and after every change. */
  watchGroupRecord(
    groupId: string,
    onData: (group: GroupRecord) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;

  /** Reports a group's records, once all are loaded and after every change. */
  watchGroup(
    groupId: string,
    onData: (data: GroupData) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;

  /** Like `watchGroup`, for a guest, once their guest record is saved. */
  watchInvitedGroup(
    groupId: string,
    onData: (data: InvitedGroupData) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;
}
