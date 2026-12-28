import type { GroupData, GuestRecord, Storage, StoredRecord } from './storage';

type Records = Map<string, StoredRecord>;

/** One person's phone, which can lose its signal. */
export type InMemoryPhone = Storage & {
  loseSignal(): void;
  /** Sends the changes made without signal, in order. */
  regainSignal(): void;
};

/** A shared database held in memory. Each `connect` acts as one person's phone. */
export function createInMemoryDatabase() {
  const records: Records = new Map();
  const watchers = new Set<() => void>();
  /** Whose key each one is. */
  const keys = new Map<string, string>();

  function watch(report: () => void) {
    watchers.add(report);
    queueMicrotask(() => {
      if (watchers.has(report)) report();
    });
    return () => {
      watchers.delete(report);
    };
  }

  function readGroup(records: Records, groupId: string): GroupData | undefined {
    const group = records.get(keyOf('group', groupId, groupId));
    if (group?.kind !== 'group') return undefined;
    const all = [...records.values()];
    return {
      group,
      players: all.filter((r) => r.kind === 'player' && r.groupId === groupId),
      members: all.filter((r) => r.kind === 'member' && r.groupId === groupId),
      games: all.filter((r) => r.kind === 'game' && r.groupId === groupId),
      brackets: all.filter((r) => r.kind === 'bracket' && r.groupId === groupId),
      matchups: all.filter((r) => r.kind === 'matchup' && r.groupId === groupId),
      drives: all.filter((r) => r.kind === 'drive' && r.groupId === groupId),
      currentTeams: records.get(keyOf('current-teams', groupId, groupId)),
      invite: records.get(keyOf('invite', groupId, groupId)),
    } as GroupData;
  }

  function reportToAll() {
    for (const report of [...watchers]) {
      // An earlier report may have stopped this one.
      if (watchers.has(report)) report();
    }
  }

  /** Reports the group until `canRead` is false, which ends the watch with a refusal. */
  function watchGroup(
    visible: () => Records,
    groupId: string,
    canRead: (data: GroupData) => boolean,
    onData: (data: GroupData) => void,
    onError: (error: Error) => void,
  ) {
    const stop = watch(() => {
      const data = readGroup(visible(), groupId);
      if (data && canRead(data)) return onData(data);
      stop();
      onError(data ? refusal('Not allowed') : new Error(`There is no group ${groupId}`));
    });
    return stop;
  }

  // Of the access rules, only the ones the group session responds to are kept here.

  function checkInvite({ groupId, code }: GuestRecord) {
    const data = readGroup(records, groupId);
    if (!data || data.group.deleted || data.invite?.code !== code) {
      throw refusal('Wrong invite code');
    }
  }

  /**
   * Changes all of the records, or none if one is missing or was deleted. A deleted
   * game, drive or bracket can still be restored, or deleted again by a phone that didn't
   * know.
   */
  function changeAll(
    records: Records,
    updates: { record: StoredRecord; changes: object }[],
  ) {
    const changed = updates.map(({ record, changes }) => {
      const saved = records.get(keyOfRecord(record));
      if (!saved) throw new Error(`There is no ${record.kind} ${record.id}`);
      const canRestore = ['game', 'drive', 'bracket'].includes(saved.kind);
      const isDeletingOrRestoring = canRestore && 'deleted' in changes;
      if (saved.deleted && !isDeletingOrRestoring) {
        throw refusal(`${record.kind} ${record.id} was deleted`);
      }
      return { ...saved, ...changes } as StoredRecord;
    });
    for (const record of changed) records.set(keyOfRecord(record), record);
  }

  function connect(userId: string): InMemoryPhone {
    let isSignedIn = false;
    /** What this phone shows while it has no signal. */
    let copy: Records | undefined;
    /** Changes made without signal. */
    let unsent: (() => void)[] = [];
    const visible = () => copy ?? records;
    const isMember = ({ members }: GroupData) =>
      members.some((member) => member.id === userId && !member.deleted);

    /** Resolves once the database has made the change, like Firestore's writes. */
    async function save(change: (records: Records) => void) {
      if (!copy) {
        change(records);
        reportToAll();
        return;
      }
      change(copy);
      const sent = new Promise<void>((resolve, reject) => {
        unsent.push(() => {
          try {
            change(records);
            resolve();
          } catch (error) {
            reject(error);
          }
        });
      });
      reportToAll();
      await sent;
    }

    function write(changed: StoredRecord[]) {
      return save((records) => {
        for (const record of changed) {
          if (record.kind === 'guest') checkInvite(record);
        }
        for (const record of changed) {
          records.set(keyOfRecord(record), record);
        }
      });
    }

    return {
      loseSignal() {
        copy ??= new Map(records);
      },
      regainSignal() {
        copy = undefined;
        const sending = unsent;
        unsent = [];
        sending.forEach((send) => send());
        reportToAll();
      },
      async signIn() {
        isSignedIn = true;
        return userId;
      },
      async isSignedIn() {
        return isSignedIn;
      },
      async signInWithKey(key) {
        const owner = keys.get(key);
        if (!owner) {
          throw Object.assign(new Error('Wrong key'), { code: 'auth/invalid-credential' });
        }
        userId = owner;
        isSignedIn = true;
        return userId;
      },
      async createKey() {
        const key = [...keys].find(([, owner]) => owner === userId)?.[0] ?? `${userId}-key`;
        keys.set(key, userId);
        return key;
      },
      async resetKey() {
        const [old] = [...keys].find(([, owner]) => owner === userId)!;
        keys.delete(old);
        keys.set(`${old}-new`, userId);
        return `${old}-new`;
      },
      write,
      async writeNow(changed) {
        if (copy) throw new Error('There is no signal');
        await write(changed);
      },
      update(record, changes) {
        return save((records) => changeAll(records, [{ record, changes }]));
      },
      updateTogether(updates, created = []) {
        return save((records) => {
          changeAll(records, updates);
          for (const record of created) records.set(keyOfRecord(record), record);
        });
      },
      async updateNow(record, changes) {
        if (copy) throw new Error('There is no signal');
        await save((records) => changeAll(records, [{ record, changes }]));
      },
      // Changes are reported as they are made.
      async changesShown() {},
      watchUnshared(onData) {
        return watch(() => onData(unsent.length > 0));
      },
      watchMemberships(memberId, onData) {
        return watch(() =>
          onData(
            [...visible().values()].filter(
              (r) => r.kind === 'member' && r.id === memberId,
            ) as Parameters<typeof onData>[0],
          ),
        );
      },
      watchGroupRecord(groupId, onData, onError) {
        return watchGroup(visible, groupId, isMember, ({ group }) => onData(group), onError);
      },
      watchGroup(groupId, onData, onError) {
        return watchGroup(visible, groupId, isMember, onData, onError);
      },
      watchInvitedGroup(groupId, onData, onError) {
        return watchGroup(visible, groupId, () => true, onData, onError);
      },
    };
  }

  return { connect };
}

/** An error that satisfies `isRefusal`. */
function refusal(message: string) {
  return Object.assign(new Error(message), { code: 'permission-denied' });
}

function keyOfRecord(record: StoredRecord) {
  const groupId = record.kind === 'group' ? record.id : record.groupId;
  return keyOf(record.kind, groupId, record.id);
}

function keyOf(kind: StoredRecord['kind'], groupId: string, id: string) {
  return `${kind}/${groupId}/${id}`;
}
