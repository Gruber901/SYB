import type { GroupData, Storage, StoredRecord } from './storage';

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
    } as GroupData;
  }

  function connect(userId: string): Storage {
    return {
      async signIn() {
        return userId;
      },
      async write(changed) {
        for (const record of changed) {
          const groupId = record.kind === 'group' ? record.id : record.groupId;
          records.set(keyOf(record.kind, groupId, record.id), record);
        }
        for (const report of [...watchers]) report();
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
      watchGroup(groupId, onData, onError) {
        return watch(() => {
          const data = readGroup(groupId);
          if (data) onData(data);
          else onError(new Error(`There is no group ${groupId}`));
        });
      },
    };
  }

  return { connect };
}

function keyOf(kind: StoredRecord['kind'], groupId: string, id: string) {
  return `${kind}/${groupId}/${id}`;
}
