import {
  advancingFrom,
  arrangeRounds,
  type BracketMatch,
  canMakeBracket,
  type MatchPosition,
  MAX_BRACKET_TEAMS,
  MIN_BRACKET_TEAMS,
  isSamePosition,
  listLaterGames,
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
  resultOfScore,
  type Score,
  type SideKey,
  type Sides,
  toCalendarDate,
} from '../rules/games';
import {
  areValidStartingTotals,
  hasStartingTotals,
  NO_STARTING_TOTALS,
  rankPlayers,
  type Standing,
  type StartingTotals,
} from '../rules/leaderboard';
import { shuffle } from '../rules/shuffle';
import { canSplit, MIN_TEAMS, splitIntoTeams } from '../rules/splitIntoTeams';
import {
  type BracketRecord,
  type BracketTeam,
  type CurrentTeamsRecord,
  type GameRecord,
  type GroupData,
  type GroupRecord,
  type InvitedGroupData,
  type InviteRecord,
  isOutOfReach,
  isRefusal,
  isSignInLimit,
  type MemberRecord,
  type PlayerRecord,
  type RecordChanges,
  type RecordFields,
  type Storage,
  type StoredRecord,
  type Unsubscribe,
} from '../storage/storage';

export {
  canMakeBracket,
  type MatchPosition,
  MAX_BRACKET_TEAMS,
  MIN_BRACKET_TEAMS,
  MIN_TEAMS,
  previousPosition,
};
export {
  bothSides,
  type DateRange,
  type GameResult,
  hasStartingTotals,
  resultOfScore,
  type Score,
  type SideKey,
  type Sides,
  type StartingTotals,
};
export const MAX_NAME_LENGTH = 40;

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
  /** Whether this person may remove the access of phones linked to the player. */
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
    roundCount: number;
  };
  /**
   * The later matches in its bracket that were played because of who won it, the
   * next one first. They are cleared if another side turns out to have won. While
   * there are any, the game can't be deleted.
   */
  laterMatches: MatchPosition[];
};

export type BracketTeamView = {
  id: string;
  name: string;
  /** By name. Includes players who have since been hidden. */
  players: PlayerView[];
};

export type BracketMatchView = BracketMatch<BracketTeamView, GameView>;

export type BracketView = {
  id: string;
  name: string;
  /** With the top position first. */
  teams: BracketTeamView[];
  /**
   * The first round first, and the final last. The winners of each two
   * neighbouring matches meet in the next round.
   */
  rounds: BracketMatchView[][];
  /** Missing until the final is played. */
  champion?: BracketTeamView;
  /** The calendar date of the final, once there is a champion. */
  finishedOn?: string;
  /** Whether the order can change, which it can until the first result. */
  canReorder: boolean;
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

export type LeaderboardRow = Standing<PlayerView>;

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
  /** Everyone who isn't hidden, by name. */
  players: PlayerView[];
  hiddenPlayers: PlayerView[];
  /** Missing until teams are first made. */
  currentTeams?: CurrentTeamsView;
  /** Newest first. */
  games: GameView[];
  /** Games that can be restored, the last one deleted first. */
  deletedGames: GameView[];
  /** The latest one made first. */
  brackets: BracketView[];
  /** Those with a champion, the last one finished first. */
  finishedBrackets: BracketView[];
  /** For all time: everyone with a record, hidden players included, the best first. */
  leaderboard: LeaderboardRow[];
  /** Whether this person may delete the group. */
  canDelete: boolean;
  /** Missing until `createInvite` has been called once for the group. */
  inviteLink?: string;
};

export type ListedPlayer = { id: string; name: string };

export type GroupSummary = { id: string; name: string };

export type SessionState =
  | {
      status: 'loading';
      /** Whether this is for an invite link, which needs signal. */
      isOpeningInvite: boolean;
      /** Groups to open instead, in case this one can't be loaded without signal. */
      otherGroups: GroupSummary[];
    }
  | { status: 'failed' }
  /** This phone is new, and there was no signal to set it up. */
  | { status: 'needs-connection'; isOpeningInvite: boolean }
  /** This phone is new, and its network has had too many new phones for now. */
  | { status: 'sign-in-limited' }
  | { status: 'no-group' }
  /** An invite link is open, and this person can join its group. */
  | {
      status: 'invited';
      groupName: string;
      /** Everyone this person could already be, hidden players included, by name. */
      players: ListedPlayer[];
    }
  /** The open invite link is incomplete or no longer works. */
  | { status: 'invite-refused' }
  | {
      status: 'group';
      group: GroupView;
      /** Every group this person belongs to, by name. */
      groups: GroupSummary[];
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
  /** Signs in and keeps the state up to date until the returned function is called. */
  start(): Unsubscribe;
  getState(): SessionState;
  /** Calls `listener` whenever the state changes. */
  subscribe(listener: () => void): Unsubscribe;
  /** Creates a group and opens it. Fails without signal, and is not done later. */
  createGroup(names: { groupName: string; playerName: string }): Promise<void>;
  /** Switches to another group this person belongs to. */
  openGroup(groupId: string): void;

  /**
   * Follows a link that may be an invite, and returns whether it is one. Anything
   * else is ignored.
   */
  openInviteLink(link: string): boolean;
  /**
   * Joins the invited group as a new player, and opens it. If the name is
   * already listed, returns that player without joining, to ask "Is this you?".
   */
  join(name: string): Promise<ListedPlayer | undefined>;
  /** Joins the invited group as a player who is already listed, and opens it. */
  joinAs(playerId: string): Promise<void>;
  /** Leaves the open invite link without joining. */
  dismissInvite(): void;

  /** Stops saying that a change was refused. */
  dismissRefusedChange(): void;

  // These act on the open group. All but deleting a player or the group, and what
  // concerns invites and access, work without signal: they finish once this phone
  // shows the change, which is shared when there is signal.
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
   * The leaderboard from only the games played in the range, listing only players
   * with one. It is worked out when called, so call it again when the state changes.
   */
  leaderboardBetween(range: DateRange): LeaderboardRow[];
  /**
   * Saves a finished game. Hidden players can be in it, but not deleted ones.
   * Refused for a date or score that isn't one, and unless each side has a player
   * and nobody is on both.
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
   * then unplayed again. Refused while the game has `laterMatches`.
   */
  deleteGame(gameId: string): Promise<void>;
  /** Returns a deleted game to the games, with everything as it was. */
  restoreGame(gameId: string): Promise<void>;
  /**
   * Makes a bracket between the teams in random order, and returns its ID. Refused
   * unless there are `MIN_BRACKET_TEAMS` to `MAX_BRACKET_TEAMS` teams, each has a
   * player, and nobody is on two. Hidden players can be on them, but not deleted ones.
   */
  createBracket(details: BracketDetails): Promise<string>;
  /** Puts a bracket's teams in a new random order. Refused unless `canReorder` is true. */
  redrawBracket(bracketId: string): Promise<void>;
  /** Swaps the positions of two teams in a bracket. Refused unless `canReorder` is true. */
  swapBracketTeams(bracketId: string, teamId: string, otherTeamId: string): Promise<void>;
  /**
   * Saves who won a bracket match as a game, and the winner advances. For a match
   * already played, corrects its game. Refused for a bye, until both teams are known,
   * and if the score says otherwise.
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
   * Removes the access of every phone linked to the player, except the creator's
   * own, and resets the invite so they can't rejoin with it. The player stays.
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
  /** This person's sign-in ID, once they are signed in. */
  let signedInUserId: string | undefined;
  let invitation: Invitation | undefined;
  let hasUnsharedChanges = false;
  /** The group in which a change was last refused. */
  let refusedInGroupId: string | undefined;
  /** Works out the state again. Set while the session is running. */
  let refresh: (() => void) | undefined;

  function setState(next: SessionState) {
    state = next;
    listeners.forEach((listener) => listener());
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
  ): PlayerRecord {
    return {
      ...newRecord(id, userId),
      kind: 'player',
      groupId,
      name,
      hidden: false,
      startingTotals: NO_STARTING_TOTALS,
    };
  }

  function newMember(userId: string, groupId: string, playerId: string): MemberRecord {
    return { ...newRecord(userId, userId), kind: 'member', groupId, playerId };
  }

  function requireInvitedGroup(): InvitedGroupData {
    if (!invitation?.data) throw new Error('No invite is open');
    return invitation.data;
  }

  /** Saves the records that make someone a member. */
  async function writeJoin(records: StoredRecord[]) {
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

  function requirePlayer(playerId: string): PlayerRecord {
    const player = requireOpenGroup().players.find((p) => p.id === playerId && !p.deleted);
    if (!player) throw new Error(`There is no player ${playerId}`);
    return player;
  }

  /** Finds a game among those that aren't deleted, or among those that are. */
  function requireGame(gameId: string, { deleted } = { deleted: false }): GameRecord {
    const game = requireOpenGroup().games.find(
      (g) => g.id === gameId && g.deleted === deleted,
    );
    if (!game) throw new Error(`There is no ${deleted ? 'deleted ' : ''}game ${gameId}`);
    return game;
  }

  function requireBracket(bracketId: string): BracketRecord {
    const bracket = requireOpenGroup().brackets.find((b) => b.id === bracketId && !b.deleted);
    if (!bracket) throw new Error(`There is no bracket ${bracketId}`);
    return bracket;
  }

  /** Finds a bracket whose order can still change. */
  function requireUnplayedBracket(bracketId: string): BracketRecord {
    const bracket = requireBracket(bracketId);
    if (!canReorder(bracket, requireOpenGroup().games)) {
      throw new Error('The order can’t change after the first result');
    }
    return bracket;
  }

  function requireCurrentTeams(): CurrentTeamsRecord {
    const { currentTeams } = requireOpenGroup();
    if (!currentTeams) throw new Error('The group has no teams');
    return currentTeams;
  }

  async function makeTeams(playerIds: string[], teamCount: number) {
    const data = requireOpenGroup();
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
    const userId = await storage.signIn();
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
    const userId = await storage.signIn();
    await storage.update(record, { ...changes, ...changedBy(userId) });
  }

  /**
   * Needs signal. A delete that arrived later could take away a player someone had
   * joined as meanwhile, leaving them no way to choose another.
   */
  async function deleteNow(record: GroupRecord | PlayerRecord) {
    const userId = await storage.signIn();
    await storage.updateNow(record, { deleted: true, ...changedBy(userId) });
  }

  /** Finishes once this phone shows the change, with or without signal. */
  async function change<T extends StoredRecord>(record: T, changes: RecordChanges<T>) {
    const userId = await storage.signIn();
    await untilShown(storage.update(record, { ...changes, ...changedBy(userId) }));
  }

  /** Like `change`, for several games: either all of them change or none do. */
  async function changeGames(
    updates: { record: GameRecord; changes: RecordChanges<GameRecord> }[],
  ) {
    const changed = changedBy(await storage.signIn());
    await untilShown(
      storage.updateTogether(
        updates.map(({ record, changes }) => ({
          record,
          changes: { ...changes, ...changed },
        })),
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

  return {
    start() {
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
        if (isOutOfReach(error)) {
          setState({ status: 'needs-connection', isOpeningInvite: !!invitation });
        } else {
          setState({ status: isSignInLimit(error) ? 'sign-in-limited' : 'failed' });
        }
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

      function listGroups(): GroupSummary[] {
        return [...groupRecords.values()]
          .filter((record) => !record.deleted)
          .map(({ id, name }) => ({ id, name }))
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
            openGroupData = data;
            groupRecords.set(groupId, data.group);
            refresh?.();
          },
          onGroupError(groupId),
        );
      }

      /** Shows the invite's code to the database, then watches what it lets this person see. */
      async function enter(entered: Invitation, userId: string) {
        const { groupId, code } = entered;
        const onError = (error: unknown) => {
          if (invitation !== entered) return;
          if (!isRefusal(error)) return fail(error);
          entered.isRefused = true;
          refresh?.();
        };
        entered.stop = () => {};
        try {
          await storage.write([
            { ...newRecord(userId, userId), kind: 'guest', groupId, code },
          ]);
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
      function followInvitation(userId: string): SessionState | undefined {
        if (!invitation) return undefined;
        const { groupId, data, isRefused, stop } = invitation;
        if (isRefused || data?.group.deleted) return { status: 'invite-refused' };
        if (!memberships) return { status: 'loading', isOpeningInvite: true, otherGroups: [] };
        if (memberships.some((member) => member.groupId === groupId)) {
          closeInvitation();
          lastGroup.save(groupId);
          return undefined;
        }
        if (!stop) enter(invitation, userId);
        if (!data) return { status: 'loading', isOpeningInvite: true, otherGroups: [] };
        return {
          status: 'invited',
          groupName: data.group.name,
          players: listPlayers(data),
        };
      }

      async function run() {
        const userId = await storage.signIn();
        if (stopped) return;
        signedInUserId = userId;
        refresh = () => {
          if (failed) return;
          const invited = followInvitation(userId);
          if (invited) {
            setState(invited);
            return;
          }
          const picked = pickGroup();
          watchOpenGroup(picked === 'loading' ? undefined : picked?.id);
          if (picked === undefined) {
            setState({ status: 'no-group' });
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
      }
      setState({ status: 'loading', isOpeningInvite: !!invitation, otherGroups: [] });
      run().catch(fail);

      return () => {
        stopped = true;
        refresh = undefined;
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
    },

    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async createGroup({ groupName, playerName }) {
      const name = cleanName(groupName);
      const creatorName = cleanName(playerName);
      const userId = await storage.signIn();
      const groupId = createId();
      const playerId = createId();
      await storage.writeNow([
        { ...newRecord(groupId, userId), kind: 'group', name, creatorId: userId },
        newPlayer(playerId, userId, groupId, creatorName),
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
      const data = requireInvitedGroup();
      const groupId = data.group.id;
      const cleaned = cleanName(name);
      const listed = listPlayers(data).find((player) => isSameName(player.name, cleaned));
      if (listed) return listed;
      const userId = await storage.signIn();
      const playerId = createId();
      await writeJoin([
        newPlayer(playerId, userId, groupId, cleaned),
        newMember(userId, groupId, playerId),
      ]);
      return undefined;
    },

    async joinAs(playerId) {
      const data = requireInvitedGroup();
      if (!listPlayers(data).some(({ id }) => id === playerId)) {
        throw new Error(`There is no player ${playerId}`);
      }
      const userId = await storage.signIn();
      await writeJoin([newMember(userId, data.group.id, playerId)]);
    },

    async renameGroup(name) {
      await change(requireOpenGroup().group, { name: cleanName(name) });
    },

    async deleteGroup() {
      const { group } = requireOpenGroup();
      if (!canDeleteGroup(group, await storage.signIn())) {
        throw new Error('Only the creator can delete a group');
      }
      await deleteNow(group);
    },

    async addPlayer(name) {
      const groupId = requireOpenGroup().group.id;
      const cleaned = cleanName(name);
      const userId = await storage.signIn();
      const playerId = createId();
      await untilShown(storage.write([newPlayer(playerId, userId, groupId, cleaned)]));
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
      const startingTotals = { wins, losses, ties };
      if (!areValidStartingTotals(startingTotals)) {
        throw new Error('Starting totals must be whole numbers from 0 up');
      }
      await change(requirePlayer(playerId), { startingTotals });
    },

    async deletePlayer(playerId) {
      const player = requirePlayer(playerId);
      if (!canDeletePlayer(player, requireOpenGroup())) {
        throw new Error('A player with a record or a phone linked can only be hidden');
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

    leaderboardBetween(range) {
      const data = requireOpenGroup();
      if (signedInUserId === undefined) throw new Error('Nobody is signed in');
      return viewLeaderboard(data, signedInUserId, range);
    },

    async recordGame({ date, sides, outcome }) {
      const data = requireOpenGroup();
      const groupId = data.group.id;
      const fields = {
        date: checkDate(date),
        sides: checkSides(sides, listPlayerIds(data)),
        ...readOutcome(outcome),
      };
      const userId = await storage.signIn();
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
      const allowedIds = [...listPlayerIds(requireOpenGroup()), ...bothSides(game.sides)];
      await change(game, {
        ...(date !== undefined && { date: checkDate(date) }),
        ...(sides && { sides: checkSides(sides, allowedIds), ...readOutcome(outcome) }),
      });
    },

    async deleteGame(gameId) {
      const game = requireGame(gameId);
      const { brackets, games } = requireOpenGroup();
      const bracket = brackets.find(({ id }) => id === game.bracketMatch?.bracketId);
      if (bracket && listGamesAfter(game, arrangeBracket(bracket, games)).length > 0) {
        throw new Error('A later match in the bracket has been played');
      }
      await change(game, { deleted: true });
    },

    async restoreGame(gameId) {
      await change(requireGame(gameId, { deleted: true }), { deleted: false });
    },

    async createBracket({ name, teams }) {
      const data = requireOpenGroup();
      const groupId = data.group.id;
      const cleaned = cleanName(name);
      checkBracketTeams(teams, listPlayerIds(data));
      const entered = teams.map(
        (team): BracketTeam => ({
          id: createId(),
          name: cleanName(team.name),
          playerIds: team.playerIds,
        }),
      );
      const userId = await storage.signIn();
      const bracketId = createId();
      await untilShown(
        storage.write([
          {
            ...newRecord(bracketId, userId),
            kind: 'bracket',
            groupId,
            name: cleaned,
            teams: shuffle(entered, random),
          },
        ]),
      );
      return bracketId;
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

    async recordMatch(bracketId, { round, slot }, { date, ...result }, matchesToClear = []) {
      const { group, games } = requireOpenGroup();
      const rounds = arrangeBracket(requireBracket(bracketId), games);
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
        const toClear = result.winner === game.result ? [] : listGamesAfter(game, rounds);
        const isAgreed = toClear
          .map(positionOf)
          .every((later) =>
            matchesToClear.some((agreed) => isSamePosition(agreed, later)),
          );
        if (!isAgreed) throw new Error('Later matches would be cleared');
        // With its sides, so that this can't decide a match that is between other
        // teams by the time it arrives.
        return changeGames([
          { record: game, changes: { ...fields, sides } },
          // Also with their sides, so that the database refuses all of this if one was
          // played again by other teams meanwhile.
          ...toClear.map((record) => ({
            record,
            changes: { deleted: true, sides: record.sides },
          })),
        ]);
      }
      const userId = await storage.signIn();
      await untilShown(
        storage.write([
          {
            ...newRecord(`${bracketId}-${round}-${slot}`, userId),
            kind: 'game',
            groupId: group.id,
            date: toCalendarDate(now()),
            sides,
            ...fields,
            bracketMatch: { bracketId, round, slot },
          },
        ]),
      );
    },

    async createInvite() {
      const { group, invite } = requireOpenGroup();
      if (invite) return;
      const userId = await storage.signIn();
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
      const userId = await storage.signIn();
      const members = listRemovableMembers(playerId, requireOpenGroup(), userId);
      if (members.length === 0) {
        throw new Error('Only the creator can remove access, and only from another phone');
      }
      const changed = changedBy(userId);
      await storage.updateTogether([
        ...members.map((record) => ({ record, changes: { ...changed, deleted: true } })),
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

function listPlayers({ players }: InvitedGroupData): ListedPlayer[] {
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

/** The fields to store for an outcome. They must always be saved together. */
function readOutcome(outcome: GameResult | Score): Pick<GameRecord, 'result' | 'score'> {
  if (typeof outcome === 'string') return { result: outcome, score: null };
  if (!isValidScore(outcome)) throw new Error('A score must be whole numbers from 0 up');
  return { result: resultOfScore(outcome), score: { a: outcome.a, b: outcome.b } };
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
  { id, startingTotals }: PlayerRecord,
  { members, games, brackets }: GroupData,
): boolean {
  const hasPhone = members.some((m) => m.playerId === id && !m.deleted);
  const hasGames = games.some((g) => bothSides(g.sides).includes(id));
  const isInBracket = brackets.some(({ teams }) =>
    teams.some(({ playerIds }) => playerIds.includes(id)),
  );
  return !hasPhone && !hasGames && !isInBracket && !hasStartingTotals(startingTotals);
}

/** The player's phones that this person may remove. */
function listRemovableMembers(
  playerId: string,
  { group, members }: GroupData,
  userId: string,
): MemberRecord[] {
  if (group.creatorId !== userId) return [];
  return members.filter((m) => m.playerId === playerId && !m.deleted && m.id !== userId);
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
    canRemoveAccess: listRemovableMembers(id, data, userId).length > 0,
  };
}

/**
 * Every player by name, hidden ones included. Deleted players are kept, in case one
 * was put in a game as they were deleted.
 */
function viewEveryone(data: GroupData, userId: string): PlayerView[] {
  return [...data.players].sort(byName).map((player) => viewPlayer(player, data, userId));
}

function listCountedGames({ games }: GroupData): GameRecord[] {
  return games.filter((game) => !game.deleted);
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
  { id, teams }: BracketRecord,
  games: GameRecord[],
): BracketMatch<BracketTeam, GameRecord>[][] {
  const played = games.filter((g) => !g.deleted && g.bracketMatch?.bracketId === id);
  return arrangeRounds(teams, ({ round, slot }, { a, b }) =>
    played.find(
      ({ bracketMatch, sides }) =>
        bracketMatch !== undefined &&
        isSamePosition(bracketMatch, { round, slot }) &&
        areSameSides(sides, { a: a.playerIds, b: b.playerIds }),
    ),
  );
}

/** The games of the later matches in its bracket that depend on who won the given one. */
function listGamesAfter(
  game: GameRecord,
  rounds: BracketMatch<BracketTeam, GameRecord>[][],
): GameRecord[] {
  if (!game.bracketMatch) return [];
  const { round, slot } = game.bracketMatch;
  // It decides nothing if an earlier result changed who plays in its match.
  if (rounds[round]?.[slot]?.game !== game) return [];
  return listLaterGames(rounds, { round, slot });
}

function positionOf({ bracketMatch }: GameRecord): MatchPosition {
  if (!bracketMatch) throw new Error('The game is not in a bracket');
  return { round: bracketMatch.round, slot: bracketMatch.slot };
}

function canReorder({ id }: BracketRecord, games: GameRecord[]): boolean {
  return !games.some((g) => !g.deleted && g.bracketMatch?.bracketId === id);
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
  const arranged = brackets
    .filter((bracket) => !bracket.deleted)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((bracket) => ({ bracket, rounds: arrangeBracket(bracket, games) }));
  const viewGame = (game: GameRecord): GameView => {
    const { id, date, sides, result, score, updatedBy, bracketMatch } = game;
    const inBracket = arranged.find(({ bracket }) => bracket.id === bracketMatch?.bracketId);
    return {
      id,
      date,
      sides: { a: viewPlayers(sides.a), b: viewPlayers(sides.b) },
      result,
      score: score ?? undefined,
      lastChangedBy: everyone.find((player) => player.id === playerIdOf(updatedBy, data)),
      bracketMatch: bracketMatch &&
        inBracket && {
          ...bracketMatch,
          bracketName: inBracket.bracket.name,
          roundCount: inBracket.rounds.length,
        },
      laterMatches: inBracket
        ? listGamesAfter(game, inBracket.rounds).map(positionOf)
        : [],
    };
  };
  const viewTeam = ({ id, name, playerIds }: BracketTeam): BracketTeamView => ({
    id,
    name,
    players: viewPlayers(playerIds),
  });
  const bracketViews = arranged.map(({ bracket, rounds: matchesByRound }): BracketView => {
    const rounds = matchesByRound.map((matches) =>
      matches.map(
        ({ sides: { a, b }, isBye, game }): BracketMatchView => ({
          sides: { a: a && viewTeam(a), b: b && viewTeam(b) },
          isBye,
          game: game && viewGame(game),
        }),
      ),
    );
    const [final] = rounds[rounds.length - 1];
    const champion = advancingFrom(final);
    return {
      id: bracket.id,
      name: bracket.name,
      teams: bracket.teams.map(viewTeam),
      rounds,
      champion,
      finishedOn: champion && final.game?.date,
      canReorder: canReorder(bracket, games),
    };
  });
  return {
    id: group.id,
    name: group.name,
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
    deletedGames: games
      .filter((game) => game.deleted)
      // Deleting was the last change, since a deleted game can't be edited.
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map(viewGame),
    brackets: bracketViews,
    finishedBrackets: bracketViews
      .filter(({ champion }) => champion)
      .sort((a, b) => b.finishedOn!.localeCompare(a.finishedOn!)),
    leaderboard: viewLeaderboard(data, userId),
    canDelete: canDeleteGroup(group, userId),
    inviteLink: invite && writeInviteLink(siteUrl, group.id, invite.code),
  };
}
