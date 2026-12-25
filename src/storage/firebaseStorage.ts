import { type Auth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  doc,
  type Firestore,
  onSnapshot,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';

import type {
  GroupData,
  GroupRecord,
  MemberRecord,
  PlayerRecord,
  Storage,
  StoredRecord,
} from './storage';

/**
 * Keeps groups at `groups/{id}`, with their players and members in
 * collections beneath, so that the access rules can protect a group as a whole.
 */
export function createFirebaseStorage(auth: Auth, firestore: Firestore): Storage {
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

    watchGroup(groupId, onData, onError) {
      const loaded: Partial<GroupData> = {};
      const report = () => {
        const { group, players, members } = loaded;
        if (group && players && members) onData({ group, players, members });
      };
      const groupRef = doc(firestore, 'groups', groupId);
      const stops = [
        onSnapshot(
          groupRef,
          { includeMetadataChanges: true },
          (snapshot) => {
            if (!snapshot.exists()) {
              if (snapshot.metadata.fromCache) return;
              onError(new Error(`There is no group ${groupId}`));
              return;
            }
            loaded.group = snapshot.data() as GroupRecord;
            report();
          },
          onError,
        ),
        onSnapshot(
          collection(groupRef, 'players'),
          (snapshot) => {
            loaded.players = snapshot.docs.map((d) => d.data() as PlayerRecord);
            report();
          },
          onError,
        ),
        onSnapshot(
          collection(groupRef, 'members'),
          (snapshot) => {
            loaded.members = snapshot.docs.map((d) => d.data() as MemberRecord);
            report();
          },
          onError,
        ),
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
  }
}
