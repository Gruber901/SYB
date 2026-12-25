import { expect, test } from 'vitest';

import { createInMemoryDatabase } from '../storage/inMemoryStorage';
import type { Storage } from '../storage/storage';
import { createGroupSession, type LastGroup, type SessionState } from './groupSession';

function createDevice(): LastGroup {
  let lastGroupId: string | undefined;
  return {
    read: () => lastGroupId,
    save: (groupId) => {
      lastGroupId = groupId;
    },
  };
}

let nextId = 1;

function openApp(
  database = createInMemoryDatabase(),
  userId = 'phone-1',
  lastGroup = createDevice(),
  inviteLink?: string,
) {
  const session = createGroupSession({
    storage: database.connect(userId),
    lastGroup,
    now: () => new Date('2026-12-25T12:00:00Z'),
    createId: () => `${userId}-id-${nextId++}`,
    random: () => 0,
    siteUrl: 'https://braket.example',
  });
  if (inviteLink !== undefined) session.openInviteLink(inviteLink);
  session.start();
  return session;
}

type StateOf<S extends SessionState['status']> = Extract<SessionState, { status: S }>;

function until<S extends SessionState['status']>(
  session: ReturnType<typeof openApp>,
  status: S,
  matches: (state: StateOf<S>) => boolean = () => true,
): Promise<StateOf<S>> {
  return new Promise((resolve, reject) => {
    const check = () => {
      const state = session.getState();
      if (state.status === 'failed') reject(new Error('The session failed'));
      if (state.status !== status || !matches(state as StateOf<S>)) return;
      unsubscribe();
      resolve(state as StateOf<S>);
    };
    const unsubscribe = session.subscribe(check);
    queueMicrotask(check);
  });
}

async function openAppWithGroup(
  database = createInMemoryDatabase(),
  lastGroup = createDevice(),
) {
  const session = openApp(database, 'phone-1', lastGroup);
  await until(session, 'no-group');
  await session.createGroup({ groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  return session;
}

function groupIn(session: ReturnType<typeof openApp>) {
  const state = session.getState();
  if (state.status !== 'group') throw new Error(`The session is ${state.status}`);
  return state.group;
}

function playerNamed(session: ReturnType<typeof openApp>, name: string) {
  const { players, hiddenPlayers } = groupIn(session);
  const player = [...players, ...hiddenPlayers].find((p) => p.name === name);
  if (!player) throw new Error(`There is no player ${name}`);
  return player;
}

function untilOpen(session: ReturnType<typeof openApp>, groupName: string) {
  return until(session, 'group', ({ group }) => group.name === groupName);
}

type Database = ReturnType<typeof createInMemoryDatabase>;

/** The link that a member of the open group shares. */
async function inviteLinkFrom(session: ReturnType<typeof openApp>) {
  await session.createInvite();
  const { group } = await until(session, 'group', ({ group }) => !!group.inviteLink);
  return group.inviteLink!;
}

function openLink(database: Database, userId: string, inviteLink: string) {
  return openApp(database, userId, createDevice(), inviteLink);
}

/** Adds a second person, Alex, to the open group. */
async function joinOpenGroup(
  database: Database,
  session: ReturnType<typeof openApp>,
  userId: string,
) {
  const friend = openLink(database, userId, await inviteLinkFrom(session));
  await until(friend, 'invited');
  await friend.join('Alex');
  await until(friend, 'group');
  return friend;
}

const namesOf = (players: { name: string }[]) => players.map(({ name }) => name);

test('a created group opens with its creator as a player', async () => {
  const session = openApp();
  await until(session, 'no-group');

  await session.createGroup({ groupName: 'Sunday Football', playerName: 'Sam' });

  expect(await until(session, 'group')).toEqual({
    status: 'group',
    group: {
      id: expect.any(String),
      name: 'Sunday Football',
      players: [
        {
          id: expect.any(String),
          name: 'Sam',
          isYou: true,
          isCreator: true,
          canDelete: false,
          canRemoveAccess: false,
        },
      ],
      hiddenPlayers: [],
      canDelete: true,
    },
    groups: [{ id: expect.any(String), name: 'Sunday Football' }],
  });
});

test('names are saved without surrounding spaces', async () => {
  const session = openApp();
  await until(session, 'no-group');

  await session.createGroup({ groupName: '  Sunday Football ', playerName: ' Sam ' });

  expect(await until(session, 'group')).toMatchObject({
    group: { name: 'Sunday Football', players: [{ name: 'Sam' }] },
  });
});

test.each([
  ['a blank group name', { groupName: '  ', playerName: 'Sam' }],
  ['a blank player name', { groupName: 'Sunday Football', playerName: '' }],
  ['a name over 40 characters', { groupName: 'x'.repeat(41), playerName: 'Sam' }],
])('a group is not created with %s', async (_, names) => {
  const session = openApp();
  await until(session, 'no-group');

  await expect(session.createGroup(names)).rejects.toThrow();

  expect(session.getState()).toEqual({ status: 'no-group' });
});

test('a player can be added by name without a phone', async () => {
  const session = await openAppWithGroup();

  await session.addPlayer(' Alex ');

  expect(groupIn(session).players).toMatchObject([
    { name: 'Alex', isYou: false, isCreator: false },
    { name: 'Sam', isYou: true },
  ]);
});

test('renaming a player keeps the same player', async () => {
  const session = await openAppWithGroup();
  const sam = playerNamed(session, 'Sam');

  await session.renamePlayer(sam.id, ' Samuel ');

  expect(groupIn(session).players).toEqual([{ ...sam, name: 'Samuel' }]);
});

test('a player is not added or renamed with a blank name', async () => {
  const session = await openAppWithGroup();

  await expect(session.addPlayer(' ')).rejects.toThrow();
  await expect(
    session.renamePlayer(playerNamed(session, 'Sam').id, ' '),
  ).rejects.toThrow();

  expect(namesOf(groupIn(session).players)).toEqual(['Sam']);
});

test('a hidden player leaves the active list and can be restored', async () => {
  const session = await openAppWithGroup();
  await session.addPlayer('Alex');
  const alex = playerNamed(session, 'Alex');

  await session.hidePlayer(alex.id);
  expect(namesOf(groupIn(session).players)).toEqual(['Sam']);
  expect(groupIn(session).hiddenPlayers).toEqual([alex]);

  await session.restorePlayer(alex.id);
  expect(groupIn(session).players).toContainEqual(alex);
  expect(groupIn(session).hiddenPlayers).toEqual([]);
});

test('a player with no games can be deleted outright', async () => {
  const session = await openAppWithGroup();
  await session.addPlayer('Alex');
  const alex = playerNamed(session, 'Alex');
  expect(alex.canDelete).toBe(true);

  await session.deletePlayer(alex.id);

  expect(namesOf(groupIn(session).players)).toEqual(['Sam']);
  expect(groupIn(session).hiddenPlayers).toEqual([]);
});

test('a player with a phone linked cannot be deleted', async () => {
  const session = await openAppWithGroup();

  await expect(session.deletePlayer(playerNamed(session, 'Sam').id)).rejects.toThrow();

  expect(namesOf(groupIn(session).players)).toEqual(['Sam']);
});

// Written straight to storage until games can be recorded through the session.
test.each([
  ['a game', false],
  ['a deleted game, which could be restored', true],
])('a player with %s cannot be deleted', async (_, deleted) => {
  const database = createInMemoryDatabase();
  const session = await openAppWithGroup(database);
  await session.addPlayer('Alex');
  const alex = playerNamed(session, 'Alex');
  await database.connect('phone-1').write([
    {
      kind: 'game',
      id: 'game-1',
      groupId: groupIn(session).id,
      sideA: [playerNamed(session, 'Sam').id],
      sideB: [alex.id],
      createdAt: 1,
      updatedAt: 1,
      updatedBy: 'phone-1',
      deleted,
    },
  ]);

  expect(playerNamed(session, 'Alex').canDelete).toBe(false);
  await expect(session.deletePlayer(alex.id)).rejects.toThrow();

  expect(namesOf(groupIn(session).players)).toEqual(['Alex', 'Sam']);
});

test('a person can belong to several groups and switch between them', async () => {
  const session = await openAppWithGroup();
  const football = groupIn(session);

  await session.createGroup({ groupName: 'Basketball', playerName: 'Sammy' });

  const { group: basketball, groups } = await untilOpen(session, 'Basketball');
  expect(namesOf(basketball.players)).toEqual(['Sammy']);
  expect(groups).toEqual([
    { id: basketball.id, name: 'Basketball' },
    { id: football.id, name: 'Sunday Football' },
  ]);

  session.openGroup(football.id);

  expect((await untilOpen(session, 'Sunday Football')).group).toEqual(football);
});

test.each(['Sunday Football', 'Basketball'])(
  'the app reopens the last group used: %s',
  async (lastUsed) => {
    const database = createInMemoryDatabase();
    const device = createDevice();
    const session = await openAppWithGroup(database, device);
    await session.createGroup({ groupName: 'Basketball', playerName: 'Sam' });
    const { groups } = await untilOpen(session, 'Basketball');
    session.openGroup(groups.find(({ name }) => name === lastUsed)!.id);
    await untilOpen(session, lastUsed);

    const reopened = await until(openApp(database, 'phone-1', device), 'group');

    expect(reopened.group.name).toBe(lastUsed);
  },
);

test('any member can rename the group', async () => {
  const database = createInMemoryDatabase();
  const creator = await openAppWithGroup(database);
  const member = await joinOpenGroup(database, creator, 'phone-2');

  await member.renameGroup(' Saturday Football ');

  const { group, groups } = await untilOpen(creator, 'Saturday Football');
  expect(groups).toEqual([{ id: group.id, name: 'Saturday Football' }]);
  await expect(member.renameGroup(' ')).rejects.toThrow();
});

test('only the creator can delete the group', async () => {
  const database = createInMemoryDatabase();
  const creator = await openAppWithGroup(database);
  const member = await joinOpenGroup(database, creator, 'phone-2');
  expect(groupIn(member).canDelete).toBe(false);

  await expect(member.deleteGroup()).rejects.toThrow();
  expect(groupIn(creator).canDelete).toBe(true);

  await creator.deleteGroup();
  await until(creator, 'no-group');
  await until(member, 'no-group');
});

test('deleting a group opens another one the person belongs to', async () => {
  const database = createInMemoryDatabase();
  const device = createDevice();
  const session = await openAppWithGroup(database, device);
  await session.createGroup({ groupName: 'Basketball', playerName: 'Sam' });
  await untilOpen(session, 'Basketball');

  await session.deleteGroup();

  const { groups } = await untilOpen(session, 'Sunday Football');
  expect(namesOf(groups)).toEqual(['Sunday Football']);
  await untilOpen(openApp(database, 'phone-1', device), 'Sunday Football');
});

test('a friend joins from an invite link by typing only their name', async () => {
  const database = createInMemoryDatabase();
  const creator = await openAppWithGroup(database);
  const friend = openLink(database, 'phone-2', await inviteLinkFrom(creator));
  expect(await until(friend, 'invited')).toMatchObject({ groupName: 'Sunday Football' });

  await friend.join(' Alex ');

  const { group } = await untilOpen(friend, 'Sunday Football');
  expect(group.players).toMatchObject([
    { name: 'Alex', isYou: true, isCreator: false },
    { name: 'Sam', isYou: false, isCreator: true },
  ]);
  expect(namesOf(groupIn(creator).players)).toEqual(['Alex', 'Sam']);
});

/** A group with Sam, who has a phone, and Alex, who doesn't, and a friend with its link. */
async function openInvitedApp() {
  const database = createInMemoryDatabase();
  const creator = await openAppWithGroup(database);
  await creator.addPlayer('Alex');
  const friend = openLink(database, 'phone-2', await inviteLinkFrom(creator));
  await until(friend, 'invited');
  return { database, creator, friend };
}

test('typing a name that is already listed asks before joining', async () => {
  const { creator, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');

  expect(await friend.join('  aLEX ')).toEqual({ id: alex.id, name: 'Alex' });

  expect(friend.getState().status).toBe('invited');
  expect(namesOf(groupIn(creator).players)).toEqual(['Alex', 'Sam']);
});

test('answering that the listed player is you links that player', async () => {
  const { creator, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');

  await friend.joinAs((await friend.join('alex'))!.id);

  const { group } = await until(friend, 'group');
  expect(group.players).toMatchObject([
    { id: alex.id, name: 'Alex', isYou: true },
    { name: 'Sam', isYou: false },
  ]);
  expect(playerNamed(creator, 'Alex').canDelete).toBe(false);
});

test('answering no and typing a different name adds a new player', async () => {
  const { creator, friend } = await openInvitedApp();
  await friend.join('Alex');

  expect(await friend.join('Alex B')).toBeUndefined();

  await until(friend, 'group');
  expect(playerNamed(friend, 'Alex B').isYou).toBe(true);
  expect(namesOf(groupIn(creator).players)).toEqual(['Alex', 'Alex B', 'Sam']);
});

test('someone with a new phone gets back in by choosing their name', async () => {
  const { creator, database } = await openInvitedApp();
  const sam = playerNamed(creator, 'Sam');
  const newPhone = openLink(database, 'phone-3', await inviteLinkFrom(creator));
  const { players } = await until(newPhone, 'invited');
  expect(namesOf(players)).toEqual(['Alex', 'Sam']);

  await newPhone.joinAs(players[1].id);

  const { group } = await until(newPhone, 'group');
  expect(group.players[1]).toMatchObject({ id: sam.id, name: 'Sam', isYou: true });
  expect(groupIn(creator).players[1]).toEqual({ ...sam, canRemoveAccess: true });
});

test('a hidden player can choose their name, but a deleted one is not listed', async () => {
  const { creator, friend } = await openInvitedApp();
  await creator.addPlayer('Pat');
  await creator.hidePlayer(playerNamed(creator, 'Alex').id);
  await creator.deletePlayer(playerNamed(creator, 'Pat').id);

  const { players } = await until(friend, 'invited', ({ players }) => players.length === 2);
  expect(namesOf(players)).toEqual(['Alex', 'Sam']);

  expect(await friend.join('Pat')).toBeUndefined();
});

test('nobody joins with a blank name', async () => {
  const { friend } = await openInvitedApp();

  await expect(friend.join(' ')).rejects.toThrow();

  expect(friend.getState().status).toBe('invited');
});

test.each([
  ['a wrong code', (link: string) => `${link}x`],
  ['part of the link missing', (link: string) => link.slice(0, link.lastIndexOf('/'))],
])('an invite link with %s is refused, and the app can still be used', async (_, spoil) => {
  const database = createInMemoryDatabase();
  const link = spoil(await inviteLinkFrom(await openAppWithGroup(database)));

  const friend = openLink(database, 'phone-2', link);
  await until(friend, 'invite-refused');

  friend.dismissInvite();
  await until(friend, 'no-group');
});

test('an invite to a deleted group is refused', async () => {
  const { creator, friend } = await openInvitedApp();

  await creator.deleteGroup();

  await until(friend, 'invite-refused');
});

test('dismissing an invite goes back to the group that was open', async () => {
  const database = createInMemoryDatabase();
  const link = await inviteLinkFrom(await openAppWithGroup(database));
  const friend = openApp(database, 'phone-2');
  await until(friend, 'no-group');
  await friend.createGroup({ groupName: 'Basketball', playerName: 'Alex' });
  await untilOpen(friend, 'Basketball');

  friend.openInviteLink(link);
  await until(friend, 'invited');
  friend.dismissInvite();

  await untilOpen(friend, 'Basketball');
});

test('an invite to a group the person is already in opens that group', async () => {
  const session = await openAppWithGroup();
  const link = await inviteLinkFrom(session);
  await session.createGroup({ groupName: 'Basketball', playerName: 'Sam' });
  await untilOpen(session, 'Basketball');

  session.openInviteLink(link);

  const { group } = await untilOpen(session, 'Sunday Football');
  expect(namesOf(group.players)).toEqual(['Sam']);
});

test('a link that is not an invite opens the app as usual', async () => {
  const friend = openLink(createInMemoryDatabase(), 'phone-2', 'https://braket.example/');

  await until(friend, 'no-group');
});

test('inviting again keeps the same link', async () => {
  const session = await openAppWithGroup();
  const link = await inviteLinkFrom(session);

  expect(await inviteLinkFrom(session)).toBe(link);
});

test('any member can reset the invite, and only the new link then works', async () => {
  const { database, creator, friend } = await openInvitedApp();
  await friend.join('Pat');
  await until(friend, 'group');
  const oldLink = await inviteLinkFrom(creator);

  await friend.resetInvite();

  const { inviteLink: newLink } = groupIn(friend);
  expect(newLink).not.toBe(oldLink);
  expect(groupIn(creator).inviteLink).toBe(newLink);
  await until(openLink(database, 'phone-3', oldLink), 'invite-refused');
  await until(openLink(database, 'phone-4', newLink!), 'invited');
});

test('the creator removes a player’s access on every phone, and the player stays', async () => {
  const { database, creator, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');
  const link = await inviteLinkFrom(creator);
  await friend.joinAs(alex.id);
  const secondPhone = openLink(database, 'phone-3', link);
  await until(secondPhone, 'invited');
  await secondPhone.joinAs(alex.id);
  await until(secondPhone, 'group');
  expect(playerNamed(creator, 'Alex').canRemoveAccess).toBe(true);

  await creator.removeAccess(alex.id);

  await until(friend, 'no-group');
  await until(secondPhone, 'no-group');
  expect(playerNamed(creator, 'Alex')).toMatchObject({
    id: alex.id,
    canRemoveAccess: false,
  });
});

test('removing someone resets the invite, and a new link lets them back in', async () => {
  const { database, creator, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');
  const oldLink = await inviteLinkFrom(creator);
  await friend.joinAs(alex.id);
  await until(friend, 'group');

  await creator.removeAccess(alex.id);

  await until(friend, 'no-group');
  friend.openInviteLink(oldLink);
  await until(friend, 'invite-refused');
  friend.openInviteLink(groupIn(creator).inviteLink!);
  await until(friend, 'invited');
  await friend.joinAs(alex.id);
  await until(friend, 'group');
  expect(playerNamed(friend, 'Alex')).toMatchObject({ id: alex.id, isYou: true });
  await until(openLink(database, 'phone-3', oldLink), 'invite-refused');
});

test('only the creator can remove access', async () => {
  const database = createInMemoryDatabase();
  const creator = await openAppWithGroup(database);
  const member = await joinOpenGroup(database, creator, 'phone-2');
  const sam = playerNamed(member, 'Sam');
  const alex = playerNamed(member, 'Alex');
  expect([sam.canRemoveAccess, alex.canRemoveAccess]).toEqual([false, false]);

  await expect(member.removeAccess(sam.id)).rejects.toThrow();
  await expect(member.removeAccess(alex.id)).rejects.toThrow();

  expect(creator.getState().status).toBe('group');
  expect(member.getState().status).toBe('group');
});

test('the creator can remove other phones that chose their name, but not their own', async () => {
  const { creator, friend } = await openInvitedApp();
  const sam = playerNamed(creator, 'Sam');
  expect(sam.canRemoveAccess).toBe(false);
  await expect(creator.removeAccess(sam.id)).rejects.toThrow();
  await friend.joinAs(sam.id);
  await until(friend, 'group');
  expect(playerNamed(creator, 'Sam').canRemoveAccess).toBe(true);

  await creator.removeAccess(sam.id);

  await until(friend, 'no-group');
  expect(playerNamed(creator, 'Sam')).toMatchObject({ isYou: true, isCreator: true });
});

/** Storage that hears of its person's memberships later than everything else. */
function withLateMemberships(storage: Storage): Storage {
  return {
    ...storage,
    watchMemberships: (userId, onData, onError) =>
      storage.watchMemberships(
        userId,
        (members) => setTimeout(() => onData(members), 5),
        onError,
      ),
  };
}

test.each([
  ['hears of it at once', (storage: Storage) => storage],
  ['is refused the group before hearing of it', withLateMemberships],
])('someone removed from a group keeps their others when their phone %s', async (_, wrap) => {
  const database = createInMemoryDatabase();
  const creator = await openAppWithGroup(database);
  const link = await inviteLinkFrom(creator);
  const friend = openApp({ connect: (userId) => wrap(database.connect(userId)) }, 'phone-2');
  await until(friend, 'no-group');
  await friend.createGroup({ groupName: 'Basketball', playerName: 'Alex' });
  await untilOpen(friend, 'Basketball');
  friend.openInviteLink(link);
  await until(friend, 'invited');
  await friend.join('Alex');
  await untilOpen(friend, 'Sunday Football');

  await creator.removeAccess(playerNamed(creator, 'Alex').id);

  const { groups } = await untilOpen(friend, 'Basketball');
  expect(namesOf(groups)).toEqual(['Basketball']);

  friend.openInviteLink(await inviteLinkFrom(creator));
  await until(friend, 'invited');
  await friend.join('Alex B');
  await untilOpen(friend, 'Sunday Football');
});
