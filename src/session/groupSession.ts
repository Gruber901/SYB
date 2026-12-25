import type { GroupData, RecordFields, Storage, Unsubscribe } from '../storage/storage';

export const MAX_NAME_LENGTH = 40;

export type PlayerView = {
  id: string;
  name: string;
  /** Whether this is the player linked to this phone. */
  isYou: boolean;
  isCreator: boolean;
};

export type GroupView = {
  id: string;
  name: string;
  players: PlayerView[];
};

export type SessionState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'no-group' }
  | { status: 'group'; group: GroupView };

export type GroupSession = {
  /** Signs in and keeps the state up to date until the returned function is called. */
  start(): Unsubscribe;
  getState(): SessionState;
  /** Calls `listener` whenever the state changes. */
  subscribe(listener: () => void): Unsubscribe;
  createGroup(names: { groupName: string; playerName: string }): Promise<void>;
};

export type SessionDependencies = {
  storage: Storage;
  now: () => Date;
  createId: () => string;
  /** Returns a number from 0 up to but not including 1, like `Math.random`. */
  random: () => number;
};

/** The single entry point screens use to act on groups and to see them. */
export function createGroupSession({
  storage,
  now,
  createId,
}: SessionDependencies): GroupSession {
  const listeners = new Set<() => void>();
  let state: SessionState = { status: 'loading' };

  function setState(next: SessionState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function newRecord(id: string, userId: string): RecordFields {
    const time = now().getTime();
    return { id, createdAt: time, updatedAt: time, updatedBy: userId, deleted: false };
  }

  return {
    start() {
      let stopped = false;
      let openGroupId: string | undefined;
      let stopMemberships: Unsubscribe = () => {};
      let stopGroup: Unsubscribe = () => {};

      const fail = (error: unknown) => {
        if (stopped) return;
        console.error(error);
        setState({ status: 'failed' });
      };

      async function run() {
        const userId = await storage.signIn();
        if (stopped) return;
        stopMemberships = storage.watchMemberships(
          userId,
          (memberships) => {
            const groupId = memberships[0]?.groupId;
            if (groupId === undefined) {
              setState({ status: 'no-group' });
            } else if (groupId !== openGroupId) {
              openGroupId = groupId;
              stopGroup();
              stopGroup = storage.watchGroup(
                groupId,
                (data) => setState({ status: 'group', group: viewGroup(data, userId) }),
                fail,
              );
            }
          },
          fail,
        );
      }
      run().catch(fail);

      return () => {
        stopped = true;
        stopMemberships();
        stopGroup();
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
        { ...newRecord(playerId, userId), kind: 'player', groupId, name: creatorName },
        { ...newRecord(userId, userId), kind: 'member', groupId, playerId },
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

function viewGroup({ group, players, members }: GroupData, userId: string): GroupView {
  const playerIdOf = (memberId: string) =>
    members.find((member) => member.id === memberId)?.playerId;
  return {
    id: group.id,
    name: group.name,
    players: players.map(({ id, name }) => ({
      id,
      name,
      isYou: id === playerIdOf(userId),
      isCreator: id === playerIdOf(group.creatorId),
    })),
  };
}
