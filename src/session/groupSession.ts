import type {
  GroupData,
  GroupRecord,
  MemberRecord,
  PlayerRecord,
  RecordChanges,
  RecordFields,
  Storage,
  StoredRecord,
  Unsubscribe,
} from '../storage/storage';

export const MAX_NAME_LENGTH = 40;

export type PlayerView = {
  id: string;
  name: string;
  /** Whether this is the player linked to this phone. */
  isYou: boolean;
  isCreator: boolean;
  /** Whether the player can be deleted outright, rather than only hidden. */
  canDelete: boolean;
};

export type GroupView = {
  id: string;
  name: string;
  /** Everyone who isn't hidden, by name. */
  players: PlayerView[];
  hiddenPlayers: PlayerView[];
  /** Whether this person may delete the group. */
  canDelete: boolean;
};

export type GroupSummary = { id: string; name: string };

export type SessionState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'no-group' }
  | {
      status: 'group';
      group: GroupView;
      /** Every group this person belongs to, by name. */
      groups: GroupSummary[];
    };

export type GroupSession = {
  /** Signs in and keeps the state up to date until the returned function is called. */
  start(): Unsubscribe;
  getState(): SessionState;
  /** Calls `listener` whenever the state changes. */
  subscribe(listener: () => void): Unsubscribe;
  /** Creates a group and opens it. */
  createGroup(names: { groupName: string; playerName: string }): Promise<void>;
  /** Switches to another group this person belongs to. */
  openGroup(groupId: string): void;

  // These act on the open group.
  renameGroup(name: string): Promise<void>;
  /** Refused unless the group's `canDelete` is true. */
  deleteGroup(): Promise<void>;
  addPlayer(name: string): Promise<void>;
  renamePlayer(playerId: string, name: string): Promise<void>;
  /** Leaves the player out of the active list, keeping everything linked to them. */
  hidePlayer(playerId: string): Promise<void>;
  restorePlayer(playerId: string): Promise<void>;
  /** Refused unless the player's `canDelete` is true. */
  deletePlayer(playerId: string): Promise<void>;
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
};

/** The single entry point screens use to act on groups and to see them. */
export function createGroupSession({
  storage,
  lastGroup,
  now,
  createId,
}: SessionDependencies): GroupSession {
  const listeners = new Set<() => void>();
  let state: SessionState = { status: 'loading' };
  /** The open group's records, once loaded. */
  let openGroupData: GroupData | undefined;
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
    return { ...newRecord(id, userId), kind: 'player', groupId, name, hidden: false };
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

  async function change<T extends StoredRecord>(record: T, changes: RecordChanges<T>) {
    const userId = await storage.signIn();
    await storage.update(record, {
      ...changes,
      updatedAt: now().getTime(),
      updatedBy: userId,
    });
  }

  function openGroup(groupId: string) {
    lastGroup.save(groupId);
    refresh?.();
  }

  return {
    start() {
      let stopped = false;
      let failed = false;
      let memberships: MemberRecord[] | undefined;
      /** The group record of each membership, once loaded. */
      const groupRecords = new Map<string, GroupRecord>();
      const groupRecordStops = new Map<string, Unsubscribe>();
      let openGroupId: string | undefined;
      let stopMemberships: Unsubscribe = () => {};
      let stopOpenGroup: Unsubscribe = () => {};

      const fail = (error: unknown) => {
        if (stopped) return;
        console.error(error);
        failed = true;
        setState({ status: 'failed' });
      };

      function watchGroupRecords() {
        const groupIds = new Set(memberships?.map(({ groupId }) => groupId));
        for (const [groupId, stop] of groupRecordStops) {
          if (groupIds.has(groupId)) continue;
          stop();
          groupRecordStops.delete(groupId);
          groupRecords.delete(groupId);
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
              fail,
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
          fail,
        );
      }

      async function run() {
        const userId = await storage.signIn();
        if (stopped) return;
        refresh = () => {
          if (failed) return;
          const picked = pickGroup();
          watchOpenGroup(picked === 'loading' ? undefined : picked?.id);
          if (picked === undefined) {
            setState({ status: 'no-group' });
          } else if (picked === 'loading' || !openGroupData) {
            setState({ status: 'loading' });
          } else {
            setState({
              status: 'group',
              group: viewGroup(openGroupData, userId),
              groups: [...groupRecords.values()]
                .filter((record) => !record.deleted)
                .map(({ id, name }) => ({ id, name }))
                .sort(byName),
            });
          }
        };
        stopMemberships = storage.watchMemberships(
          userId,
          (records) => {
            memberships = records.filter((record) => !record.deleted);
            watchGroupRecords();
            refresh?.();
          },
          fail,
        );
      }
      run().catch(fail);

      return () => {
        stopped = true;
        refresh = undefined;
        openGroupData = undefined;
        stopMemberships();
        stopOpenGroup();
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
      await storage.write([
        { ...newRecord(groupId, userId), kind: 'group', name, creatorId: userId },
        newPlayer(playerId, userId, groupId, creatorName),
        { ...newRecord(userId, userId), kind: 'member', groupId, playerId },
      ]);
      openGroup(groupId);
    },

    openGroup,

    async renameGroup(name) {
      await change(requireOpenGroup().group, { name: cleanName(name) });
    },

    async deleteGroup() {
      const { group } = requireOpenGroup();
      if (!canDeleteGroup(group, await storage.signIn())) {
        throw new Error('Only the creator can delete a group');
      }
      await change(group, { deleted: true });
    },

    async addPlayer(name) {
      const groupId = requireOpenGroup().group.id;
      const cleaned = cleanName(name);
      const userId = await storage.signIn();
      await storage.write([newPlayer(createId(), userId, groupId, cleaned)]);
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

    async deletePlayer(playerId) {
      const player = requirePlayer(playerId);
      if (!canDeletePlayer(playerId, requireOpenGroup())) {
        throw new Error('A player with games or a phone linked can only be hidden');
      }
      await change(player, { deleted: true });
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

function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name);
}

function canDeleteGroup(group: GroupRecord, userId: string): boolean {
  return group.creatorId === userId;
}

/** Deleted games count too, because they can be restored. */
function canDeletePlayer(playerId: string, { members, games }: GroupData): boolean {
  const hasPhone = members.some((m) => m.playerId === playerId && !m.deleted);
  const hasGames = games.some((g) => [...g.sideA, ...g.sideB].includes(playerId));
  return !hasPhone && !hasGames;
}

function viewGroup(data: GroupData, userId: string): GroupView {
  const { group, players, members } = data;
  const playerIdOf = (memberId: string) =>
    members.find((member) => member.id === memberId)?.playerId;
  const view = ({ id, name }: PlayerRecord): PlayerView => ({
    id,
    name,
    isYou: id === playerIdOf(userId),
    isCreator: id === playerIdOf(group.creatorId),
    canDelete: canDeletePlayer(id, data),
  });
  const kept = players
    .filter((player) => !player.deleted)
    .sort(byName);
  return {
    id: group.id,
    name: group.name,
    players: kept.filter((player) => !player.hidden).map(view),
    hiddenPlayers: kept.filter((player) => player.hidden).map(view),
    canDelete: canDeleteGroup(group, userId),
  };
}
