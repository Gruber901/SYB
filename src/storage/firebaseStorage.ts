import {
  type Auth,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  collection,
  collectionGroup,
  doc,
  type DocumentData,
  type Firestore,
  getDocFromCache,
  getDocFromServer,
  getDocsFromServer,
  onSnapshot,
  query,
  type QuerySnapshot,
  runTransaction,
  type Transaction,
  updateDoc,
  waitForPendingWrites,
  where,
  writeBatch,
} from 'firebase/firestore';

import { NO_STARTING_TOTALS } from '../rules/leaderboard';
import {
  type BracketRecord,
  codeOf,
  type CurrentTeamsRecord,
  type DriveRecord,
  type GameRecord,
  type GroupData,
  type GroupRecord,
  type InvitedGroupData,
  type InviteRecord,
  isRefusal,
  type MatchupRecord,
  type MemberRecord,
  type Membership,
  type PlayerRecord,
  type Storage,
  type StoredRecord,
  type Unsubscribe,
} from './storage';

/** How often to ask whether an email was confirmed. */
const CONFIRMATION_CHECK_MS = 3000;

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

  /** Called with each change as it starts being saved. */
  const onSaving = new Set<() => void>();

  /** Tells the watches that a change is being saved, and waits for it to be accepted. */
  async function trackSaving(accepted: Promise<void>) {
    onSaving.forEach((report) => report());
    await accepted;
  }

  /** Unlike other writes, a transaction is never kept to be sent later. */
  async function saveNow(change: (transaction: Transaction) => void) {
    await runTransaction(firestore, async (transaction) => change(transaction), {
      maxAttempts: 2,
    });
  }

  async function changesShown() {
    // Reads wait for the writes before them. The record doesn't exist, so reading
    // it always fails.
    await getDocFromCache(doc(firestore, 'groups', 'none')).catch(() => {});
    // By then Firestore has set a timer for each watch to report the change.
    await new Promise((resolve) => setTimeout(resolve, 0));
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
    name:
      | 'players'
      | 'members'
      | 'games'
      | 'brackets'
      | 'matchups'
      | 'drives'
      | 'currentTeams',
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
      (players) => {
        // Every group has a player. Without signal, none only means that the group
        // was never loaded on this phone, and the rest of it is missing too.
        if (players.length === 0) return;
        // Players saved before hiding or starting totals existed lack those fields.
        onData(
          players.map((player) => ({
            ...player,
            hidden: player.hidden ?? false,
            startingTotals: player.startingTotals ?? NO_STARTING_TOTALS,
          })),
        );
      },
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

  function requireUser(): User {
    if (!auth.currentUser) throw new Error('Nobody is signed in');
    return auth.currentUser;
  }

  /** Firebase changes a password or deletes an account only just after this. */
  async function checkPassword(password: string) {
    const user = requireUser();
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email!, password),
    );
  }

  const membershipsOf = (userId: string) =>
    query(collectionGroup(firestore, 'members'), where('id', '==', userId));

  return {
    watchAccount(onData) {
      let latest = 0;
      const stop = onAuthStateChanged(auth, async (user) => {
        const current = ++latest;
        // Browsers used before there were accounts have a user without an email.
        if (!user?.email) return onData(undefined);
        const account = { id: user.uid, email: user.email };
        let isConfirmed = await wasConfirmed(user);
        if (current !== latest) return;
        onData({ ...account, isConfirmed });
        while (!isConfirmed) {
          await new Promise((resolve) => setTimeout(resolve, CONFIRMATION_CHECK_MS));
          if (current !== latest) return;
          isConfirmed = await checkConfirmed(user);
          if (current !== latest) return;
          if (isConfirmed) onData({ ...account, isConfirmed });
        }
      });
      return () => {
        latest++;
        stop();
      };
    },

    async createAccount(email, password) {
      await createUserWithEmailAndPassword(auth, email, password);
    },

    async signIn(email, password) {
      await signInWithEmailAndPassword(auth, email, password);
    },

    async sendPasswordReset(email) {
      try {
        await sendPasswordResetEmail(auth, email);
      } catch (error) {
        // Firebase says so only if the project's email enumeration protection is off.
        if (codeOf(error) !== 'auth/user-not-found') throw error;
      }
    },

    async sendConfirmation() {
      await sendEmailVerification(requireUser());
    },

    async discardAccount() {
      const user = requireUser();
      // It may have been confirmed since the last check, and have groups by now.
      await user.reload();
      if (user.emailVerified) return;
      try {
        await deleteUser(user);
      } catch (error) {
        // Firebase deletes an account only within minutes of signing in to it.
        if (codeOf(error) !== 'auth/requires-recent-login') throw error;
        await signOut(auth);
      }
    },

    async changePassword(current, next) {
      await checkPassword(current);
      await updatePassword(requireUser(), next);
    },

    checkPassword,

    deleteAccount: () => deleteUser(requireUser()),

    signOut: () => signOut(auth),

    async write(records) {
      const batch = writeBatch(firestore);
      for (const record of records) {
        batch.set(doc(firestore, pathOf(record)), record);
      }
      await trackSaving(batch.commit());
      noteAcceptedCodes(records);
    },

    async update(record, changes) {
      await trackSaving(updateDoc(doc(firestore, pathOf(record)), changes as DocumentData));
      noteAcceptedCodes([changes]);
    },

    async updateTogether(updates, created = []) {
      const batch = writeBatch(firestore);
      for (const { record, changes } of updates) {
        batch.update(doc(firestore, pathOf(record)), changes as DocumentData);
      }
      for (const record of created) batch.set(doc(firestore, pathOf(record)), record);
      await trackSaving(batch.commit());
      noteAcceptedCodes([...updates.map(({ changes }) => changes), ...created]);
    },

    async writeNow(records) {
      await saveNow((transaction) => {
        for (const record of records) {
          transaction.set(doc(firestore, pathOf(record)), record);
        }
      });
    },

    async updateNow(updates) {
      await saveNow((transaction) => {
        for (const { record, changes } of updates) {
          transaction.update(doc(firestore, pathOf(record)), changes as DocumentData);
        }
      });
    },

    changesShown,

    watchUnshared(onData) {
      let latest = 0;
      async function check() {
        const current = ++latest;
        let isShared = false;
        waitForPendingWrites(firestore).then(
          () => {
            isShared = true;
            if (current === latest) onData(false);
          },
          // The person changed, so there is nothing of theirs to wait for.
          () => {},
        );
        // With nothing to send, the wait above is over by now.
        await changesShown();
        if (current === latest && !isShared) onData(true);
      }
      check();
      onSaving.add(check);
      return () => {
        latest++;
        onSaving.delete(check);
      };
    },

    async loadMemberships(userId) {
      const { docs } = await getDocsFromServer(membershipsOf(userId));
      const listed = docs
        .map((d) => d.data() as MemberRecord)
        .filter(({ deleted }) => !deleted);
      const memberships = await Promise.all(
        listed.map(async (member): Promise<Membership[]> => {
          // The list comes by way of the watch for it, so it can lack a change this phone
          // just made. Someone who is no longer a member is refused the record itself.
          try {
            await getDocFromServer(doc(firestore, pathOf(member)));
          } catch (error) {
            if (isRefusal(error)) return [];
            throw error;
          }
          const groupDoc = doc(firestore, 'groups', member.groupId);
          const [group, player] = await Promise.all([
            getDocFromServer(groupDoc),
            getDocFromServer(doc(groupDoc, 'players', member.playerId)),
          ]);
          return [
            {
              member,
              group: group.data() as GroupRecord,
              player: player.data() as PlayerRecord,
            },
          ];
        }),
      );
      return memberships.flat();
    },

    async loadPlayers(groupId) {
      const { docs } = await getDocsFromServer(
        collection(firestore, 'groups', groupId, 'players'),
      );
      return docs.map((d) => d.data() as PlayerRecord);
    },

    watchMemberships(userId, onData, onError) {
      return onSnapshot(
        membershipsOf(userId),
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
        const { group, players, members, games, brackets, matchups } = loaded;
        const { drives, currentTeams, invite } = loaded;
        const hasOptionalParts = 'currentTeams' in loaded && 'invite' in loaded;
        if (!group || !players || !members || !games || !brackets || !matchups) return;
        if (!drives || !hasOptionalParts) return;
        // Someone who lost signal just after joining has only parts of the group.
        // The creator is always a member, so without them the rest is missing.
        if (members.some(({ id }) => id === group.creatorId)) {
          onData({
            group,
            players,
            members,
            games,
            brackets,
            matchups,
            drives,
            currentTeams,
            invite,
          });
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
        watchCollection<BracketRecord>(
          groupId,
          'brackets',
          (brackets) => load({ brackets }),
          onError,
        ),
        watchCollection<MatchupRecord>(
          groupId,
          'matchups',
          (matchups) => load({ matchups }),
          onError,
        ),
        watchCollection<DriveRecord>(
          groupId,
          'drives',
          (drives) => load({ drives }),
          onError,
        ),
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

/**
 * Whether the email was confirmed and the access rules know it, as far as this phone can
 * tell without signal.
 */
async function wasConfirmed(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  // The rules go by the sign-in token, which may be from before. A token that is still
  // valid is read at once. An expired one isn't waited for, since the next one will know.
  const token = await Promise.race([
    user.getIdTokenResult().catch(() => undefined),
    new Promise<undefined>((resolve) => setTimeout(resolve, 0)),
  ]);
  return token?.claims.email_verified !== false;
}

/** Asks whether the email is confirmed by now, and if so lets the access rules know. */
async function checkConfirmed(user: User): Promise<boolean> {
  try {
    await user.reload();
    if (!user.emailVerified) return false;
    await user.getIdToken(true);
    return true;
  } catch {
    // There is no signal, or the account is gone, which signs this phone out.
    return false;
  }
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
    case 'bracket':
      return `groups/${record.groupId}/brackets/${record.id}`;
    case 'matchup':
      return `groups/${record.groupId}/matchups/${record.id}`;
    case 'drive':
      return `groups/${record.groupId}/drives/${record.id}`;
    case 'current-teams':
      return `groups/${record.groupId}/currentTeams/${record.id}`;
    case 'invite':
      return `groups/${record.groupId}/invites/${record.id}`;
    case 'guest':
      return `groups/${record.groupId}/guests/${record.id}`;
  }
}
