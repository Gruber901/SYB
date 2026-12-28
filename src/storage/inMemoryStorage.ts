import type { Account, GroupData, GuestRecord, Storage, StoredRecord } from './storage';

type Records = Map<string, StoredRecord>;

/** One person's phone, which can lose its signal. */
export type InMemoryPhone = Storage & {
  loseSignal(): void;
  /** Sends the changes that whoever is signed in made without signal, in order. */
  regainSignal(): void;
};

/** A shared database held in memory. Each `connect` acts as one person's phone. */
export function createInMemoryDatabase() {
  const records: Records = new Map();
  const watchers = new Set<() => void>();
  const accounts = new Map<string, Account & { password: string }>();
  let nextAccount = 1;
  /** The address of each confirmation email sent. */
  const confirmationEmails: string[] = [];
  /** The address of each password reset email sent. */
  const passwordResetEmails: string[] = [];

  /** Follows the link in a confirmation email, as if in another browser. */
  function confirmEmail(email: string) {
    const account = accounts.get(email);
    if (!account) throw new Error(`There is no account for ${email}`);
    accounts.set(email, { ...account, isConfirmed: true });
    reportToAll();
  }

  /** Follows the link in a password reset email, and chooses a new password. */
  function resetPassword(email: string, password: string) {
    const account = accounts.get(email);
    if (!account) throw new Error(`There is no account for ${email}`);
    accounts.set(email, { ...account, password });
  }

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
      const isClaiming = 'memberId' in changes && changes.memberId !== null;
      if (isClaiming && saved.kind === 'player' && saved.memberId !== null) {
        throw refusal(`${saved.name} was taken`);
      }
      return { ...saved, ...changes } as StoredRecord;
    });
    for (const record of changed) records.set(keyOfRecord(record), record);
  }

  /** With an ID, that person is signed in already. Without one, nobody is. */
  function connect(userId?: string): InMemoryPhone {
    let signedInEmail: string | undefined;
    if (userId !== undefined) {
      signedInEmail = `${userId}@example.com`;
      accounts.set(signedInEmail, {
        id: userId,
        email: signedInEmail,
        password: 'password',
        isConfirmed: true,
      });
    }
    const signedIn = () => accounts.get(signedInEmail ?? '');
    const checkSignal = () => {
      if (copy) throw accountError('network-request-failed');
    };
    /** What this phone shows while it has no signal. */
    let copy: Records | undefined;
    /** Changes made without signal, with the ID of whoever made each. */
    let unsent: { userId?: string; send: () => void }[] = [];
    const isOwn = ({ userId }: { userId?: string }) => userId === signedIn()?.id;

    /** Sends the changes of whoever is signed in. Other people's wait for them. */
    function sendOwn() {
      const sending = unsent.filter(isOwn);
      unsent = unsent.filter((change) => !isOwn(change));
      sending.forEach(({ send }) => send());
    }

    const visible = () => copy ?? records;
    const isMember = ({ members }: GroupData) =>
      members.some((member) => member.id === signedIn()?.id && !member.deleted);

    /** Resolves once the database has made the change, like Firestore's writes. */
    async function save(change: (records: Records) => void) {
      if (!copy) {
        change(records);
        reportToAll();
        return;
      }
      change(copy);
      const sent = new Promise<void>((resolve, reject) => {
        const send = () => {
          try {
            change(records);
            resolve();
          } catch (error) {
            reject(error);
          }
        };
        unsent.push({ userId: signedIn()?.id, send });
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
        sendOwn();
        reportToAll();
      },
      watchAccount(onData) {
        let reported: string | undefined;
        return watch(() => {
          const account = signedIn();
          const current = `${account?.email} ${account?.isConfirmed}`;
          if (current === reported) return;
          reported = current;
          onData(
            account && {
              id: account.id,
              email: account.email,
              isConfirmed: account.isConfirmed,
            },
          );
        });
      },
      async createAccount(email, password) {
        checkSignal();
        if (accounts.has(email)) throw accountError('email-already-in-use');
        accounts.set(email, {
          id: `account-${nextAccount++}`,
          email,
          password,
          isConfirmed: false,
        });
        signedInEmail = email;
        reportToAll();
      },
      async signIn(email, password) {
        checkSignal();
        if (accounts.get(email)?.password !== password) {
          throw accountError('invalid-credential');
        }
        signedInEmail = email;
        sendOwn();
        reportToAll();
      },
      async sendPasswordReset(email) {
        checkSignal();
        if (accounts.has(email)) passwordResetEmails.push(email);
      },
      async sendConfirmation() {
        checkSignal();
        confirmationEmails.push(signedIn()!.email);
      },
      async discardAccount() {
        checkSignal();
        accounts.delete(signedIn()!.email);
        signedInEmail = undefined;
        reportToAll();
      },
      async changePassword(current, next) {
        checkSignal();
        const account = signedIn()!;
        if (account.password !== current) throw accountError('invalid-credential');
        accounts.set(account.email, { ...account, password: next });
      },
      async checkPassword(password) {
        checkSignal();
        if (signedIn()!.password !== password) throw accountError('invalid-credential');
      },
      async deleteAccount() {
        checkSignal();
        accounts.delete(signedIn()!.email);
        signedInEmail = undefined;
        reportToAll();
      },
      async signOut() {
        signedInEmail = undefined;
        reportToAll();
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
      async updateNow(updates) {
        if (copy) throw new Error('There is no signal');
        await save((records) => changeAll(records, updates));
      },
      // Changes are reported as they are made.
      async changesShown() {},
      watchUnshared(onData) {
        return watch(() => onData(unsent.some(isOwn)));
      },
      async loadMemberships(userId) {
        checkSignal();
        return [...records.values()].flatMap((member) => {
          if (member.kind !== 'member' || member.id !== userId || member.deleted) return [];
          const { group, players } = readGroup(records, member.groupId)!;
          return { member, group, player: players.find(({ id }) => id === member.playerId)! };
        });
      },
      async loadPlayers(groupId) {
        checkSignal();
        return readGroup(records, groupId)!.players;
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

  return {
    connect,
    confirmEmail,
    confirmationEmails,
    resetPassword,
    passwordResetEmails,
  };
}

/** An error that satisfies `isRefusal`. */
function refusal(message: string) {
  return Object.assign(new Error(message), { code: 'permission-denied' });
}

/** An error that `accountProblemOf` explains. */
function accountError(code: string) {
  return Object.assign(new Error(code), { code: `auth/${code}` });
}

function keyOfRecord(record: StoredRecord) {
  const groupId = record.kind === 'group' ? record.id : record.groupId;
  return keyOf(record.kind, groupId, record.id);
}

function keyOf(kind: StoredRecord['kind'], groupId: string, id: string) {
  return `${kind}/${groupId}/${id}`;
}
