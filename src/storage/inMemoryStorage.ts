import type { GroupData, GuestRecord, Storage, StoredRecord } from './storage';

/** A shared database held in memory. Each `connect` acts as one person's phone. */
export function createInMemoryDatabase() {
  const records = new Map<string, StoredRecord>();
  const watchers = new Set<() => void>();

  function watch(report: () => void) {
    watchers.add(report);
    queueMicrotask(() => {
      if (watchers.has(report)) report();
    });
    return () => {
      watchers.delete(report);
    };
  }

  function readGroup(groupId: string): GroupData | undefined {
    const group = records.get(keyOf('group', groupId, groupId));
    if (group?.kind !== 'group') return undefined;
    const all = [...records.values()];
    return {
      group,
      players: all.filter((r) => r.kind === 'player' && r.groupId === groupId),
      members: all.filter((r) => r.kind === 'member' && r.groupId === groupId),
      games: all.filter((r) => r.kind === 'game' && r.groupId === groupId),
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
    groupId: string,
    canRead: (data: GroupData) => boolean,
    onData: (data: GroupData) => void,
    onError: (error: Error) => void,
  ) {
    const stop = watch(() => {
      const data = readGroup(groupId);
      if (data && canRead(data)) return onData(data);
      stop();
      onError(data ? refusal('Not allowed') : new Error(`There is no group ${groupId}`));
    });
    return stop;
  }

  // Of the access rules, only the ones the group session responds to are kept here.

  function checkInvite({ groupId, code }: GuestRecord) {
    const data = readGroup(groupId);
    if (!data || data.group.deleted || data.invite?.code !== code) {
      throw refusal('Wrong invite code');
    }
  }

  /** Changes all of the records, or none if one is missing. */
  function changeAll(updates: { record: StoredRecord; changes: object }[]) {
    const changed = updates.map(({ record, changes }) => {
      const saved = records.get(keyOfRecord(record));
      if (!saved) throw new Error(`There is no ${record.kind} ${record.id}`);
      return { ...saved, ...changes } as StoredRecord;
    });
    for (const record of changed) records.set(keyOfRecord(record), record);
    reportToAll();
  }

  function connect(userId: string): Storage {
    const isMember = ({ members }: GroupData) =>
      members.some((member) => member.id === userId && !member.deleted);
    return {
      async signIn() {
        return userId;
      },
      async write(changed) {
        for (const record of changed) {
          if (record.kind === 'guest') checkInvite(record);
        }
        for (const record of changed) {
          records.set(keyOfRecord(record), record);
        }
        reportToAll();
      },
      async update(record, changes) {
        changeAll([{ record, changes }]);
      },
      async updateTogether(updates) {
        changeAll(updates);
      },
      watchMemberships(memberId, onData) {
        return watch(() =>
          onData(
            [...records.values()].filter(
              (r) => r.kind === 'member' && r.id === memberId,
            ) as Parameters<typeof onData>[0],
          ),
        );
      },
      watchGroupRecord(groupId, onData, onError) {
        return watchGroup(groupId, isMember, ({ group }) => onData(group), onError);
      },
      watchGroup(groupId, onData, onError) {
        return watchGroup(groupId, isMember, onData, onError);
      },
      watchInvitedGroup(groupId, onData, onError) {
        return watchGroup(groupId, () => true, onData, onError);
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
