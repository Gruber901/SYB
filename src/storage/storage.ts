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

/** What a group plays: team games and brackets, Steve Young Bowls, or Mario Kart. */
export type GroupType = 'basic' | 'bowl' | 'kart';

export type GroupRecord = RecordFields & {
  kind: 'group';
  name: string;
  /** Never changes. */
  type: GroupType;
  /** Sign-in ID of the member who created the group, or whom its creator passed it on to. */
  creatorId: string;
};

export type PlayerRecord = RecordFields & {
  kind: 'player';
  groupId: string;
  name: string;
  /**
   * Sign-in ID of the member who is this player, or null while the name is free. Saved
   * together with their member record, which people who are joining can't read.
   */
  memberId: string | null;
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
  Omit<T, 'kind' | 'id' | 'groupId' | 'createdAt' | 'type'>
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

/** What there is of a person in a group they belong to. */
export type Membership = { member: MemberRecord; group: GroupRecord; player: PlayerRecord };

/** What a guest can see of a group. */
export type InvitedGroupData = Pick<GroupData, 'group' | 'players'>;

export type Unsubscribe = () => void;

/** The code that Firebase gives an error, if it has one. */
export function codeOf(error: unknown): unknown {
  return (error as { code?: unknown } | undefined)?.code;
}

/** Whether the database refused something, rather than being out of reach. */
export function isRefusal(error: unknown): boolean {
  return codeOf(error) === 'permission-denied';
}

/** The person's own account, which other members never see. */
export type Account = {
  /** Their sign-in ID. */
  id: string;
  email: string;
  /** Whether they confirmed their email. Until then the access rules refuse them. */
  isConfirmed: boolean;
};

/** Why something about an account didn't work, when the person can do something about it. */
export type AccountProblem =
  | 'wrong-email-or-password'
  /** What the session reports instead of the one before, to someone who is signed in. */
  | 'wrong-password'
  /** What the session reports if some changes made on this phone aren't shared yet. */
  | 'unshared-changes'
  /** What the session reports until each group the person created is passed on or deleted. */
  | 'unsettled-groups'
  | 'email-in-use'
  | 'invalid-email'
  | 'no-connection'
  | 'too-many-tries';

const ACCOUNT_PROBLEMS: Record<string, AccountProblem> = {
  'auth/invalid-credential': 'wrong-email-or-password',
  'auth/user-not-found': 'wrong-email-or-password',
  'auth/wrong-password': 'wrong-email-or-password',
  'auth/email-already-in-use': 'email-in-use',
  'auth/invalid-email': 'invalid-email',
  'auth/network-request-failed': 'no-connection',
  // The database says this one, rather than the sign-in service.
  unavailable: 'no-connection',
  'auth/too-many-requests': 'too-many-tries',
};

/** The problem behind an error from something about an account, unless it is another kind. */
export function accountProblemOf(error: unknown): AccountProblem | undefined {
  return ACCOUNT_PROBLEMS[String(codeOf(error))];
}

/**
 * Everything the group session needs from the shared database. Errors for what
 * the access rules don't allow satisfy `isRefusal`.
 */
export interface Storage {
  /**
   * Reports the account signed in on this browser, or nothing, now and after every
   * change. That includes its email being confirmed, even in another browser. Someone
   * who signed in before needs no signal.
   */
  watchAccount(onData: (account: Account | undefined) => void): Unsubscribe;

  // These need signal. `accountProblemOf` explains their errors.

  /** Creates an account and signs in to it. Its email isn't confirmed yet. */
  createAccount(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  /**
   * Emails a link that sets a new password. Succeeds without an account for the address
   * too, so as not to reveal who has one.
   */
  sendPasswordReset(email: string): Promise<void>;
  /** Emails the signed-in person a link that confirms their address. */
  sendConfirmation(): Promise<void>;
  /**
   * Signs out of an account whose email isn't confirmed, and deletes it if it can. Does
   * nothing if the email turns out to be confirmed, which `watchAccount` then reports.
   */
  discardAccount(): Promise<void>;
  /** Replaces the signed-in person's password. Fails if `current` isn't the one they have. */
  changePassword(current: string, next: string): Promise<void>;
  /** Fails if this isn't the signed-in person's password. */
  checkPassword(password: string): Promise<void>;
  /** Deletes the signed-in person's account for good, just after `checkPassword`. */
  deleteAccount(): Promise<void>;

  /**
   * Signs out, with or without signal. Changes still waiting to reach the database are
   * kept on this phone, and sent once the same person signs in here again.
   */
  signOut(): Promise<void>;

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
   * Like `updateTogether`, but only if the database can be reached: otherwise it fails
   * and the changes are not kept. This phone shows them only once they are accepted.
   */
  updateNow(updates: RecordUpdate[]): Promise<void>;

  /** Resolves once the watches have reported every change this phone made so far. */
  changesShown(): Promise<void>;

  /**
   * Reports now and after every change whether any change made on this phone, even
   * before the app was last closed, is still waiting to reach the database. Used
   * only while someone is signed in.
   */
  watchUnshared(onData: (hasUnshared: boolean) => void): Unsubscribe;

  /**
   * Finds every group the person belongs to, deleted ones included. Asks the database, so
   * this fails without signal.
   */
  loadMemberships(userId: string): Promise<Membership[]>;

  /** Finds a group's players. Asks the database, so this fails without signal. */
  loadPlayers(groupId: string): Promise<PlayerRecord[]>;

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
