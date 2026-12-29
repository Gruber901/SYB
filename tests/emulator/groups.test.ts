import { deleteApp, type FirebaseApp, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getDocs,
  getFirestore,
  query,
  where,
} from 'firebase/firestore';
import { afterAll, expect, test, vi } from 'vitest';

import {
  createGroupSession,
  type GroupType,
  type GroupView,
  type SessionState,
} from '../../src/session/groupSession';
import { connectToEmulators } from '../../src/storage/emulators';
import { createFirebaseStorage } from '../../src/storage/firebaseStorage';
import type {
  BracketRecord,
  CurrentTeamsRecord,
  DriveRecord,
  GameRecord,
  GroupData,
  MatchupRecord,
  MemberRecord,
  PlayerRecord,
  RecordUpdate,
  Storage,
  StoredRecord,
} from '../../src/storage/storage';

const DOCUMENTS_URL =
  'http://127.0.0.1:8080/v1/projects/sybowl-650fe/databases/(default)/documents';

const apps: FirebaseApp[] = [];
const stops: (() => void)[] = [];

afterAll(async () => {
  stops.splice(0).forEach((stop) => stop());
  await Promise.all(apps.splice(0).map((app) => deleteApp(app)));
});

const AUTH_URL = 'http://127.0.0.1:9099';
const PASSWORD = 'long enough';

const newEmail = () => `${crypto.randomUUID()}@example.com`;

/** A phone where nobody has signed in. */
function connectNewPhone() {
  const app = initializeApp(
    { projectId: 'sybowl-650fe', apiKey: 'emulator' },
    crypto.randomUUID(),
  );
  apps.push(app);
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  connectToEmulators(auth, firestore);
  return {
    storage: createFirebaseStorage(auth, firestore),
    auth,
    firestore,
    /**
     * Asks the database for a document or collection as this phone's person, and
     * returns the HTTP status. Nothing already on the phone can answer instead.
     */
    async statusOfReading(path: string) {
      const token = await auth.currentUser!.getIdToken();
      const response = await fetch(`${DOCUMENTS_URL}/${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.status;
    },
  };
}

/** A phone signed in to a new account whose email is confirmed. */
async function connectPhone() {
  const phone = connectNewPhone();
  const email = newEmail();
  await createConfirmedAccount(email);
  await phone.storage.signIn(email, PASSWORD);
  return phone;
}

async function createConfirmedAccount(email: string) {
  // As the emulator's owner, since confirming it by email takes a few seconds.
  const response = await fetch(
    `${AUTH_URL}/identitytoolkit.googleapis.com/v1/projects/sybowl-650fe/accounts`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD, emailVerified: true }),
    },
  );
  if (!response.ok) throw new Error(await response.text());
}

/** The sign-in ID of the person signed in with this storage. */
function userIdOf(storage: Storage) {
  return new Promise<string>((resolve) => {
    stops.push(storage.watchAccount((account) => account && resolve(account.id)));
  });
}

/** The links in the emails of one kind sent to an address. */
async function emailedLinks(
  email: string,
  requestType: 'VERIFY_EMAIL' | 'PASSWORD_RESET',
): Promise<string[]> {
  const response = await fetch(`${AUTH_URL}/emulator/v1/projects/sybowl-650fe/oobCodes`);
  const { oobCodes } = (await response.json()) as {
    oobCodes: { email: string; requestType: string; oobLink: string }[];
  };
  return oobCodes
    .filter((code) => code.email === email && code.requestType === requestType)
    .map(({ oobLink }) => oobLink);
}

function openSession(storage: Storage, inviteLink?: string) {
  let lastGroupId: string | undefined;
  const session = createGroupSession({
    storage,
    lastGroup: {
      read: () => lastGroupId,
      save: (groupId) => {
        lastGroupId = groupId;
      },
    },
    now: () => new Date('2026-12-25T12:00:00Z'),
    createId: () => crypto.randomUUID(),
    random: () => 0,
    siteUrl: 'https://braket.example',
  });
  if (inviteLink !== undefined) session.openInviteLink(inviteLink);
  stops.push(session.start());
  return session;
}

function until<S extends Exclude<SessionState['status'], 'failed'>>(
  session: ReturnType<typeof openSession>,
  status: S,
) {
  return new Promise<Extract<SessionState, { status: S }>>((resolve, reject) => {
    const check = () => {
      const state = session.getState();
      if (state.status === status) resolve(state as Extract<SessionState, { status: S }>);
      if (state.status === 'failed') reject(new Error('The session failed'));
    };
    stops.push(session.subscribe(check));
    check();
  });
}

async function createGroup(storage: Storage, type: GroupType = 'basic') {
  const session = openSession(storage);
  await until(session, 'no-group');
  await session.createGroup({ type, groupName: 'Sunday Football', playerName: 'Sam' });
  return (await until(session, 'group')).group;
}

function readGroup(storage: Storage, groupId: string) {
  return new Promise<GroupData>((resolve, reject) => {
    stops.push(storage.watchGroup(groupId, resolve, reject));
  });
}

/** Saves a document without the access rules, as the emulator's owner. */
async function saveAsOwner(path: string, data: Record<string, string | number | boolean | null>) {
  const fields = Object.fromEntries(
    Object.entries(data).map(([key, value]) => {
      if (value === null) return [key, { nullValue: null }];
      if (typeof value === 'string') return [key, { stringValue: value }];
      if (typeof value === 'boolean') return [key, { booleanValue: value }];
      return [key, { integerValue: value }];
    }),
  );
  const response = await fetch(`${DOCUMENTS_URL}/${path}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (!response.ok) throw new Error(await response.text());
}

/** The link that a member with this storage shares. */
async function inviteLinkFrom(storage: Storage) {
  const session = openSession(storage);
  await until(session, 'group');
  await session.createInvite();
  return (await untilGroup(session, ({ group }) => !!group.inviteLink)).inviteLink!;
}

/** Joins with a new phone as Alex, a player the group already has. */
async function connectMember(creator: Storage, groupId: string) {
  const { storage, statusOfReading } = await connectPhone();
  const userId = await userIdOf(storage);
  const playerId = `player-of-${userId}`;
  // Like a player saved before hiding and starting totals existed, this one has
  // neither field.
  await saveAsOwner(`groups/${groupId}/players/${playerId}`, {
    kind: 'player',
    id: playerId,
    groupId,
    name: 'Alex',
    memberId: null,
    createdAt: 1,
    updatedAt: 1,
    updatedBy: userId,
    deleted: false,
  });
  const session = openSession(storage, await inviteLinkFrom(creator));
  await until(session, 'invited');
  expect(await session.joinAs(playerId)).toBe(true);
  await until(session, 'group');
  return { storage, statusOfReading, userId, session };
}

function untilGroup(
  session: ReturnType<typeof openSession>,
  matches: (state: Extract<SessionState, { status: 'group' }>) => boolean,
) {
  return new Promise<Extract<SessionState, { status: 'group' }>['group']>((resolve) => {
    const check = () => {
      const state = session.getState();
      if (state.status === 'group' && matches(state)) resolve(state.group);
    };
    stops.push(session.subscribe(check));
    check();
  });
}

test.concurrent('a created group is saved and opens again', async () => {
  const { storage } = await connectPhone();
  const created = await createGroup(storage);

  const reopened = await until(openSession(storage), 'group');

  expect(reopened.group).toEqual(created);
  expect(reopened.group).toMatchObject({
    name: 'Sunday Football',
    players: [{ name: 'Sam', isYou: true, isCreator: true }],
  });
});

test.concurrent('without signal, the app waits rather than showing no group', async () => {
  const { storage, firestore } = await connectPhone();
  await disableNetwork(firestore);

  const session = openSession(storage);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  expect(session.getState().status).toBe('loading');

  await enableNetwork(firestore);
  await until(session, 'no-group');
});

test.concurrent('someone outside the group cannot read it', async () => {
  const creator = await connectPhone();
  const { id } = await createGroup(creator.storage);
  const creatorId = await userIdOf(creator.storage);
  const { storage, firestore } = await connectPhone();
  const refused = { code: 'permission-denied' };
  const group = doc(firestore, 'groups', id);

  await expect(readGroup(storage, id)).rejects.toMatchObject(refused);
  await expect(getDoc(group)).rejects.toMatchObject(refused);
  await expect(getDocs(collection(group, 'players'))).rejects.toMatchObject(refused);
  await expect(getDocs(collection(group, 'members'))).rejects.toMatchObject(refused);
  await expect(
    getDocs(query(collectionGroup(firestore, 'members'), where('id', '==', creatorId))),
  ).rejects.toMatchObject(refused);
  await expect(getDocs(collection(group, 'games'))).rejects.toMatchObject(refused);
  await expect(getDocs(collection(group, 'brackets'))).rejects.toMatchObject(refused);
  await expect(getDocs(collection(group, 'matchups'))).rejects.toMatchObject(refused);
});

test.concurrent('someone outside the group cannot add themselves or change it', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const data = await readGroup(creator, groupId);
  const { storage: outsider } = await connectPhone();
  const outsiderId = await userIdOf(outsider);
  const fields = {
    createdAt: 1,
    updatedAt: 1,
    updatedBy: outsiderId,
    deleted: false,
  };
  const refused = { code: 'permission-denied' };

  await expect(
    outsider.write([
      {
        ...fields,
        kind: 'player',
        id: 'p',
        groupId,
        name: 'Outsider',
        memberId: outsiderId,
        hidden: false,
        startingTotals: { wins: 0, losses: 0, ties: 0 },
      },
      { ...fields, kind: 'member', id: outsiderId, groupId, playerId: 'p' },
    ]),
  ).rejects.toMatchObject(refused);
  await expect(
    outsider.write([
      { ...fields, kind: 'member', id: outsiderId, groupId, playerId: data.players[0].id },
    ]),
  ).rejects.toMatchObject(refused);
  await expect(
    outsider.write([{ ...data.group, name: 'Taken over', updatedBy: outsiderId }]),
  ).rejects.toMatchObject(refused);
  await expect(
    outsider.update(data.group, { name: 'Taken over', updatedAt: 2, updatedBy: outsiderId }),
  ).rejects.toMatchObject(refused);
  await expect(
    outsider.update(data.players[0], { hidden: true, updatedAt: 2, updatedBy: outsiderId }),
  ).rejects.toMatchObject(refused);
});

test.concurrent('changes a member makes to players reach the other phones', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const { group } = await until(member, 'group');
  const alex = group.players.find(({ isYou }) => isYou)!;

  await member.renamePlayer(alex.id, 'Alexa');
  await member.hidePlayer(alex.id);
  await untilGroup(creator, ({ group }) => group.hiddenPlayers[0]?.name === 'Alexa');

  await member.restorePlayer(alex.id);
  await member.addPlayer('Pat');
  const { players } = await untilGroup(creator, ({ group }) => group.players.length === 3);

  await creator.deletePlayer(players.find(({ name }) => name === 'Pat')!.id);
  await untilGroup(member, ({ group }) => group.players.length === 2);
});

test.concurrent('a member can rename the group but only the creator can delete it', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const {
    storage: memberStorage,
    userId,
    session: member,
  } = await connectMember(storage, groupId);
  const refused = { code: 'permission-denied' };

  await member.renameGroup('Saturday Football');
  await untilGroup(creator, ({ group }) => group.name === 'Saturday Football');

  const { group } = await readGroup(memberStorage, groupId);
  const byMember = { updatedAt: 2, updatedBy: userId };
  await expect(
    memberStorage.update(group, { deleted: true, ...byMember }),
  ).rejects.toMatchObject(refused);
  await expect(
    memberStorage.update(group, { creatorId: userId, ...byMember }),
  ).rejects.toMatchObject(refused);

  await creator.deleteGroup();
  await until(member, 'no-group');
});

test.concurrent('a group is created with a known type, which never changes', async () => {
  const { storage } = await connectPhone();
  const userId = await userIdOf(storage);
  const refused = { code: 'permission-denied' };
  const recordsOf = (groupFields: object) => {
    const groupId = crypto.randomUUID();
    const own = newFields(userId);
    return [
      { ...own, kind: 'group', id: groupId, name: 'Mine', creatorId: userId, ...groupFields },
      {
        ...own,
        kind: 'player',
        id: 'p',
        groupId,
        name: 'Sam',
        memberId: userId,
        hidden: false,
        startingTotals: { wins: 0, losses: 0, ties: 0 },
      },
      { ...own, kind: 'member', id: userId, groupId, playerId: 'p' },
    ] as StoredRecord[];
  };

  await expect(storage.write(recordsOf({}))).rejects.toMatchObject(refused);
  await expect(storage.write(recordsOf({ type: 'chess' }))).rejects.toMatchObject(refused);
  for (const [type, other] of [
    ['basic', 'bowl'],
    ['bowl', 'basic'],
    ['kart', 'basic'],
  ]) {
    const records = recordsOf({ type });
    await storage.write(records);
    const changes = { type: other, updatedAt: 2 } as object;
    await expect(storage.update(records[0], changes)).rejects.toMatchObject(refused);
  }
});

test.concurrent('the access rules refuse what a group’s type doesn’t have', async () => {
  const { storage } = await connectPhone();
  const userId = await userIdOf(storage);
  const { id: bowlGroupId } = await createGroup(storage, 'bowl');
  const session = openSession(storage);
  await until(session, 'group');
  const basicId = await createBasicGroup(session);
  const teams = ['sam', 'alex', 'pat', 'kim'].map((id) => ({ id, name: id, playerIds: [id] }));
  const recordsIn = (groupId: string) => {
    const own = { ...newFields(userId), groupId };
    const bracket = { ...own, kind: 'bracket', name: 'Christmas Cup', teams } as const;
    return {
      teams: { ...own, kind: 'current-teams', id: groupId, teams },
      game: gameIn(groupId, userId),
      teamBracket: { ...bracket, id: 'cup' },
      bowl: { ...bracket, id: 'bowl', bowl: { captains: {} } },
    } as Record<'teams' | 'game' | 'teamBracket' | 'bowl', StoredRecord>;
  };
  const refused = { code: 'permission-denied' };

  const basic = recordsIn(basicId);
  await expect(storage.write([basic.bowl])).rejects.toMatchObject(refused);
  for (const record of [basic.teams, basic.game, basic.teamBracket]) {
    await storage.write([record]);
  }
  const bowl = recordsIn(bowlGroupId);
  for (const record of [bowl.teams, bowl.game, bowl.teamBracket]) {
    await expect(storage.write([record])).rejects.toMatchObject(refused);
  }
  await storage.write([bowl.bowl]);
});

test.concurrent('the access rules hold a Mario Kart group to games with one winner', async () => {
  const { storage } = await connectPhone();
  const userId = await userIdOf(storage);
  const { id: groupId } = await createGroup(storage, 'kart');
  const refused = { code: 'permission-denied' };
  const own = { ...newFields(userId), groupId };
  const teams = ['sam', 'alex', 'pat', 'kim'].map((id) => ({ id, name: id, playerIds: [id] }));
  const bracket = { ...own, kind: 'bracket', name: 'Christmas Cup', teams };
  for (const record of [
    { ...own, kind: 'current-teams', id: groupId, teams },
    { ...bracket, id: 'cup' },
    { ...bracket, id: 'bowl', bowl: { captains: {} } },
  ] as StoredRecord[]) {
    await expect(storage.write([record])).rejects.toMatchObject(refused);
  }

  const game = gameIn(groupId, userId);
  const four = { ...game, id: 'four', sides: { a: ['sam'], b: ['alex', 'pat', 'kim'] } };
  await storage.write([game]);
  await storage.write([four]);
  const change = { updatedAt: 2, updatedBy: userId };
  for (const wrong of [
    { sides: { a: ['sam'], b: [] } },
    { sides: { a: ['sam'], b: ['alex', 'pat', 'kim', 'jo'] } },
    { sides: { a: ['sam', 'pat'], b: ['alex'] } },
    { result: 'b' },
    { result: 'tie' },
    { score: { a: 3, b: 1 } },
  ] as Partial<GameRecord>[]) {
    await expect(
      storage.write([{ ...game, id: 'wrong', ...wrong }]),
    ).rejects.toMatchObject(refused);
    await expect(storage.update(game, { ...wrong, ...change })).rejects.toMatchObject(refused);
  }
  await storage.update(game, {
    date: '2026-12-24',
    sides: { a: ['alex'], b: ['sam', 'pat'] },
    ...change,
  });
});

test.concurrent('a deleted group cannot be changed or brought back', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const data = await readGroup(storage, groupId);
  const userId = await userIdOf(storage);
  const session = openSession(storage);
  await until(session, 'group');
  await session.deleteGroup();
  const refused = { code: 'permission-denied' };
  const change = { updatedAt: 2, updatedBy: userId };

  await expect(
    storage.update(data.group, { deleted: false, ...change }),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.update(data.players[0], { name: 'Late', ...change }),
  ).rejects.toMatchObject(refused);
});

test.concurrent('the access rules refuse changes that would break a player', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const { players } = await readGroup(storage, groupId);
  const userId = await userIdOf(storage);
  const change = { updatedAt: 2, updatedBy: userId };
  const refused = { code: 'permission-denied' };

  const broken = [
    { ...change, name: '' },
    { ...change, name: 'x'.repeat(41) },
    { ...change, hidden: 'yes' },
    { ...change, startingTotals: { wins: -1, losses: 0, ties: 0 } },
    { ...change, startingTotals: { wins: 1, losses: 1.5, ties: 0 } },
    { ...change, startingTotals: { wins: 1, losses: 0 } },
    { ...change, startingTotals: { wins: 1, losses: 0, ties: 0, draws: 1 } },
    { ...change, startingTotals: null },
    { ...change, id: 'another' },
    { ...change, name: 'Sam', updatedBy: 'someone-else' },
  ];
  for (const changes of broken) {
    await expect(
      storage.update(players[0], changes as Partial<PlayerRecord>),
    ).rejects.toMatchObject(refused);
  }
});

test.concurrent('starting totals reach the other phones, and protect the player', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const { storage: memberStorage, userId, session: member } = await connectMember(
    storage,
    groupId,
  );
  const patId = await member.addPlayer('Pat');

  // Alex was saved before starting totals existed, and Pat after.
  for (const { id } of (await until(member, 'group')).group.players) {
    await member.setStartingTotals(id, { wins: 3, losses: 1, ties: 0 });
  }

  const { leaderboard } = await untilGroup(
    creator,
    ({ group }) => group.leaderboard.length === 3,
  );
  expect(leaderboard.map(({ player, wins, gamesPlayed }) => [player.name, wins, gamesPlayed]))
    .toEqual([['Alex', 3, 4], ['Pat', 3, 4], ['Sam', 3, 4]]);

  // As from a phone that hasn't heard of the starting totals yet.
  const { players } = await readGroup(memberStorage, groupId);
  const pat = players.find(({ id }) => id === patId)!;
  await expect(
    memberStorage.updateNow([
      { record: pat, changes: { deleted: true, updatedAt: 2, updatedBy: userId } },
    ]),
  ).rejects.toMatchObject({ code: 'permission-denied' });
});

test.concurrent('a friend joins with the current code and both phones update live', async () => {
  const { storage } = await connectPhone();
  await createGroup(storage);
  const creator = openSession(storage);
  const friend = openSession((await connectPhone()).storage, await inviteLinkFrom(storage));
  expect(await until(friend, 'invited')).toMatchObject({
    groupName: 'Sunday Football',
    players: [],
  });

  await friend.join('Alex');

  const joined = await untilGroup(friend, () => true);
  expect(joined.players).toMatchObject([{ name: 'Alex', isYou: true }, { name: 'Sam' }]);
  await untilGroup(creator, ({ group }) => group.players.length === 2);

  await creator.addPlayer('Pat');
  await untilGroup(friend, ({ group }) => group.players.length === 3);
});

test.concurrent('a wrong code is refused', async () => {
  const { storage } = await connectPhone();
  await createGroup(storage);
  const link = await inviteLinkFrom(storage);

  const friend = openSession((await connectPhone()).storage, `${link}x`);

  await until(friend, 'invite-refused');
});

test.concurrent('a group that has never been shared cannot be joined', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);

  const friend = openSession(
    (await connectPhone()).storage,
    `https://braket.example/join/${groupId}/undefined`,
  );

  await until(friend, 'invite-refused');
});

test.concurrent('a guest can read only the group and its players, and only add themselves', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId, players } = await createGroup(creator);
  const code = (await inviteLinkFrom(creator)).split('/').at(-1)!;
  const { storage: guest, firestore } = await connectPhone();
  const guestId = await userIdOf(guest);
  const fields = { createdAt: 1, updatedAt: 1, updatedBy: guestId, deleted: false };
  const player = {
    ...fields,
    kind: 'player',
    groupId,
    name: 'Alex',
    memberId: guestId,
    hidden: false,
    startingTotals: { wins: 0, losses: 0, ties: 0 },
  } as const;
  const member = { ...fields, kind: 'member', id: guestId, groupId } as const;
  const pass = { ...fields, kind: 'guest', id: guestId, groupId, code } as const;
  const refused = { code: 'permission-denied' };
  const group = doc(firestore, 'groups', groupId);

  // Without showing the code first, nothing can be joined.
  await expect(
    guest.write([{ ...member, playerId: players[0].id }]),
  ).rejects.toMatchObject(refused);
  await expect(guest.write([{ ...pass, id: 'another' }])).rejects.toMatchObject(refused);
  await guest.write([pass]);

  for (const name of [
    'members',
    'games',
    'brackets',
    'matchups',
    'currentTeams',
    'invites',
    'guests',
  ]) {
    await expect(getDocs(collection(group, name))).rejects.toMatchObject(refused);
  }
  await expect(guest.write([{ ...player, id: 'p1' }])).rejects.toMatchObject(refused);
  await expect(
    guest.write([
      { ...player, id: 'p1' },
      { ...player, id: 'p2' },
      { ...member, playerId: 'p1' },
    ]),
  ).rejects.toMatchObject(refused);
  await expect(
    guest.write([{ ...member, playerId: 'nobody' }]),
  ).rejects.toMatchObject(refused);
  const { group: groupRecord } = await readGroup(creator, groupId);
  await expect(
    guest.update(groupRecord, { name: 'Taken over', updatedAt: 2, updatedBy: guestId }),
  ).rejects.toMatchObject(refused);
});

test.concurrent('of two people who claim one name at once, only one gets it', async () => {
  const { storage } = await connectPhone();
  await createGroup(storage);
  const creator = openSession(storage);
  await until(creator, 'group');
  const alex = await creator.addPlayer('Alex');
  const link = await inviteLinkFrom(storage);
  const guests = [
    openSession((await connectPhone()).storage, link),
    openSession((await connectPhone()).storage, link),
  ];
  for (const guest of guests) {
    expect((await until(guest, 'invited')).players).toEqual([{ id: alex, name: 'Alex' }]);
  }

  const joined = await Promise.all(guests.map((guest) => guest.joinAs(alex)));

  expect([...joined].sort()).toEqual([false, true]);
  const { group } = await until(guests[joined.indexOf(true)], 'group');
  expect(group.players.find(({ isYou }) => isYou)?.id).toBe(alex);
  const second = guests[joined.indexOf(false)];
  expect(second.getState().status).toBe('invited');
  expect(await second.join('alex')).toMatchObject({ id: alex, isTaken: true });
});

test.concurrent('a name can be claimed only while joining, for oneself, and while it is free', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const session = openSession(creator);
  await until(session, 'group');
  const alexId = await session.addPlayer('Alex');
  const patId = await session.addPlayer('Pat');
  const code = (await inviteLinkFrom(creator)).split('/').at(-1)!;
  const { players } = await readGroup(creator, groupId);
  const creatorId = await userIdOf(creator);
  const sam = players.find(({ memberId }) => memberId === creatorId)!;
  const alex = players.find(({ id }) => id === alexId)!;
  const pat = players.find(({ id }) => id === patId)!;
  const { storage: guest } = await connectPhone();
  const guestId = await userIdOf(guest);
  const pass = { ...newFields(guestId), kind: 'guest', id: guestId, groupId, code } as const;
  await guest.write([pass]);
  const refused = { code: 'permission-denied' };

  const claim = (record: PlayerRecord, changes: Partial<PlayerRecord> = {}) =>
    ({
      record,
      changes: { memberId: guestId, updatedAt: 2, updatedBy: guestId, ...changes },
    }) as const;
  const member = ({ id: playerId }: PlayerRecord): MemberRecord => ({
    ...newFields(guestId),
    kind: 'member',
    id: guestId,
    groupId,
    playerId,
  });
  const refusedJoins: [RecordUpdate[], MemberRecord[]][] = [
    // Sam is taken.
    [[], [member(sam)]],
    [[claim(sam)], [member(sam)]],
    // The two records must be saved together, and agree.
    [[], [member(alex)]],
    [[claim(alex)], []],
    [[claim(alex)], [member(pat)]],
    [[claim(alex), claim(pat)], [member(alex)]],
    [[claim(alex, { memberId: creatorId })], [member(alex)]],
    // Nothing else can change along the way.
    [[claim(alex, { name: 'Taken over' })], [member(alex)]],
    [[claim(alex, { deleted: true })], [member(alex)]],
  ];
  for (const [updates, created] of refusedJoins) {
    await expect(guest.updateTogether(updates, created)).rejects.toMatchObject(refused);
  }

  await guest.updateTogether([claim(alex)], [member(alex)]);

  // A player who is a member can't be deleted.
  await expect(
    creator.update(alex, { deleted: true, updatedAt: 3, updatedBy: creatorId }),
  ).rejects.toMatchObject(refused);
  // Members can't claim any more names, for themselves or anyone else.
  await expect(guest.updateTogether([claim(pat)])).rejects.toMatchObject(refused);
  await expect(guest.updateTogether([claim(sam)])).rejects.toMatchObject(refused);
  await expect(
    guest.write([{ ...pat, ...newFields(guestId), id: 'p', memberId: guestId }]),
  ).rejects.toMatchObject(refused);
});

test.concurrent('a guest loses access when the code changes', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const session = openSession(creator);
  await until(session, 'group');
  const alex = await session.addPlayer('Alex');
  const { storage, firestore } = await connectPhone();
  const guest = openSession(storage, await inviteLinkFrom(creator));
  await until(guest, 'invited');

  await session.resetInvite();

  const refused = { code: 'permission-denied' };
  await expect(guest.joinAs(alex)).rejects.toMatchObject(refused);
  expect(guest.getState().status).toBe('invite-refused');
  // Not the query the session is watching, which could be answered on the phone.
  const sams = query(
    collection(firestore, 'groups', groupId, 'players'),
    where('name', '==', 'Sam'),
  );
  await expect(getDocs(sams)).rejects.toMatchObject(refused);
});

test.concurrent('someone outside the group cannot see or make its invite', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const { storage, firestore } = await connectPhone();
  const userId = await userIdOf(storage);
  const refused = { code: 'permission-denied' };
  const invite = {
    kind: 'invite',
    id: groupId,
    groupId,
    code: crypto.randomUUID(),
    createdAt: 1,
    updatedAt: 1,
    updatedBy: userId,
    deleted: false,
  } as const;

  await expect(storage.write([invite])).rejects.toMatchObject(refused);
  await inviteLinkFrom(creator);
  await expect(
    getDoc(doc(firestore, 'groups', groupId, 'invites', groupId)),
  ).rejects.toMatchObject(refused);
});

test.concurrent('a member resets the invite, and existing members keep access', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const oldLink = await inviteLinkFrom(storage);
  const { session: member } = await connectMember(storage, groupId);

  await member.resetInvite();

  const { inviteLink: newLink } = await untilGroup(
    creator,
    ({ group }) => group.inviteLink !== undefined && group.inviteLink !== oldLink,
  );
  await until(openSession((await connectPhone()).storage, oldLink), 'invite-refused');
  await until(openSession((await connectPhone()).storage, newLink), 'invited');
  await member.addPlayer('Pat');
  await untilGroup(creator, ({ group }) => group.players.some((p) => p.name === 'Pat'));
});

test.concurrent('a removed member can no longer read, change or rejoin the group', async () => {
  const { storage: creatorStorage } = await connectPhone();
  const { id: groupId } = await createGroup(creatorStorage);
  const creator = openSession(creatorStorage);
  const oldLink = await inviteLinkFrom(creatorStorage);
  const { storage, statusOfReading, userId, session } = await connectMember(
    creatorStorage,
    groupId,
  );
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Alex' });
  await untilGroup(session, ({ group }) => group.name === 'Basketball');
  session.openGroup(groupId);
  const data = await readGroup(storage, groupId);
  const alex = data.members.find(({ id }) => id === userId)!.playerId;
  await untilGroup(creator, ({ group }) =>
    group.players.some((p) => p.id === alex && p.canRemoveAccess),
  );
  await vi.waitFor(async () => {
    expect((await readGroup(creatorStorage, groupId)).members).toHaveLength(2);
  });
  const paths = ['', '/players', '/members', '/games', '/invites'].map(
    (path) => `groups/${groupId}${path}`,
  );
  const readAll = () => Promise.all(paths.map(statusOfReading));
  expect(await readAll()).toEqual([200, 200, 200, 200, 200]);

  await creator.removeAccess(alex);

  // Their other group stays, and the player keeps their place in this one.
  const left = await untilGroup(session, ({ groups }) => groups.length === 1);
  expect(left.name).toBe('Basketball');
  await untilGroup(creator, ({ group }) => group.players.some((p) => p.id === alex));

  const refused = { code: 'permission-denied' };
  expect(await readAll()).toEqual([403, 403, 403, 403, 403]);
  const change = { updatedAt: 2, updatedBy: userId };
  const player = data.players.find(({ id }) => id === alex)!;
  const member = data.members.find(({ id }) => id === userId)!;
  await expect(
    storage.update(data.group, { name: 'Taken over', ...change }),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.update(player, { name: 'Taken over', ...change }),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.update(member, { deleted: false, ...change }),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.write([{ ...member, createdAt: 2, ...change }]),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.update(data.invite!, { code: crypto.randomUUID(), ...change }),
  ).rejects.toMatchObject(refused);
  session.openInviteLink(oldLink);
  await until(session, 'invite-refused');

  const { inviteLink } = await untilGroup(creator, ({ group }) => group.inviteLink !== oldLink);
  session.openInviteLink(inviteLink!);
  await until(session, 'invited');
  // Their old member record doesn't let them take the name without joining.
  await expect(
    storage.update(player, { memberId: userId, ...change }),
  ).rejects.toMatchObject(refused);
  expect(await session.joinAs(alex)).toBe(true);
  const back = await untilGroup(session, ({ group }) => group.id === groupId);
  expect(back.players.find(({ isYou }) => isYou)?.id).toBe(alex);
});

test.concurrent('only the creator can remove access, and only while resetting the invite', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const creatorId = await userIdOf(creator);
  const { storage: member, userId } = await connectMember(creator, groupId);
  const { members, players, invite } = await readGroup(member, groupId);
  const creatorRecord = members.find(({ id }) => id === creatorId)!;
  const memberRecord = members.find(({ id }) => id === userId)!;
  const refused = { code: 'permission-denied' };
  const removal = (record: MemberRecord, by: string) =>
    ({ record, changes: { deleted: true, updatedAt: 2, updatedBy: by } }) as const;
  const freeing = ({ playerId }: MemberRecord, by: string) =>
    ({
      record: players.find(({ id }) => id === playerId)!,
      changes: { memberId: null, updatedAt: 2, updatedBy: by },
    }) as const;
  const reset = (code: string, by: string) =>
    ({ record: invite!, changes: { code, updatedAt: 2, updatedBy: by } }) as const;
  const removeAndFree = (record: MemberRecord, by: string) => [
    removal(record, by),
    freeing(record, by),
  ];
  const newCode = crypto.randomUUID();

  const refusedChanges: [Storage, RecordUpdate[]][] = [
    [member, [...removeAndFree(creatorRecord, userId), reset(newCode, userId)]],
    [creator, removeAndFree(memberRecord, creatorId)],
    [creator, [...removeAndFree(memberRecord, creatorId), reset(invite!.code, creatorId)]],
    [creator, [...removeAndFree(creatorRecord, creatorId), reset(newCode, creatorId)]],
    // The name must be freed together with the removal, and not otherwise.
    [creator, [removal(memberRecord, creatorId), reset(newCode, creatorId)]],
    [creator, [freeing(memberRecord, creatorId), reset(newCode, creatorId)]],
    [member, [freeing(memberRecord, userId)]],
    [member, [reset('short', userId)]],
    [
      member,
      [{ record: invite!, changes: { deleted: true, updatedAt: 2, updatedBy: userId } }],
    ],
  ];
  for (const [storage, updates] of refusedChanges) {
    await expect(storage.updateTogether(updates)).rejects.toMatchObject(refused);
  }

  await creator.updateTogether([
    ...removeAndFree(memberRecord, creatorId),
    reset(newCode, creatorId),
  ]);
});

test.concurrent('a member can end only their own membership, and must free their name', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const creatorId = await userIdOf(creator);
  const { storage: member, userId, statusOfReading } = await connectMember(creator, groupId);
  const { userId: otherId } = await connectMember(creator, groupId);
  const { members, players } = await readGroup(member, groupId);
  const refused = { code: 'permission-denied' };
  const leaving = (id: string, by: string, ownChanges = {}): RecordUpdate[] => {
    const record = members.find((each) => each.id === id)!;
    const player = players.find((each) => each.id === record.playerId)!;
    const changes = { updatedAt: 2, updatedBy: by };
    return [
      { record, changes: { ...changes, deleted: true } },
      { record: player, changes: { ...changes, memberId: null, hidden: true, ...ownChanges } },
    ];
  };

  const refusedChanges: [Storage, RecordUpdate[]][] = [
    // The creator's own, and someone else's.
    [creator, leaving(creatorId, creatorId)],
    [member, leaving(creatorId, userId)],
    [member, leaving(otherId, userId)],
    // One without the other.
    [member, leaving(userId, userId).slice(0, 1)],
    [member, leaving(userId, userId).slice(1)],
    // Nothing else can change along the way.
    [member, leaving(userId, userId, { name: 'Gone' })],
    [member, leaving(userId, userId, { deleted: true })],
    [member, leaving(userId, userId, { hidden: 'yes' })],
  ];
  for (const [storage, updates] of refusedChanges) {
    await expect(storage.updateNow(updates)).rejects.toMatchObject(refused);
  }

  await member.updateNow(leaving(userId, userId));
  // They still have the invite link, which shows only the group's name and players.
  expect(await statusOfReading(`groups/${groupId}/games`)).toBe(403);
});

test.concurrent('teams made and changed on one phone reach the other', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const { players } = (await until(member, 'group')).group;
  const [alex, sam] = players.map(({ id }) => id);
  const teamOf = (group: GroupView, playerId: string) =>
    group.currentTeams?.teams.find((team) => team.players.some(({ id }) => id === playerId))
      ?.number;
  const areApart = (group: GroupView) =>
    [teamOf(group, alex), teamOf(group, sam)].sort().join() === '1,2';

  await member.makeTeams([alex, sam], 2);
  const made = await untilGroup(creator, ({ group }) => areApart(group));

  await creator.movePlayer(alex, teamOf(made, sam)!);
  await untilGroup(member, ({ group }) => teamOf(group, alex) === teamOf(group, sam));

  await member.reshuffleTeams();
  await untilGroup(creator, ({ group }) => areApart(group));
});

test.concurrent('someone outside the group cannot see or make its teams', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId, players } = await createGroup(creator);
  const session = openSession(creator);
  await until(session, 'group');
  const patId = await session.addPlayer('Pat');
  await untilGroup(session, ({ group }) => group.players.length === 2);
  await session.makeTeams([players[0].id, patId], 2);
  const { currentTeams } = await readGroup(creator, groupId);
  const { storage, firestore } = await connectPhone();
  const byOutsider = { updatedBy: await userIdOf(storage) };
  const refused = { code: 'permission-denied' };

  await expect(
    getDoc(doc(firestore, 'groups', groupId, 'currentTeams', groupId)),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.write([{ ...currentTeams!, ...byOutsider }]),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.update(currentTeams!, { teams: [], ...byOutsider }),
  ).rejects.toMatchObject(refused);
});

test.concurrent('the access rules refuse teams that would break the group', async () => {
  const { storage } = await connectPhone();
  const { id: groupId, players } = await createGroup(storage);
  const teams: CurrentTeamsRecord = {
    kind: 'current-teams',
    id: groupId,
    groupId,
    teams: [{ playerIds: [players[0].id] }, { playerIds: [] }],
    createdAt: 1,
    updatedAt: 1,
    updatedBy: await userIdOf(storage),
    deleted: false,
  };
  const refused = { code: 'permission-denied' };

  // A group has only one set of current teams.
  await expect(storage.write([{ ...teams, id: 'second' }])).rejects.toMatchObject(refused);
  await expect(
    storage.write([{ ...teams, teams: teams.teams.slice(1) }]),
  ).rejects.toMatchObject(refused);
  await storage.write([teams]);
  for (const changes of [{ teams: [] }, { deleted: true }, { updatedBy: 'someone-else' }]) {
    await expect(storage.update(teams, changes)).rejects.toMatchObject(refused);
  }
});

test.concurrent('a bracket made and changed on one phone reaches the other', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const pat = await member.addPlayer('Pat');
  const { players } = await untilGroup(member, ({ group }) =>
    group.players.some(({ id }) => id === pat),
  );
  const orderIn = (group: GroupView) => group.brackets[0]?.teams.map(({ id }) => id).join();

  const id = await member.createBracket({
    name: 'Christmas Cup',
    teams: players.map((player) => ({ name: player.name, playerIds: [player.id] })),
  });
  const { brackets } = await untilGroup(creator, ({ group }) => group.brackets.length === 1);
  const [first, second, third] = brackets[0].teams.map((team) => team.id);
  expect(brackets).toMatchObject([{ id, name: 'Christmas Cup' }]);

  await creator.swapBracketTeams(id, first, third);
  await untilGroup(member, ({ group }) => orderIn(group) === [third, second, first].join());
});

test.concurrent('the access rules refuse brackets that would break the group', async () => {
  const { storage } = await connectPhone();
  const { id: groupId, players } = await createGroup(storage);
  const team = (number: number) => ({
    id: `team-${number}`,
    name: `Team ${number}`,
    playerIds: [players[0].id],
  });
  const listTeams = (count: number) =>
    Array.from({ length: count }, (_, index) => team(index + 1));
  const bracket: BracketRecord = {
    kind: 'bracket',
    id: crypto.randomUUID(),
    groupId,
    name: 'Christmas Cup',
    teams: listTeams(4),
    createdAt: 1,
    updatedAt: 1,
    updatedBy: await userIdOf(storage),
    deleted: false,
  };
  const outsider = (await connectPhone()).storage;
  const byOutsider = { updatedBy: await userIdOf(outsider) };
  const refused = { code: 'permission-denied' };

  for (const spoiled of [
    { teams: listTeams(2) },
    { teams: listTeams(17) },
    { name: '' },
    { groupId: 'another-group-id' },
  ]) {
    const record = { ...bracket, ...spoiled };
    await expect(storage.write([record])).rejects.toMatchObject(refused);
  }
  await expect(outsider.write([{ ...bracket, ...byOutsider }])).rejects.toMatchObject(refused);
  await storage.write([bracket]);
  for (const changes of [
    { teams: listTeams(3) },
    { deleted: 'yes' },
    { updatedBy: 'someone-else' },
  ] as Partial<BracketRecord>[]) {
    await expect(storage.update(bracket, changes)).rejects.toMatchObject(refused);
  }
  await expect(
    outsider.update(bracket, { teams: listTeams(4), ...byOutsider }),
  ).rejects.toMatchObject(refused);
  await storage.update(bracket, { teams: listTeams(4).reverse() });
});

/** Creates a basic group beside the bowl group that is open, and returns its ID. */
async function createBasicGroup(session: ReturnType<typeof openSession>) {
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Sam' });
  return (await untilGroup(session, ({ group }) => group.name === 'Basketball')).id;
}

/** Adds players until the group has 4, and starts a bowl with them. */
async function startBowl(session: ReturnType<typeof openSession>) {
  for (let count = groupIn(session).players.length; count < 4; count++) {
    await session.addPlayer(`Player ${count + 1}`);
  }
  const playerIds = groupIn(session).players.map(({ id }) => id);
  return session.createBowl({ name: 'Christmas Bowl', playerIds });
}

test.concurrent('sides picked on one phone reach the other, which can change them', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage, 'bowl');
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  await untilGroup(member, ({ group }) => group.players.length > 1);
  const id = await startBowl(member);
  const position = { round: 0, slot: 0 };
  const matchupOf = (group: GroupView) => group.brackets[0]?.rounds[0][0].matchup;
  const offenseOf = (group: GroupView) => matchupOf(group)?.sides?.offense[0].id;
  const before = await untilGroup(creator, ({ group }) => matchupOf(group) !== undefined);
  const { available, captain } = matchupOf(before)!;
  expect(captain).toBe(matchupOf(groupIn(member))!.captain);

  await member.pickOffense(id, position, [available[0].id]);
  await untilGroup(creator, ({ group }) => offenseOf(group) === available[0].id);
  await creator.pickOffense(id, position, [available[1].id]);
  await untilGroup(member, ({ group }) => offenseOf(group) === available[1].id);
  const first = captain === 'a' ? 'b' : 'a';
  await member.setFirstDrive(id, position, first);
  const nextOf = (group: GroupView) => matchupOf(group)?.next;
  await untilGroup(creator, ({ group }) => nextOf(group)?.side === first);
  // Level after two each, it goes to overtime. The last try ends it, with its game.
  const touchdowns = [false, false, false, false, true, true, true, false];
  for (const [order, isTouchdown] of touchdowns.entries()) {
    const recorder = order % 2 === 0 ? member : creator;
    await untilGroup(recorder, ({ group }) => nextOf(group)?.order === order);
    await recorder.recordDrive(id, position, order, {
      isTouchdown,
      ...(isTouchdown && { caughtBy: available[1].id }),
    });
  }

  const after = await untilGroup(member, ({ group }) => group.games.length === 1);
  expect(after.games[0].result).toBe(first);
  await untilGroup(creator, ({ group }) => group.games.length === 1);
  // Correcting regulation settles it before overtime, and undoing that reopens it.
  const scored = { isTouchdown: true, caughtBy: available[1].id };
  const settled = member.checkDriveChange(id, position, 1, scored);
  expect(settled.removedTries).toBe(4);
  await member.changeDrive(id, position, 1, scored, settled);
  await untilGroup(creator, ({ group }) => matchupOf(group)?.drives.length === 4);
  expect(groupIn(creator).games[0].result).toBe(captain);
  await creator.changeDrive(id, position, 1, { isTouchdown: false });
  await untilGroup(member, ({ group }) => nextOf(group)?.order === 4);
  expect(groupIn(member).games).toEqual([]);
  // Settled again, its result is recorded over the deleted one.
  await member.changeDrive(id, position, 0, scored);
  await untilGroup(creator, ({ group }) => group.games[0]?.result === first);
  // Deleted and restored, the drives go with the result.
  await member.deleteGame(after.games[0].id);
  await untilGroup(creator, ({ group }) => nextOf(group)?.order === 0);
  await member.restoreGame(after.games[0].id);
  await untilGroup(creator, ({ group }) => matchupOf(group)?.drives.length === 4);
  await untilGroup(creator, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  await untilGroup(member, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(member.getState()).toMatchObject({ wasChangeRefused: false });
});

test.concurrent('the access rules refuse bowls and sides that would break the group', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage, 'bowl');
  const session = openSession(storage);
  await until(session, 'group');
  const id = await startBowl(session);
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  const data = await readGroup(storage, groupId);
  const [bowl] = data.brackets;
  const basicId = await createBasicGroup(session);
  const teamBracket: BracketRecord = { ...bowl, id: crypto.randomUUID(), groupId: basicId };
  delete teamBracket.bowl;
  await storage.write([teamBracket]);
  const refused = { code: 'permission-denied' };

  for (const spoiled of [
    { teams: bowl.teams.slice(1) },
    { bowl: { captains: 'a' } },
    { bowl: { ...bowl.bowl!, more: 1 } },
  ]) {
    const record = { ...bowl, id: crypto.randomUUID(), ...spoiled } as BracketRecord;
    await expect(storage.write([record])).rejects.toMatchObject(refused);
  }
  await expect(
    storage.update(bowl, { bowl: { captains: {} } }),
  ).rejects.toMatchObject(refused);

  const [one, two, three, four] = data.players.map((player) => player.id).sort();
  const matchup: MatchupRecord = {
    ...newFields(await userIdOf(storage)),
    kind: 'matchup',
    id: `${id}-${one}-${two}`,
    groupId,
    bracketId: id,
    quarterbackIds: [one, two],
    sides: { offense: [three], defense: [four] },
  };
  for (const spoiled of [
    { id: `${id}-${one}-${three}` },
    { groupId: 'another-group-id' },
    {
      id: `${teamBracket.id}-${one}-${two}`,
      groupId: basicId,
      bracketId: teamBracket.id,
    },
    { id: `no-bowl-${one}-${two}`, bracketId: 'no-bowl' },
    // In the other order, the two could have a second record.
    { id: `${id}-${two}-${one}`, quarterbackIds: [two, one] },
    { id: `${id}-${one}-${one}`, quarterbackIds: [one, one] },
    { id: `${id}-${one}`, quarterbackIds: [one] },
    { sides: { offense: [], defense: [three] } },
    { sides: { offense: [three], defense: [three] } },
    { sides: { offense: [one], defense: [four] } },
    { sides: { offense: [three], defense: [four, 'five'] } },
    { sides: { offense: [three, 'five', 'six'], defense: [four] } },
  ]) {
    const record = { ...matchup, ...spoiled } as MatchupRecord;
    await expect(storage.write([record])).rejects.toMatchObject(refused);
  }
  const outsider = (await connectPhone()).storage;
  const byOutsider = { updatedBy: await userIdOf(outsider) };
  await expect(
    outsider.write([{ ...matchup, ...byOutsider }]),
  ).rejects.toMatchObject(refused);

  await storage.write([matchup]);
  // Once others have left the bowl, one player can be left over, or none.
  await storage.write([{ ...matchup, sides: { offense: [three], defense: [] } }]);
  await storage.write([{ ...matchup, sides: { offense: [], defense: [] } }]);
  await storage.write([
    { ...matchup, sides: { offense: [three, 'five'], defense: [four] } },
  ]);

  await expect(
    storage.update(matchup, { firstQuarterbackId: three }),
  ).rejects.toMatchObject(refused);
  await storage.update(matchup, { firstQuarterbackId: two });

  const drive = (order: number, changes: Partial<DriveRecord> = {}): DriveRecord => ({
    ...newFields(matchup.updatedBy),
    kind: 'drive',
    id: `${matchup.id}-${order}`,
    groupId,
    matchupId: matchup.id,
    order,
    quarterbackId: order % 2 === 0 ? two : one,
    isTouchdown: true,
    caughtBy: three,
    ...changes,
  });
  for (const spoiled of [
    drive(0, { id: `${matchup.id}-1` }),
    drive(0, { groupId: 'another-group-id' }),
    drive(0, { quarterbackId: three }),
    // On defense, and without a touchdown.
    drive(0, { caughtBy: four }),
    drive(0, { isTouchdown: false }),
    drive(0, { id: 'no-matchup-0', matchupId: 'no-matchup' }),
    // The one before it isn't recorded.
    drive(1),
  ]) {
    await expect(storage.write([spoiled])).rejects.toMatchObject(refused);
  }
  await expect(outsider.write([drive(0, byOutsider)])).rejects.toMatchObject(refused);
  await storage.write([drive(0)]);
  await storage.write([drive(0, { isTouchdown: false, caughtBy: null })]);

  // From here the sides and who goes first are settled, and drives alternate.
  for (const refusedWrite of [
    () => storage.write([matchup]),
    () => storage.update(matchup, { firstQuarterbackId: one }),
    () => storage.write([drive(0, { quarterbackId: one })]),
    () => storage.write([drive(1, { quarterbackId: two })]),
  ]) {
    await expect(refusedWrite()).rejects.toMatchObject(refused);
  }
  await storage.write([drive(1), drive(2), drive(3, { caughtBy: null })]);
  // Overtime tries are drives too, for as many rounds as it takes.
  for (const spoiled of [
    drive(5),
    drive(4, { quarterbackId: one }),
    drive(4, { caughtBy: four }),
  ]) {
    await expect(storage.write([spoiled])).rejects.toMatchObject(refused);
  }
  for (const order of [4, 5, 6, 7]) await storage.write([drive(order)]);

  // Correcting one changes only how it ended.
  for (const changes of [
    { caughtBy: four },
    { isTouchdown: false },
    { isTouchdown: 'yes' },
    { quarterbackId: one },
  ] as Partial<DriveRecord>[]) {
    await expect(storage.update(drive(2), changes)).rejects.toMatchObject(refused);
  }
  await expect(
    outsider.update(drive(2), { caughtBy: null, ...byOutsider }),
  ).rejects.toMatchObject(refused);
  await storage.update(drive(2), { isTouchdown: false, caughtBy: null });

  // Once the drives are deleted, it can be played again from the start.
  await storage.updateTogether(
    [0, 1, 2, 3, 4, 5, 6, 7].map((order) => ({
      record: drive(order),
      changes: { deleted: true },
    })),
  );
  await storage.write([matchup]);
  await expect(
    storage.update(drive(0), { isTouchdown: true, caughtBy: three }),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.write([drive(1, { isTouchdown: false, caughtBy: null })]),
  ).rejects.toMatchObject(refused);
  // A phone that didn't know ends it with the drive it saw last.
  const later = matchup.createdAt + 1;
  await expect(
    storage.write([drive(2, { createdAt: later, updatedAt: later })]),
  ).rejects.toMatchObject(refused);
  await storage.write([drive(0, { quarterbackId: one })]);
});

test.concurrent('someone who leaves a bowl is added after those who left before', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage, 'bowl');
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  await untilGroup(member, ({ group }) => group.players.length > 1);
  const id = await startBowl(member);
  const teamsOf = (group: GroupView) => group.brackets[0]?.teams ?? [];
  await untilGroup(creator, ({ group }) => teamsOf(group).length === 4);
  const [one, two, three] = teamsOf(groupIn(creator)).map(({ players }) => players[0].id);
  const leftCount = (group: GroupView) => teamsOf(group).filter((t) => t.hasLeft).length;
  await creator.leaveBowl(id, one);
  await untilGroup(member, ({ group }) => leftCount(group) === 1);
  await member.leaveBowl(id, two);
  await untilGroup(creator, ({ group }) => leftCount(group) === 2);
  await untilGroup(member, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(member.getState()).toMatchObject({ wasChangeRefused: false });

  const [bowl] = (await readGroup(storage, groupId)).brackets;
  const [first, second] = bowl.departures!;
  const third = { playerId: three, date: '2026-12-25' };
  const byCreator = { updatedBy: await userIdOf(storage) };
  const basicId = await createBasicGroup(creator);
  const teamBracket: BracketRecord = { ...bowl, id: crypto.randomUUID(), groupId: basicId };
  delete teamBracket.bowl;
  delete teamBracket.departures;
  await storage.write([{ ...teamBracket, ...byCreator, updatedAt: teamBracket.createdAt }]);
  const refused = { code: 'permission-denied' };
  for (const departures of [
    // A phone that didn't know of someone who left can't bring them back.
    [first],
    [first, third],
    [second, first, third],
    [first, second, { ...third, date: 'today' }],
    [first, second, { ...third, more: 1 }],
    [first, second, third, third],
  ]) {
    await expect(
      storage.update(bowl, { ...byCreator, departures }),
    ).rejects.toMatchObject(refused);
  }
  await expect(
    storage.update(teamBracket, { ...byCreator, departures: [third] }),
  ).rejects.toMatchObject(refused);
  // Another phone marked the same person.
  await storage.update(bowl, { ...byCreator, departures: [first, second] });
  await storage.update(bowl, { ...byCreator, departures: [first, second, third] });
});

test.concurrent('two phones recording the same match end with one game', async () => {
  const { storage, firestore } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const pat = await member.addPlayer('Pat');
  const { players } = await untilGroup(member, ({ group }) =>
    group.players.some(({ id }) => id === pat),
  );
  const id = await member.createBracket({
    name: 'Christmas Cup',
    teams: players.map((player) => ({ name: player.name, playerIds: [player.id] })),
  });
  await untilGroup(creator, ({ group }) => group.brackets.length === 1);
  const semifinal = { round: 0, slot: 1 };
  const final = { round: 1, slot: 0 };

  // Without signal, the creator doesn't see that the member recorded it first.
  await disableNetwork(firestore);
  await creator.recordMatch(id, semifinal, { winner: 'b', score: { a: 7, b: 7 } });
  await member.recordMatch(id, semifinal, { winner: 'a' });
  await untilGroup(member, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  await enableNetwork(firestore);

  const { games } = await untilGroup(member, ({ group }) => group.games[0]?.result === 'b');
  expect(games).toMatchObject([{ score: { a: 7, b: 7 } }]);
  await untilGroup(creator, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(creator.getState()).toMatchObject({ wasChangeRefused: false });

  // A deleted result can be recorded again.
  await member.deleteGame(games[0].id);
  await untilGroup(creator, ({ group }) => group.games.length === 0);
  await creator.recordMatch(id, semifinal, { winner: 'a' });
  await untilGroup(member, ({ group }) => group.games.length === 1);
  await member.recordMatch(id, final, { winner: 'a' });
  const { finishedBrackets } = await untilGroup(
    creator,
    ({ group }) => group.finishedBrackets.length === 1,
  );
  expect(finishedBrackets[0].champion).toEqual(finishedBrackets[0].teams[0]);

  // Correcting who won the semifinal clears the final along with it.
  await creator.recordMatch(id, semifinal, { winner: 'b' }, [final]);
  const { deletedGames, brackets } = await untilGroup(
    member,
    ({ group }) => group.deletedGames.length === 1,
  );
  expect(deletedGames).toMatchObject([{ bracketMatch: final }]);
  expect(brackets[0].rounds[0][1].game?.result).toBe('b');
  expect(brackets[0].champion).toBeUndefined();
  await untilGroup(creator, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(creator.getState()).toMatchObject({ wasChangeRefused: false });
});

test.concurrent('a late correction can’t clear a match that was played again', async () => {
  const { storage, firestore } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const pat = await member.addPlayer('Pat');
  const { players } = await untilGroup(member, ({ group }) =>
    group.players.some(({ id }) => id === pat),
  );
  const id = await member.createBracket({
    name: 'Christmas Cup',
    teams: players.map((player) => ({ name: player.name, playerIds: [player.id] })),
  });
  const semifinal = { round: 0, slot: 1 };
  const final = { round: 1, slot: 0 };
  await member.recordMatch(id, semifinal, { winner: 'a' });
  await member.recordMatch(id, final, { winner: 'a' });
  await untilGroup(creator, ({ group }) => group.finishedBrackets.length === 1);

  // Without signal, the creator doesn't see that the member corrects it first, and
  // that the final is played again.
  await disableNetwork(firestore);
  await creator.recordMatch(id, semifinal, { winner: 'b' }, [final]);
  await member.recordMatch(id, semifinal, { winner: 'b' }, [final]);
  await member.recordMatch(id, final, { winner: 'b' });
  await untilGroup(member, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  await enableNetwork(firestore);

  // The creator is told that the correction was refused, and sees the new final.
  await untilGroup(creator, ({ wasChangeRefused }) => wasChangeRefused);
  const { finishedBrackets } = await untilGroup(
    creator,
    ({ group }) => group.finishedBrackets[0]?.rounds[1][0].game?.result === 'b',
  );
  expect(finishedBrackets[0].rounds[0][1].game?.result).toBe('b');
});

test.concurrent('one member deletes a bracket and another restores it with its games', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const pat = await member.addPlayer('Pat');
  const { players } = await untilGroup(member, ({ group }) =>
    group.players.some(({ id }) => id === pat),
  );
  const id = await member.createBracket({
    name: 'Christmas Cup',
    teams: players.map((player) => ({ name: player.name, playerIds: [player.id] })),
  });
  const semifinal = { round: 0, slot: 1 };
  const final = { round: 1, slot: 0 };
  await member.recordMatch(id, semifinal, { winner: 'a' });
  await member.recordMatch(id, final, { winner: 'a' });
  await untilGroup(creator, ({ group }) => group.finishedBrackets.length === 1);

  await creator.deleteBracket(id);
  const deleted = await untilGroup(member, ({ group }) => group.brackets.length === 0);
  expect(deleted).toMatchObject({ games: [], leaderboard: [], deletedGames: [] });
  expect(deleted.deletedBrackets).toMatchObject([{ name: 'Christmas Cup', gameCount: 2 }]);

  await member.restoreBracket(id);
  const { games } = await untilGroup(creator, ({ group }) => group.brackets.length === 1);
  expect(games).toHaveLength(2);

  // Deleting the semifinal takes the final with it.
  const first = games.find(({ laterMatches }) => laterMatches.length > 0)!;
  await creator.deleteGame(first.id, [final]);
  await untilGroup(member, ({ group }) => group.deletedGames.length === 2);
  await member.restoreGame(first.id);
  await untilGroup(creator, ({ group }) => group.games.length === 1);
  for (const session of [creator, member]) {
    await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
    expect(session.getState()).toMatchObject({ wasChangeRefused: false });
  }
});

test.concurrent('a deleted bracket can only be restored, or deleted again', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const teams = ['sam', 'alex', 'pat'].map((id) => ({ id, name: id, playerIds: [id] }));
  const bracket: BracketRecord = {
    ...newFields(await userIdOf(storage)),
    kind: 'bracket',
    id: crypto.randomUUID(),
    groupId,
    name: 'Christmas Cup',
    teams,
  };
  const refused = { code: 'permission-denied' };
  await storage.write([bracket]);
  const reordered = { teams: [...teams].reverse() };
  await expect(
    storage.update(bracket, { deleted: true, ...reordered }),
  ).rejects.toMatchObject(refused);
  await storage.update(bracket, { deleted: true });

  await expect(storage.update(bracket, reordered)).rejects.toMatchObject(refused);
  await expect(
    storage.update(bracket, { deleted: false, ...reordered }),
  ).rejects.toMatchObject(refused);
  const { storage: outsider } = await connectPhone();
  const updatedBy = await userIdOf(outsider);
  await expect(
    outsider.update(bracket, { deleted: false, updatedBy }),
  ).rejects.toMatchObject(refused);

  await storage.update(bracket, { deleted: true });
  await storage.update(bracket, { deleted: false });
});

test.concurrent('the access rules refuse match games that would break a bracket', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const userId = await userIdOf(storage);
  const bracketId = crypto.randomUUID();
  const team = (id: string) => ({ id, name: id, playerIds: [id] });
  await storage.write([
    {
      ...newFields(userId),
      kind: 'bracket',
      id: bracketId,
      groupId,
      name: 'Christmas Cup',
      teams: ['sam', 'alex', 'pat'].map(team),
    },
  ]);
  const game: GameRecord = {
    ...gameIn(groupId, userId),
    id: `${bracketId}-0-1`,
    bracketMatch: { bracketId, round: 0, slot: 1 },
  };
  const refused = { code: 'permission-denied' };

  const broken = [
    { id: 'game-1' },
    { id: `${bracketId}-0-0` },
    { id: 'none-0-1', bracketMatch: { bracketId: 'none', round: 0, slot: 1 } },
    { result: 'tie' },
    { result: 'tie', score: { a: 7, b: 7 } },
    { result: 'a', score: { a: 3, b: 7 } },
  ] as Partial<GameRecord>[];
  for (const changes of broken) {
    await expect(
      storage.write([{ ...game, ...changes }]),
      JSON.stringify(changes),
    ).rejects.toMatchObject(refused);
  }
  await storage.write([{ ...game, result: 'b', score: { a: 7, b: 7 } }]);
  await expect(storage.update(game, { result: 'tie' })).rejects.toMatchObject(refused);
  await expect(
    storage.update(game, { bracketMatch: { bracketId, round: 0, slot: 0 } }),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.write([{ ...gameIn(groupId, userId), id: game.id }]),
  ).rejects.toMatchObject(refused);

  // Only a match's game can be recorded over, since its ID follows from the match.
  const other = gameIn(groupId, userId);
  await storage.write([other]);
  await expect(
    storage.write([{ ...other, result: 'b', createdAt: 2, updatedAt: 2 }]),
  ).rejects.toMatchObject(refused);
  await storage.write([{ ...game, createdAt: 2, updatedAt: 2 }]);
});

test.concurrent('members record and edit games, and each sees the other’s live', async () => {
  const { storage } = await connectPhone();
  const { id: groupId, players } = await createGroup(storage);
  const sam = players[0].id;
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const alex = await member.addPlayer('Alex');
  await untilGroup(member, ({ group }) => group.players.some(({ id }) => id === alex));

  await member.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: 'a',
  });
  const { games } = await untilGroup(creator, ({ group }) => group.games.length === 1);
  expect(games).toMatchObject([
    { date: '2026-12-25', sides: { a: [{ id: sam }], b: [{ id: alex }] }, result: 'a' },
  ]);

  await creator.editGame(games[0].id, {
    date: '2026-12-24',
    sides: { a: [alex], b: [sam] },
    outcome: { a: 7, b: 7 },
  });
  const edited = await untilGroup(member, ({ group }) => group.games[0].result === 'tie');
  expect(edited.games).toMatchObject([
    {
      date: '2026-12-24',
      sides: { a: [{ id: alex }], b: [{ id: sam }] },
      score: { a: 7, b: 7 },
      lastChangedBy: { id: sam },
    },
  ]);

  await member.editGame(games[0].id, { sides: { a: [alex], b: [sam] }, outcome: 'b' });
  await untilGroup(creator, ({ group }) => group.games[0].result === 'b');
});

test.concurrent('one member deletes a game and another restores it unchanged', async () => {
  const { storage } = await connectPhone();
  const { id: groupId, players } = await createGroup(storage);
  const creator = openSession(storage);
  const { session: member } = await connectMember(storage, groupId);
  const alex = await member.addPlayer('Alex');
  await untilGroup(member, ({ group }) => group.players.some(({ id }) => id === alex));
  await member.recordGame({
    date: '2026-12-20',
    sides: { a: [players[0].id], b: [alex] },
    outcome: { a: 7, b: 3 },
  });
  const { games } = await untilGroup(creator, ({ group }) => group.games.length === 1);

  await creator.deleteGame(games[0].id);
  const deleted = await untilGroup(member, ({ group }) => group.deletedGames.length === 1);
  expect(deleted.games).toEqual([]);

  await member.restoreGame(games[0].id);
  const restored = await untilGroup(creator, ({ group }) => group.games.length === 1);
  expect(restored).toMatchObject({
    games: [
      {
        date: '2026-12-20',
        sides: { a: [{ id: players[0].id }], b: [{ id: alex }] },
        result: 'a',
        score: { a: 7, b: 3 },
      },
    ],
    deletedGames: [],
  });
});

test.concurrent('a deleted game can only be restored, or deleted again', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const game = gameIn(groupId, await userIdOf(storage));
  const refused = { code: 'permission-denied' };
  await expect(storage.write([{ ...game, deleted: true }])).rejects.toMatchObject(refused);
  await storage.write([game]);
  await storage.update(game, { deleted: true });

  await expect(storage.update(game, { date: '2026-12-24' })).rejects.toMatchObject(refused);
  await expect(
    storage.update(game, { deleted: false, date: '2026-12-24' }),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.update(game, { deleted: false, updatedBy: 'someone-else' }),
  ).rejects.toMatchObject(refused);
  const { storage: outsider } = await connectPhone();
  const updatedBy = await userIdOf(outsider);
  await expect(
    outsider.update(game, { deleted: false, updatedBy }),
  ).rejects.toMatchObject(refused);

  await storage.update(game, { deleted: true });
  await storage.update(game, { deleted: false });
});

test.concurrent('someone outside the group cannot see or record its games', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const game = gameIn(groupId, await userIdOf(creator));
  await creator.write([game]);
  const { storage, firestore } = await connectPhone();
  const byOutsider = { updatedBy: await userIdOf(storage) };
  const refused = { code: 'permission-denied' };

  await expect(
    getDoc(doc(firestore, 'groups', groupId, 'games', game.id)),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.write([{ ...game, ...byOutsider, id: 'game-2' }]),
  ).rejects.toMatchObject(refused);
  await expect(
    storage.update(game, { date: '2026-12-24', ...byOutsider }),
  ).rejects.toMatchObject(refused);
});

test.concurrent('the access rules refuse games that would break the group', async () => {
  const { storage } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const game = gameIn(groupId, await userIdOf(storage));
  await storage.write([game]);

  const broken = [
    { date: 'yesterday' },
    { sides: { a: ['sam'], b: ['sam'] } },
    { sides: { a: ['sam', 'sam'], b: ['alex'] } },
    { sides: { a: ['sam'], b: [] } },
    { sides: { a: ['sam'], b: ['alex'], c: ['pat'] } },
    { result: 'c' },
    { result: 'b', score: { a: 2, b: 1 } },
    { result: 'a' as const, score: { a: 0, b: -1 } },
    { result: 'a' as const, score: { a: 1.5, b: 1 } },
    { score: { a: 2 } },
    { deleted: 'yes' },
    { deleted: true, date: '2026-12-24' },
    { groupId: 'another' },
    { updatedBy: 'someone-else' },
  ] as Partial<GameRecord>[];
  for (const changes of broken) {
    const refused = { code: 'permission-denied' };
    await expect(storage.update(game, changes), JSON.stringify(changes)).rejects.toMatchObject(
      refused,
    );
    await expect(
      storage.write([{ ...game, ...changes, id: 'game-2' }]),
      JSON.stringify(changes),
    ).rejects.toMatchObject(refused);
  }
});

test.concurrent('changes made without signal are shared after reconnecting', async () => {
  const { storage, firestore } = await connectPhone();
  const { id: groupId, players } = await createGroup(storage);
  const friend = await connectMember(storage, groupId);
  const session = openSession(storage);
  await untilGroup(session, ({ group }) => group.players.length === 2);
  const [alex, sam] = ['Alex', 'Sam'].map(
    (name) => groupIn(session).players.find((player) => player.name === name)!.id,
  );
  expect(sam).toBe(players[0].id);
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  await disableNetwork(firestore);

  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: 'a',
  });
  expect(groupIn(session).games).toHaveLength(1);
  await session.editGame(groupIn(session).games[0].id, {
    sides: { a: [sam], b: [alex] },
    outcome: { a: 3, b: 7 },
  });
  await session.renamePlayer(alex, 'Alexander');
  expect(groupIn(session)).toMatchObject({
    players: [{ name: 'Alexander' }, { name: 'Sam' }],
    games: [{ result: 'b', score: { a: 3, b: 7 } }],
  });
  await untilGroup(session, ({ hasUnsharedChanges }) => hasUnsharedChanges);

  // The same player is renamed meanwhile, but this change arrives first.
  await friend.session.renamePlayer(alex, 'Alexandra');
  await untilGroup(friend.session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(groupIn(friend.session).games).toEqual([]);

  await enableNetwork(firestore);
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  for (const each of [session, friend.session]) {
    const shared = await untilGroup(
      each,
      ({ group }) => group.games.length === 1 && group.players[0].name === 'Alexander',
    );
    expect(shared.games).toMatchObject([{ result: 'b', score: { a: 3, b: 7 } }]);
  }
});

test.concurrent('a change refused after reconnecting is undone, and the app says so', async () => {
  const { storage, firestore } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const friend = await connectMember(storage, groupId);
  const session = openSession(storage);
  await until(session, 'group');
  const jo = await session.addPlayer('Jo');
  await untilGroup(friend.session, ({ group }) => group.players.length === 3);
  await disableNetwork(firestore);
  await session.renamePlayer(jo, 'Joanna');
  await friend.session.deletePlayer(jo);

  await enableNetwork(firestore);

  await untilGroup(session, ({ wasChangeRefused }) => wasChangeRefused);
  const { players } = await untilGroup(session, ({ group }) => group.players.length === 2);
  expect(players).toMatchObject([{ name: 'Alex' }, { name: 'Sam' }]);
});

test.concurrent('without signal, a group that was never loaded isn’t shown half empty', async () => {
  const { storage, firestore } = await connectPhone();
  const football = await createGroup(storage);
  const basketball = await createGroup((await connectPhone()).storage);
  const userId = await userIdOf(storage);
  await saveAsOwner(`groups/${basketball.id}/members/${userId}`, {
    kind: 'member',
    id: userId,
    groupId: basketball.id,
    playerId: basketball.players[0].id,
    createdAt: 1,
    updatedAt: 1,
    updatedBy: userId,
    deleted: false,
  });
  const session = openSession(storage);
  await untilGroup(session, ({ groups }) => groups.length === 2);
  expect(groupIn(session).id).toBe(football.id);
  await disableNetwork(firestore);

  session.openGroup(basketball.id);
  await new Promise((resolve) => setTimeout(resolve, 1000));

  expect(session.getState()).toMatchObject({
    status: 'loading',
    otherGroups: [{ id: football.id }],
  });
  session.openGroup(football.id);
  await untilGroup(session, ({ group }) => group.id === football.id);
});

function groupIn(session: ReturnType<typeof openSession>): GroupView {
  const state = session.getState();
  if (state.status !== 'group') throw new Error(`The session is ${state.status}`);
  return state.group;
}

function gameIn(groupId: string, userId: string): GameRecord {
  return {
    kind: 'game',
    id: 'game-1',
    groupId,
    date: '2026-12-25',
    sides: { a: ['sam'], b: ['alex'] },
    result: 'a',
    score: null,
    ...newFields(userId),
  };
}

function newFields(userId: string) {
  return { createdAt: 1, updatedAt: 1, updatedBy: userId, deleted: false };
}

test.concurrent('an account is created, confirmed elsewhere and signed in to', async () => {
  const { storage } = connectNewPhone();
  const email = newEmail();
  const session = openSession(storage);
  await until(session, 'signed-out');

  expect(await session.createAccount(email, PASSWORD)).toBeUndefined();
  expect(await until(session, 'unconfirmed')).toMatchObject({ email });
  expect(await session.sendConfirmation()).toBeUndefined();
  const links = await emailedLinks(email, 'VERIFY_EMAIL');
  expect(links).toHaveLength(2);

  await fetch(links[1]);
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  const { group } = await until(session, 'group');

  const second = openSession(connectNewPhone().storage);
  await until(second, 'signed-out');
  expect(await second.signIn(email, PASSWORD)).toBeUndefined();
  expect((await until(second, 'group')).group).toEqual(group);
});

test.concurrent('an account confirmed while the app was closed opens', async () => {
  const { storage, auth } = connectNewPhone();
  const email = newEmail();
  await storage.createAccount(email, PASSWORD);
  await storage.sendConfirmation();
  const [link] = await emailedLinks(email, 'VERIFY_EMAIL');
  await fetch(link);
  // Firebase does this when the app opens. The sign-in token is still the one from before.
  await auth.currentUser!.reload();

  await createGroup(storage);
});

test.concurrent('an unconfirmed account leads back to confirming, or is discarded', async () => {
  const email = newEmail();
  await connectNewPhone().storage.createAccount(email, PASSWORD);
  const session = openSession(connectNewPhone().storage);
  await until(session, 'signed-out');
  await session.signIn(email, PASSWORD);
  await until(session, 'unconfirmed');

  expect(await session.discardAccount()).toBeUndefined();

  await until(session, 'signed-out');
  expect(await session.signIn(email, PASSWORD)).toBe('wrong-email-or-password');
});

test.concurrent('an account that was just confirmed is not discarded', async () => {
  const email = newEmail();
  const session = openSession(connectNewPhone().storage);
  await until(session, 'signed-out');
  await session.createAccount(email, PASSWORD);
  await until(session, 'unconfirmed');
  const [link] = await emailedLinks(email, 'VERIFY_EMAIL');
  await fetch(link);

  await session.discardAccount();

  await until(session, 'no-group');
});

test.concurrent('what went wrong with an account is told apart', async () => {
  const email = newEmail();
  await connectNewPhone().storage.createAccount(email, PASSWORD);
  const session = openSession(connectNewPhone().storage);
  await until(session, 'signed-out');

  expect(await session.signIn(email, 'not the password')).toBe('wrong-email-or-password');
  expect(await session.signIn(newEmail(), PASSWORD)).toBe('wrong-email-or-password');
  expect(await session.createAccount(email, PASSWORD)).toBe('email-in-use');
  expect(await session.createAccount('not an email', PASSWORD)).toBe('invalid-email');
  expect(session.getState().status).toBe('signed-out');
});

test.concurrent('a forgotten password is replaced from an emailed link', async () => {
  const { storage, auth } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const email = auth.currentUser!.email!;
  const session = openSession(connectNewPhone().storage);
  await until(session, 'signed-out');

  expect(await session.sendPasswordReset(email)).toBeUndefined();
  const [link] = await emailedLinks(email, 'PASSWORD_RESET');
  // The emulator takes the new password from the address, in place of Firebase's page.
  const response = await fetch(`${link}&newPassword=${encodeURIComponent('a new password')}`);
  expect(response.ok).toBe(true);

  expect(await session.signIn(email, PASSWORD)).toBe('wrong-email-or-password');
  expect(await session.signIn(email, 'a new password')).toBeUndefined();
  expect((await until(session, 'group')).group.id).toBe(groupId);
});

test.concurrent('changing the password needs the current one', async () => {
  const { storage, auth } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const email = auth.currentUser!.email!;
  const session = openSession(storage);
  await until(session, 'group');

  expect(await session.changePassword('not the password', 'a new password')).toBe(
    'wrong-password',
  );
  expect(await session.changePassword(PASSWORD, 'a new password')).toBeUndefined();
  // The person is still signed in, and the database still accepts their changes.
  await session.renameGroup('Saturday Football');
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  await session.signOut();
  await until(session, 'signed-out');
  expect(await session.signIn(email, PASSWORD)).toBe('wrong-email-or-password');
  expect(await session.signIn(email, 'a new password')).toBeUndefined();
  expect((await until(session, 'group')).group.id).toBe(groupId);
});

test.concurrent('deleting an account that stopped halfway is finished by repeating it', async () => {
  const { storage: creatorStorage } = await connectPhone();
  const { id: groupId } = await createGroup(creatorStorage);
  const { storage: otherStorage } = await connectPhone();
  const basketball = await createGroup(otherStorage);
  const creator = openSession(creatorStorage);
  const other = openSession(otherStorage);
  const link = await inviteLinkFrom(otherStorage);

  const { storage, auth, firestore } = await connectPhone();
  const email = auth.currentUser!.email!;
  let isBroken = true;
  const session = openSession(
    {
      ...storage,
      async deleteAccount() {
        if (isBroken) throw new Error('The connection was lost');
        await storage.deleteAccount();
      },
    },
    await inviteLinkFrom(creatorStorage),
  );
  await until(session, 'invited');
  await session.join('Alex');
  await untilGroup(session, ({ group }) => group.id === groupId);
  session.openInviteLink(link);
  await until(session, 'invited');
  await session.join('Alex');
  await untilGroup(session, ({ group }) => group.id === basketball.id);
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(await session.deleteAccount('not the password')).toBe('wrong-password');
  await disableNetwork(firestore);
  expect(await session.deleteAccount(PASSWORD)).toBe('no-connection');
  await enableNetwork(firestore);
  expect(groupIn(session).id).toBe(basketball.id);

  await expect(session.deleteAccount(PASSWORD)).rejects.toThrow();
  await until(session, 'no-group');
  isBroken = false;
  expect(await session.deleteAccount(PASSWORD)).toBeUndefined();

  await until(session, 'signed-out');
  for (const each of [creator, other]) {
    const { players } = await untilGroup(each, ({ group }) => group.hiddenPlayers.length === 1);
    expect(players).toMatchObject([{ name: 'Sam' }]);
  }
  expect(await session.signIn(email, PASSWORD)).toBe('wrong-email-or-password');
  expect(await session.createAccount(email, 'a new password')).toBeUndefined();
});

test.concurrent('only the creator can pass on a group, and only to a current member', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const creatorId = await userIdOf(creator);
  const { storage: member, userId } = await connectMember(creator, groupId);
  const { storage: gone, userId: goneId } = await connectMember(creator, groupId);
  const outsiderId = await userIdOf((await connectPhone()).storage);
  const { group, members, players } = await readGroup(creator, groupId);
  const passOn = (to: string, by: string, ownChanges = {}): RecordUpdate => ({
    record: group,
    changes: { creatorId: to, updatedAt: 2, updatedBy: by, ...ownChanges },
  });
  const leaving = (id: string): RecordUpdate[] => {
    const record = members.find((each) => each.id === id)!;
    const player = players.find((each) => each.id === record.playerId)!;
    const changes = { updatedAt: 2, updatedBy: id };
    return [
      { record, changes: { ...changes, deleted: true } },
      { record: player, changes: { ...changes, memberId: null, hidden: true } },
    ];
  };
  await gone.updateNow(leaving(goneId));

  const refusedChanges: [Storage, RecordUpdate[]][] = [
    [member, [passOn(userId, userId)]],
    [creator, [passOn(outsiderId, creatorId)]],
    [creator, [passOn(goneId, creatorId)]],
    // Nothing else can change along the way.
    [creator, [passOn(userId, creatorId, { name: 'Renamed' })]],
    [creator, [passOn(userId, creatorId, { deleted: true })]],
    // Leaving without passing it on.
    [creator, [passOn(creatorId, creatorId), ...leaving(creatorId)]],
  ];
  for (const [storage, updates] of refusedChanges) {
    await expect(storage.updateNow(updates)).rejects.toMatchObject({
      code: 'permission-denied',
    });
  }

  await creator.updateNow([passOn(userId, creatorId), ...leaving(creatorId)]);
  await expect(member.updateNow(leaving(userId))).rejects.toMatchObject({
    code: 'permission-denied',
  });
});

test.concurrent('a creator’s deletion that stopped halfway passes on their groups once repeated', async () => {
  const { storage, auth } = await connectPhone();
  const email = auth.currentUser!.email!;
  const { id: groupId } = await createGroup(storage);
  const { session: alex } = await connectMember(storage, groupId);
  const { session: other } = await connectMember(storage, groupId);
  let works = 1;
  const session = openSession({
    ...storage,
    // Checking it reopens this phone's watches. The emulator then fails to report changes
    // to the closed ones, and so doesn't report them to other phones either.
    async checkPassword() {},
    async updateNow(updates) {
      if (works-- === 0) throw new Error('The connection was lost');
      await storage.updateNow(updates);
    },
  });
  await until(session, 'group');
  await session.createGroup({ type: 'basic', groupName: 'Chess', playerName: 'Sam' });
  const chess = await untilGroup(session, ({ group }) => group.name === 'Chess');
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  const created = await session.loadCreatedGroups();
  expect(created).toMatchObject([
    { id: chess.id, others: [] },
    { id: groupId, others: [{ name: 'Alex' }, { name: 'Alex' }] },
  ]);
  expect(await session.deleteAccount(PASSWORD)).toBe('unsettled-groups');

  const newCreatorId = groupIn(alex).players.find(({ isYou }) => isYou)!.id;
  const settled = { [chess.id]: null, [groupId]: newCreatorId };
  await expect(session.deleteAccount(PASSWORD, settled)).rejects.toThrow();
  works = Infinity;
  expect(await session.deleteAccount(PASSWORD, settled)).toBeUndefined();

  await until(session, 'signed-out');
  expect(await session.signIn(email, PASSWORD)).toBe('wrong-email-or-password');
  const { players } = await untilGroup(alex, ({ group }) => group.canDelete);
  // The new creator can remove members and delete the group.
  const removable = players.find(({ canRemoveAccess }) => canRemoveAccess)!;
  await alex.removeAccess(removable.id);
  await until(other, 'no-group');
  await alex.deleteGroup();
  await until(alex, 'no-group');
});

test.concurrent('changes unshared when signing out are shared after signing in again', async () => {
  const { storage, auth, firestore } = await connectPhone();
  const { id: groupId } = await createGroup(storage);
  const email = auth.currentUser!.email!;
  const { session: friend } = await connectMember(storage, groupId);
  const session = openSession(storage);
  await untilGroup(session, ({ group }) => group.players.length === 2);
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  await disableNetwork(firestore);
  await session.addPlayer('Jo');
  await untilGroup(session, ({ hasUnsharedChanges }) => hasUnsharedChanges);

  await session.signOut();
  await until(session, 'signed-out');
  await enableNetwork(firestore);

  // Someone else who signs in here sees only their own groups, and sends nothing of Sam's.
  const otherEmail = newEmail();
  await createConfirmedAccount(otherEmail);
  await session.signIn(otherEmail, PASSWORD);
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Pat' });
  const other = await until(session, 'group');
  expect(other.groups).toMatchObject([{ name: 'Basketball' }]);
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(groupIn(friend).players).toHaveLength(2);
  await session.signOut();
  await until(session, 'signed-out');

  await session.signIn(email, PASSWORD);
  await untilGroup(friend, ({ group }) => group.players.some(({ name }) => name === 'Jo'));
  await untilGroup(session, ({ hasUnsharedChanges }) => !hasUnsharedChanges);
});

test.concurrent('resetting a password does not reveal whether an email has an account', async () => {
  const session = openSession(connectNewPhone().storage);
  await until(session, 'signed-out');

  expect(await session.sendPasswordReset(newEmail())).toBeUndefined();
});

test.concurrent('the access rules refuse anonymous and unconfirmed accounts', async () => {
  const { storage: creator } = await connectPhone();
  const { id: groupId } = await createGroup(creator);
  const code = new URL(await inviteLinkFrom(creator)).pathname.split('/').pop()!;
  const anonymous = connectNewPhone();
  await signInAnonymously(anonymous.auth);
  const unconfirmed = connectNewPhone();
  await unconfirmed.storage.createAccount(newEmail(), PASSWORD);

  /** What an account needs to start, each as a separate request. */
  function attempts({ storage, auth, firestore }: ReturnType<typeof connectNewPhone>) {
    const userId = auth.currentUser!.uid;
    const own = { ...newFields(userId), id: userId };
    const ownGroupId = `group-of-${userId}`;
    return [
      () => storage.write([{ ...own, kind: 'guest', groupId, code }]),
      () =>
        storage.write([
          { ...own, id: ownGroupId, kind: 'group', type: 'basic', name: 'Mine', creatorId: userId },
          {
            ...own,
            id: 'p',
            kind: 'player',
            groupId: ownGroupId,
            name: 'Sam',
            memberId: userId,
            hidden: false,
            startingTotals: { wins: 0, losses: 0, ties: 0 },
          },
          { ...own, kind: 'member', groupId: ownGroupId, playerId: 'p' },
        ]),
      () => getDocs(query(collectionGroup(firestore, 'members'), where('id', '==', userId))),
    ];
  }

  for (const attempt of attempts(await connectPhone())) await attempt();
  for (const attempt of [...attempts(anonymous), ...attempts(unconfirmed)]) {
    await expect(attempt()).rejects.toMatchObject({ code: 'permission-denied' });
  }
});
