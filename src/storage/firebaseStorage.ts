import { type Auth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  doc,
  type DocumentData,
  type Firestore,
  onSnapshot,
  query,
  type QuerySnapshot,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import type {
  CurrentTeamsRecord,
  GameRecord,
  GroupData,
  GroupRecord,
  InvitedGroupData,
  InviteRecord,
  MemberRecord,
  PlayerRecord,
  Storage,
  StoredRecord,
  Unsubscribe,
} from './storage';

/**
 * Keeps groups at `groups/{id}`, with everything that belongs to them in
 * collections beneath, so that the access rules can protect a group as a whole.
 */
export function createFirebaseStorage(auth: Auth, firestore: Firestore): Storage {
  /** Invite codes this phone saved and the database accepted. */
  const acceptedCodes = new Set<string>();
  const onCodeAccepted = new Set<() => void>();

  /** Notes the invite codes among the saved fields, once the database accepts them. */
  function noteAcceptedCodes(saved: object[]) {
    const codes = saved.flatMap((fields) => ('code' in fields ? [String(fields.code)] : []));
    if (codes.length === 0) return;
    codes.forEach((code) => acceptedCodes.add(code));
    onCodeAccepted.forEach((report) => report());
  }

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

  function watchCollection<T>(
    groupId: string,
    name: 'players' | 'members' | 'games' | 'currentTeams',
    onData: (records: T[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    return onSnapshot(
      collection(firestore, 'groups', groupId, name),
      (snapshot) => onData(snapshot.docs.map((d) => d.data() as T)),
      onError,
    );
  }

  function watchPlayers(
    groupId: string,
    onData: (players: PlayerRecord[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    return watchCollection<PlayerRecord>(
      groupId,
      'players',
      // Players saved before hiding existed have no `hidden` field.
      (players) => onData(players.map((player) => ({ ...player, hidden: player.hidden ?? false }))),
      onError,
    );
  }

  function watchInvite(
    groupId: string,
    onData: (invite: InviteRecord | undefined) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    let current: InviteRecord | undefined;
    let latest: QuerySnapshot | undefined;
    const report = () => {
      if (!latest) return;
      // Friends would be refused until the database accepts a new code. Until
      // then, the one before it still works. The watch alone can't be relied on
      // to say so: sometimes it never confirms an invite this phone just made.
      const accepted = latest.docs.find(
        (d) => !d.metadata.hasPendingWrites || acceptedCodes.has(d.data().code),
      );
      if (accepted) current = accepted.data() as InviteRecord;
      onData(current);
    };
    onCodeAccepted.add(report);
    const stop = onSnapshot(
      // Watched as a collection, though it holds one invite: the emulator can
      // miss a document that is created just after a watch on it alone starts.
      collection(firestore, 'groups', groupId, 'invites'),
      { includeMetadataChanges: true },
      (snapshot) => {
        latest = snapshot;
        report();
      },
      onError,
    );
    return () => {
      onCodeAccepted.delete(report);
      stop();
    };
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
      noteAcceptedCodes(records);
    },

    async update(record, changes) {
      await updateDoc(doc(firestore, pathOf(record)), changes as DocumentData);
      noteAcceptedCodes([changes]);
    },

    async updateTogether(updates) {
      const batch = writeBatch(firestore);
      for (const { record, changes } of updates) {
        batch.update(doc(firestore, pathOf(record)), changes as DocumentData);
      }
      await batch.commit();
      noteAcceptedCodes(updates.map(({ changes }) => changes));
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
      const load = (part: Partial<GroupData>) => {
        Object.assign(loaded, part);
        const { group, players, members, games, currentTeams, invite } = loaded;
        const hasOptionalParts = 'currentTeams' in loaded && 'invite' in loaded;
        if (group && players && members && games && hasOptionalParts) {
          onData({ group, players, members, games, currentTeams, invite });
        }
      };
      const stops = [
        watchGroupRecord(groupId, (group) => load({ group }), onError),
        watchPlayers(groupId, (players) => load({ players }), onError),
        watchCollection<MemberRecord>(
          groupId,
          'members',
          (members) => load({ members }),
          onError,
        ),
        watchCollection<GameRecord>(groupId, 'games', (games) => load({ games }), onError),
        // Watched as a collection for the same reason as the invite.
        watchCollection<CurrentTeamsRecord>(
          groupId,
          'currentTeams',
          ([currentTeams]) => load({ currentTeams }),
          onError,
        ),
        watchInvite(groupId, (invite) => load({ invite }), onError),
      ];
      return () => stops.forEach((stop) => stop());
    },

    watchInvitedGroup(groupId, onData, onError) {
      const loaded: Partial<InvitedGroupData> = {};
      const load = (part: Partial<InvitedGroupData>) => {
        Object.assign(loaded, part);
        const { group, players } = loaded;
        if (group && players) onData({ group, players });
      };
      const stops = [
        watchGroupRecord(groupId, (group) => load({ group }), onError),
        watchPlayers(groupId, (players) => load({ players }), onError),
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
    case 'current-teams':
      return `groups/${record.groupId}/currentTeams/${record.id}`;
    case 'invite':
      return `groups/${record.groupId}/invites/${record.id}`;
    case 'guest':
      return `groups/${record.groupId}/guests/${record.id}`;
  }
}
