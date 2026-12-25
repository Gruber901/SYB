import { type Auth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  doc,
  type DocumentData,
  type Firestore,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import type {
  GameRecord,
  GroupData,
  GroupRecord,
  MemberRecord,
  PlayerRecord,
  Storage,
  StoredRecord,
  Unsubscribe,
} from './storage';

/**
 * Keeps groups at `groups/{id}`, with their players and members in
 * collections beneath, so that the access rules can protect a group as a whole.
 */
export function createFirebaseStorage(auth: Auth, firestore: Firestore): Storage {
  function watchGroupRecord(
    groupId: string,
    onData: (group: GroupRecord) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    return onSnapshot(
      doc(firestore, 'groups', groupId),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.exists()) {
          onData(snapshot.data() as GroupRecord);
        } else if (!snapshot.metadata.fromCache) {
          onError(new Error(`There is no group ${groupId}`));
        }
      },
      onError,
    );
  }

  return {
    async signIn() {
      await auth.authStateReady();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      return user.uid;
    },

    async write(records) {
      const batch = writeBatch(firestore);
      for (const record of records) {
        batch.set(doc(firestore, pathOf(record)), record);
      }
      await batch.commit();
    },

    async update(record, changes) {
      await updateDoc(doc(firestore, pathOf(record)), changes as DocumentData);
    },

    watchMemberships(userId, onData, onError) {
      return onSnapshot(
        query(collectionGroup(firestore, 'members'), where('id', '==', userId)),
        { includeMetadataChanges: true },
        (snapshot) => {
          // Until the database accepts a new membership, the access rules
          // would refuse to let this person watch the group.
          const accepted = snapshot.docs.filter((d) => !d.metadata.hasPendingWrites);
          // Without signal, an empty result only means nothing is known yet.
          if (accepted.length === 0 && snapshot.metadata.fromCache) return;
          onData(accepted.map((d) => d.data() as MemberRecord));
        },
        onError,
      );
    },

    watchGroupRecord,

    watchGroup(groupId, onData, onError) {
      const loaded: Partial<GroupData> = {};
      const report = () => {
        const { group, players, members, games } = loaded;
        if (group && players && members && games) onData({ group, players, members, games });
      };
      const watchCollection = <K extends 'players' | 'members' | 'games'>(
        name: K,
        read: (data: DocumentData) => GroupData[K][number],
      ) =>
        onSnapshot(
          collection(firestore, 'groups', groupId, name),
          (snapshot) => {
            loaded[name] = snapshot.docs.map((d) => read(d.data())) as GroupData[K];
            report();
          },
          onError,
        );
      const stops = [
        watchGroupRecord(
          groupId,
          (group) => {
            loaded.group = group;
            report();
          },
          onError,
        ),
        // Players saved before hiding existed have no `hidden` field.
        watchCollection('players', (data) => ({ hidden: false, ...data }) as PlayerRecord),
        watchCollection('members', (data) => data as MemberRecord),
        watchCollection('games', (data) => data as GameRecord),
      ];
      return () => stops.forEach((stop) => stop());
    },
  };
}

function pathOf(record: StoredRecord): string {
  switch (record.kind) {
    case 'group':
      return `groups/${record.id}`;
    case 'player':
      return `groups/${record.groupId}/players/${record.id}`;
    case 'member':
      return `groups/${record.groupId}/members/${record.id}`;
    case 'game':
      return `groups/${record.groupId}/games/${record.id}`;
  }
}
