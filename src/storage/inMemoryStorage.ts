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
      invite: records.get(keyOf('invite', groupId, groupId)),
    } as GroupData;
  }

  function reportToAll() {
    for (const report of [...watchers]) {
      // An earlier report may have stopped this one.
      if (watchers.has(report)) report();
    }
  }

  function watchGroup(
    groupId: string,
    onData: (data: GroupData) => void,
    onError: (error: Error) => void,
  ) {
    return watch(() => {
      const data = readGroup(groupId);
      if (data) onData(data);
      else onError(new Error(`There is no group ${groupId}`));
    });
  }

  /** The only access rule kept here, because the group session responds to it. */
  function checkInvite({ groupId, code }: GuestRecord) {
    const data = readGroup(groupId);
    if (!data || data.group.deleted || data.invite?.code !== code) {
      throw Object.assign(new Error('Wrong invite code'), { code: 'permission-denied' });
    }
  }

  function connect(userId: string): Storage {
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
        const key = keyOfRecord(record);
        const saved = records.get(key);
        if (!saved) throw new Error(`There is no ${record.kind} ${record.id}`);
        records.set(key, { ...saved, ...changes } as StoredRecord);
        reportToAll();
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
        return watch(() => {
          const data = readGroup(groupId);
          if (data) onData(data.group);
          else onError(new Error(`There is no group ${groupId}`));
        });
      },
      watchGroup,
      watchInvitedGroup: watchGroup,
    };
  }

  return { connect };
}

function keyOfRecord(record: StoredRecord) {
  const groupId = record.kind === 'group' ? record.id : record.groupId;
  return keyOf(record.kind, groupId, record.id);
}

function keyOf(kind: StoredRecord['kind'], groupId: string, id: string) {
  return `${kind}/${groupId}/${id}`;
}
