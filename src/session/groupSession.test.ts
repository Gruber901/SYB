import { expect, test } from 'vitest';

import { createInMemoryDatabase, type InMemoryPhone } from '../storage/inMemoryStorage';
import type { Storage } from '../storage/storage';
import {
  type CountRow,
  createGroupSession,
  type GameDetails,
  type GroupType,
  type LastGroup,
  type LeaderboardRow,
  type SessionState,
} from './groupSession';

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

type Connects = { connect(userId: string): Storage };

function openApp(
  database: Connects = createInMemoryDatabase(),
  userId = 'phone-1',
  lastGroup = createDevice(),
  inviteLink?: string,
  {
    random = () => 0,
    now = () => new Date('2026-12-25T12:00:00Z'),
  }: { random?: () => number; now?: () => Date } = {},
) {
  const session = createGroupSession({
    storage: database.connect(userId),
    lastGroup,
    now,
    createId: () => `${userId}-id-${nextId++}`,
    random,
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
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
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

function openLink(database: Connects, userId: string, inviteLink: string) {
  return openApp(database, userId, createDevice(), inviteLink);
}

/** Adds a second person, Alex, to the open group. */
async function joinOpenGroup(
  database: Connects,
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

  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });

  expect(await until(session, 'group')).toEqual({
    status: 'group',
    group: {
      id: expect.any(String),
      name: 'Sunday Football',
      type: 'basic',
      players: [
        {
          id: expect.any(String),
          name: 'Sam',
          isYou: true,
          isCreator: true,
          startingTotals: { wins: 0, losses: 0, ties: 0 },
          canDelete: false,
          canRemoveAccess: false,
        },
      ],
      hiddenPlayers: [],
      games: [],
      deletedGames: [],
      deletedBrackets: [],
      brackets: [],
      finishedBrackets: [],
      leaderboard: [],
      canDelete: true,
    },
    groups: [{ id: expect.any(String), name: 'Sunday Football', type: 'basic' }],
    email: 'phone-1@example.com',
    hasUnsharedChanges: false,
    wasChangeRefused: false,
  });
});

test('names are saved without surrounding spaces', async () => {
  const session = openApp();
  await until(session, 'no-group');

  await session.createGroup({ type: 'basic', groupName: '  Sunday Football ', playerName: ' Sam ' });

  expect(await until(session, 'group')).toMatchObject({
    group: { name: 'Sunday Football', players: [{ name: 'Sam' }] },
  });
});

test('a group’s type shows inside it, in the list of groups and to someone invited', async () => {
  const database = createInMemoryDatabase();
  const session = await openAppWithGroup(database);
  await session.createGroup({ type: 'bowl', groupName: 'Bowlers', playerName: 'Sam' });

  const { group, groups } = await untilOpen(session, 'Bowlers');
  expect(group.type).toBe('bowl');
  expect(groups).toMatchObject([
    { name: 'Bowlers', type: 'bowl' },
    { name: 'Sunday Football', type: 'basic' },
  ]);
  const friend = openLink(database, 'phone-2', await inviteLinkFrom(session));
  expect(await until(friend, 'invited')).toMatchObject({ groupType: 'bowl' });
});

test.each([
  ['a blank group name', { type: 'basic', groupName: '  ', playerName: 'Sam' }],
  ['a blank player name', { type: 'basic', groupName: 'Sunday Football', playerName: '' }],
  ['a name over 40 characters', { type: 'basic', groupName: 'x'.repeat(41), playerName: 'Sam' }],
] as const)('a group is not created with %s', async (_, names) => {
  const session = openApp();
  await until(session, 'no-group');

  await expect(session.createGroup(names)).rejects.toThrow();

  expect(session.getState()).toMatchObject({ status: 'no-group' });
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

test('a person can belong to several groups and switch between them', async () => {
  const session = await openAppWithGroup();
  const football = groupIn(session);

  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Sammy' });

  const { group: basketball, groups } = await untilOpen(session, 'Basketball');
  expect(namesOf(basketball.players)).toEqual(['Sammy']);
  expect(groups).toEqual([
    { id: basketball.id, name: 'Basketball', type: 'basic' },
    { id: football.id, name: 'Sunday Football', type: 'basic' },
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
    await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Sam' });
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
  expect(groups).toEqual([
    { id: group.id, name: 'Saturday Football', type: 'basic' },
  ]);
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
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Sam' });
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

test('typing a free name that is already listed asks before joining', async () => {
  const { creator, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');

  expect(await friend.join('  aLEX ')).toEqual({
    id: alex.id,
    name: 'Alex',
    isTaken: false,
  });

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

test('only names that nobody else has can be chosen', async () => {
  const { creator, database, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');
  const sam = playerNamed(creator, 'Sam');
  const third = openLink(database, 'phone-3', await inviteLinkFrom(creator));
  expect(namesOf((await until(third, 'invited')).players)).toEqual(['Alex']);

  await friend.joinAs(alex.id);

  await until(third, 'invited', ({ players }) => players.length === 0);
  expect(await third.joinAs(alex.id)).toBe(false);
  expect(await third.joinAs(sam.id)).toBe(false);
  expect(third.getState().status).toBe('invited');
});

test('typing a name that someone else has asks for a different one', async () => {
  const { creator, database, friend } = await openInvitedApp();
  await friend.join('Pat');
  await until(friend, 'group');
  const third = openLink(database, 'phone-3', await inviteLinkFrom(creator));
  await until(third, 'invited');

  expect(await third.join('sam')).toMatchObject({ name: 'Sam', isTaken: true });
  expect(await third.join('pat')).toMatchObject({ name: 'Pat', isTaken: true });

  expect(third.getState().status).toBe('invited');
  expect(namesOf(groupIn(creator).players)).toEqual(['Alex', 'Pat', 'Sam']);
});

test('of two players with the same name, the free one is asked about', async () => {
  const { creator, friend } = await openInvitedApp();
  const freeSam = await creator.addPlayer('Sam');

  expect(await friend.join('Sam')).toMatchObject({ id: freeSam, isTaken: false });
});

test('of two people who claim a name at once, the second is told it was taken', async () => {
  const { creator, database, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');
  const phone = database.connect('phone-3');
  // Hears nothing of the group after opening the link.
  const slowPhone: Storage = {
    ...phone,
    watchInvitedGroup(groupId, onData, onError) {
      const stop = phone.watchInvitedGroup(
        groupId,
        (data) => {
          stop();
          onData(data);
        },
        onError,
      );
      return stop;
    },
  };
  const second = openLink(
    { connect: () => slowPhone },
    'phone-3',
    await inviteLinkFrom(creator),
  );
  await until(second, 'invited');
  await friend.joinAs(alex.id);
  await until(friend, 'group');

  expect(await second.joinAs(alex.id)).toBe(false);

  expect(second.getState().status).toBe('invited');
  expect(playerNamed(friend, 'Alex').isYou).toBe(true);
});

test('a hidden player can choose their name, but a deleted one is not listed', async () => {
  const { creator, friend } = await openInvitedApp();
  await creator.addPlayer('Pat');
  await creator.hidePlayer(playerNamed(creator, 'Alex').id);
  await creator.deletePlayer(playerNamed(creator, 'Pat').id);

  const { players } = await until(friend, 'invited', ({ players }) => players.length === 1);
  expect(namesOf(players)).toEqual(['Alex']);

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
  await friend.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Alex' });
  await untilOpen(friend, 'Basketball');

  friend.openInviteLink(link);
  await until(friend, 'invited');
  friend.dismissInvite();

  await untilOpen(friend, 'Basketball');
});

test('an invite to a group the person is already in opens that group', async () => {
  const session = await openAppWithGroup();
  const link = await inviteLinkFrom(session);
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Sam' });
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

test('the creator removes a player’s access, and the player stays with a free name', async () => {
  const { database, creator, friend } = await openInvitedApp();
  const alex = playerNamed(creator, 'Alex');
  await friend.joinAs(alex.id);
  await until(friend, 'group');
  expect(playerNamed(creator, 'Alex').canRemoveAccess).toBe(true);

  await creator.removeAccess(alex.id);

  await until(friend, 'no-group');
  expect(playerNamed(creator, 'Alex')).toMatchObject({
    id: alex.id,
    canRemoveAccess: false,
  });
  const someoneElse = openLink(database, 'phone-3', groupIn(creator).inviteLink!);
  await until(someoneElse, 'invited');
  await someoneElse.joinAs(alex.id);
  await until(someoneElse, 'group');
  expect(playerNamed(someoneElse, 'Alex')).toMatchObject({ id: alex.id, isYou: true });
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

test('the creator cannot remove their own access', async () => {
  const creator = await openAppWithGroup();
  const sam = playerNamed(creator, 'Sam');
  expect(sam.canRemoveAccess).toBe(false);

  await expect(creator.removeAccess(sam.id)).rejects.toThrow();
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
  await friend.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Alex' });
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

/** Varied but repeatable numbers from 0 up to 1. */
function createRandom(seed = 1) {
  let value = seed;
  return () => {
    value = (value * 48271) % 2147483647;
    return value / 2147483647;
  };
}

/** Opens a group with Sam and enough others, named Player 2 and up. */
async function openAppWithPlayers(
  count: number,
  database: Connects = createInMemoryDatabase(),
  type: GroupType = 'basic',
) {
  const session = openApp(database, 'phone-1', createDevice(), undefined, {
    random: createRandom(),
  });
  await until(session, 'no-group');
  await session.createGroup({ type, groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  for (let number = 2; number <= count; number++) {
    await session.addPlayer(`Player ${number}`);
  }
  return session;
}

const idsOf = (players: { id: string }[]) => players.map(({ id }) => id);

function teamsIn(session: ReturnType<typeof openApp>) {
  const { currentTeams } = groupIn(session);
  if (!currentTeams) throw new Error('There are no current teams');
  return currentTeams.teams.map(({ players }) => namesOf(players));
}

const sizesOf = (teams: string[][]) => teams.map((team) => team.length);

test.each([
  { players: 2, teams: 2, sizes: [1, 1] },
  { players: 10, teams: 2, sizes: [5, 5] },
  { players: 11, teams: 2, sizes: [5, 6] },
  { players: 9, teams: 3, sizes: [3, 3, 3] },
  { players: 11, teams: 4, sizes: [2, 3, 3, 3] },
  { players: 5, teams: 5, sizes: [1, 1, 1, 1, 1] },
])('$players players split evenly into $teams teams', async ({ players, teams, sizes }) => {
  const session = await openAppWithPlayers(players);
  const everyone = groupIn(session).players;

  await session.makeTeams(idsOf(everyone), teams);

  const made = teamsIn(session);
  expect(sizesOf(made).sort()).toEqual(sizes);
  expect(made.flat().sort()).toEqual(namesOf(everyone).sort());
});

test('which teams get the extra players is random', async () => {
  const session = await openAppWithPlayers(5);
  const biggerTeams = new Set<number>();

  for (let split = 0; split < 20; split++) {
    await session.makeTeams(idsOf(groupIn(session).players), 2);
    biggerTeams.add(sizesOf(teamsIn(session)).indexOf(3));
  }

  expect([...biggerTeams].sort()).toEqual([0, 1]);
});

test('only the players who showed up are put on teams', async () => {
  const session = await openAppWithPlayers(4);
  const present = ['Player 2', 'Player 4'].map((name) => playerNamed(session, name).id);

  await session.makeTeams(present, 2);

  expect(teamsIn(session).flat().sort()).toEqual(['Player 2', 'Player 4']);
});

test.each([
  ['fewer than 2 teams', 1, () => {}],
  ['more teams than players', 4, () => {}],
  ['part of a team', 2.5, () => {}],
  ['someone listed twice', 2, (ids: string[]) => ids.push(ids[0])],
  ['someone who is not in the group', 2, (ids: string[]) => ids.push('stranger')],
])('teams are not made with %s', async (_, teamCount, spoil) => {
  const session = await openAppWithPlayers(3);
  const ids = idsOf(groupIn(session).players);
  spoil(ids);

  await expect(session.makeTeams(ids, teamCount)).rejects.toThrow();

  expect(groupIn(session).currentTeams).toBeUndefined();
});

test('a hidden player cannot be put on a team', async () => {
  const session = await openAppWithPlayers(3);
  const ids = idsOf(groupIn(session).players);
  await session.hidePlayer(ids[0]);

  await expect(session.makeTeams(ids, 2)).rejects.toThrow();
});

test('adding a player says who was added, so they can be marked as present', async () => {
  const session = await openAppWithPlayers(1);

  const id = await session.addPlayer('Alex');

  expect(playerNamed(session, 'Alex').id).toBe(id);
});

test('one tap reshuffles the same people and discards moves made by hand', async () => {
  const session = await openAppWithPlayers(8);
  const present = groupIn(session).players.slice(0, 7);
  await session.makeTeams(idsOf(present), 2);
  const results = new Set<string>();

  for (let shuffle = 0; shuffle < 5; shuffle++) {
    for (const { id } of present) await session.movePlayer(id, 1);
    expect(sizesOf(teamsIn(session))).toEqual([7, 0]);

    await session.reshuffleTeams();

    const teams = teamsIn(session);
    expect(sizesOf(teams).sort()).toEqual([3, 4]);
    expect(teams.flat().sort()).toEqual(namesOf(present));
    results.add(JSON.stringify(teams));
  }

  expect(results.size).toBeGreaterThan(1);
});

test('a player can be moved to another team, even if that makes teams uneven', async () => {
  const session = await openAppWithPlayers(6);
  await session.makeTeams(idsOf(groupIn(session).players), 3);
  const [first, second, third] = teamsIn(session);

  await session.movePlayer(playerNamed(session, first[0]).id, 3);

  expect(teamsIn(session)).toEqual([[first[1]], second, [...third, first[0]].sort()]);
});

test('moving a player to their own team changes nothing', async () => {
  const session = await openAppWithPlayers(4);
  await session.makeTeams(idsOf(groupIn(session).players), 2);
  const before = teamsIn(session);

  await session.movePlayer(playerNamed(session, before[0][0]).id, 1);

  expect(teamsIn(session)).toEqual(before);
});

test('a player is not moved to a team that does not exist, or onto teams they are not in', async () => {
  const session = await openAppWithPlayers(3);
  const [sam, second, absent] = ['Sam', 'Player 2', 'Player 3'].map(
    (name) => playerNamed(session, name).id,
  );
  await session.makeTeams([sam, second], 2);
  const before = teamsIn(session);

  await expect(session.movePlayer(sam, 3)).rejects.toThrow();
  await expect(session.movePlayer(absent, 1)).rejects.toThrow();

  expect(teamsIn(session)).toEqual(before);
});

test('the latest teams replace the ones before, and other members see them live', async () => {
  const database = createInMemoryDatabase();
  const session = await openAppWithPlayers(4, database);
  const friend = await joinOpenGroup(database, session, 'phone-2');
  const everyone = idsOf(groupIn(session).players);

  await session.makeTeams(everyone, 2);
  expect(teamsIn(friend)).toEqual(teamsIn(session));

  await friend.makeTeams(everyone, 3);
  expect(teamsIn(session)).toHaveLength(3);
  expect(teamsIn(session)).toEqual(teamsIn(friend));

  await friend.movePlayer(everyone[0], 2);
  expect(teamsIn(session)).toEqual(teamsIn(friend));
});

test('a player who is hidden or deleted leaves the current teams', async () => {
  const session = await openAppWithPlayers(4);
  await session.makeTeams(idsOf(groupIn(session).players), 3);

  await session.hidePlayer(playerNamed(session, 'Player 2').id);
  expect(teamsIn(session).flat().sort()).toEqual(['Player 3', 'Player 4', 'Sam']);
  expect(groupIn(session).currentTeams?.canReshuffle).toBe(true);
  await session.reshuffleTeams();
  expect(sizesOf(teamsIn(session))).toEqual([1, 1, 1]);

  await session.deletePlayer(playerNamed(session, 'Player 3').id);
  expect(teamsIn(session).flat().sort()).toEqual(['Player 4', 'Sam']);
  expect(groupIn(session).currentTeams?.canReshuffle).toBe(false);
  await expect(session.reshuffleTeams()).rejects.toThrow();
});

test('the same people can be split again into more or fewer teams', async () => {
  const session = await openAppWithPlayers(8);
  const present = groupIn(session).players.slice(0, 7);
  await session.makeTeams(idsOf(present), 2);

  await session.reshuffleTeams(3);
  expect(sizesOf(teamsIn(session)).sort()).toEqual([2, 2, 3]);
  expect(teamsIn(session).flat().sort()).toEqual(namesOf(present));

  await session.reshuffleTeams(7);
  expect(sizesOf(teamsIn(session))).toEqual([1, 1, 1, 1, 1, 1, 1]);

  const before = teamsIn(session);
  await expect(session.reshuffleTeams(8)).rejects.toThrow();
  await expect(session.reshuffleTeams(1)).rejects.toThrow();
  expect(teamsIn(session)).toEqual(before);
});

/** Opens a group with Sam, Alex, Jo and Pat, and returns their IDs too. */
async function openAppWithFourPlayers(database = createInMemoryDatabase()) {
  const session = await openAppWithGroup(database);
  const sam = playerNamed(session, 'Sam').id;
  const alex = await session.addPlayer('Alex');
  const jo = await session.addPlayer('Jo');
  const pat = await session.addPlayer('Pat');
  return { session, sam, alex, jo, pat };
}

test('a game is recorded by picking players and a winner, without a score', async () => {
  const { session, sam, alex, jo } = await openAppWithFourPlayers();

  await session.recordGame({
    date: '2026-12-20',
    sides: { a: [sam, jo], b: [alex] },
    outcome: 'b',
  });

  expect(groupIn(session).games).toEqual([
    {
      id: expect.any(String),
      date: '2026-12-20',
      sides: {
        a: [playerNamed(session, 'Jo'), playerNamed(session, 'Sam')],
        b: [playerNamed(session, 'Alex')],
      },
      result: 'b',
      score: undefined,
      lastChangedBy: playerNamed(session, 'Sam'),
      laterMatches: [],
    },
  ]);
});

test.each([
  { a: 21, b: 14, result: 'a' },
  { a: 0, b: 7, result: 'b' },
  { a: 10, b: 9, result: 'a' },
  { a: 0, b: 0, result: 'tie' },
])('a score of $a to $b sets the result to $result', async ({ a, b, result }) => {
  const { session, sam, alex } = await openAppWithFourPlayers();

  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: { a, b },
  });

  expect(groupIn(session).games).toMatchObject([{ result, score: { a, b } }]);
});

/** Records a game between two of the current teams, by number, that side A wins. */
async function playTeams(session: ReturnType<typeof openApp>, a: number, b: number) {
  const { teams } = groupIn(session).currentTeams!;
  const sides = { a: idsOf(teams[a - 1].players), b: idsOf(teams[b - 1].players) };
  await session.recordGame({ date: '2026-12-25', sides, outcome: 'a' });
}

function gamesIn(session: ReturnType<typeof openApp>) {
  return groupIn(session).games.map(({ sides, result }) => ({
    a: namesOf(sides.a),
    b: namesOf(sides.b),
    result,
  }));
}

test('a game between two teams has everyone on them, and the teams stay for a rematch', async () => {
  const session = await openAppWithPlayers(5);
  await session.makeTeams(idsOf(groupIn(session).players), 2);
  const [first, second] = teamsIn(session);

  await playTeams(session, 1, 2);
  expect(gamesIn(session)).toEqual([{ a: first, b: second, result: 'a' }]);
  expect(teamsIn(session)).toEqual([first, second]);

  await playTeams(session, 1, 2);
  expect(gamesIn(session)).toEqual([
    { a: first, b: second, result: 'a' },
    { a: first, b: second, result: 'a' },
  ]);
  expect(teamsIn(session)).toEqual([first, second]);
});

test('with 3 or more teams, those who sat out are not in the game', async () => {
  const session = await openAppWithPlayers(7);
  await session.makeTeams(idsOf(groupIn(session).players), 3);
  const [first, second, third] = teamsIn(session);

  await playTeams(session, 3, 1);

  expect(gamesIn(session)).toEqual([{ a: third, b: first, result: 'a' }]);
  expect(teamsIn(session)).toEqual([first, second, third]);
});

test('a team left without players cannot be picked for a game', async () => {
  const session = await openAppWithPlayers(3);
  await session.makeTeams(idsOf(groupIn(session).players), 3);
  const playable = () =>
    groupIn(session).currentTeams!.playable.map(({ number }) => number);
  expect(playable()).toEqual([1, 2, 3]);

  await session.movePlayer(playerNamed(session, teamsIn(session)[1][0]).id, 3);

  expect(playable()).toEqual([1, 3]);
});

test('changing the teams later leaves the sides of recorded games alone', async () => {
  const session = await openAppWithPlayers(6);
  await session.makeTeams(idsOf(groupIn(session).players), 2);
  const [first, second] = teamsIn(session);
  await playTeams(session, 1, 2);

  await session.movePlayer(playerNamed(session, first[0]).id, 2);
  await session.reshuffleTeams(3);

  expect(teamsIn(session)).toHaveLength(3);
  expect(gamesIn(session)).toEqual([{ a: first, b: second, result: 'a' }]);
});

test('today is the calendar date where the phone is', () => {
  const openAt = (time: Date) =>
    openApp(undefined, undefined, undefined, undefined, { now: () => time });

  // Times without a zone are in the phone's own.
  expect(openAt(new Date('2026-03-01T00:00:00')).today()).toBe('2026-03-01');
  expect(openAt(new Date('2026-12-25T23:59:59')).today()).toBe('2026-12-25');
});

test('games are listed newest first, by date and then by when they were recorded', async () => {
  let time = 0;
  const session = openApp(undefined, undefined, undefined, undefined, {
    now: () => new Date(++time),
  });
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  const sam = playerNamed(session, 'Sam').id;
  const alex = await session.addPlayer('Alex');
  const record = (date: string, a: number) =>
    session.recordGame({ date, sides: { a: [sam], b: [alex] }, outcome: { a, b: 0 } });

  await record('2026-12-20', 1);
  await record('2026-12-25', 2);
  await record('2026-12-25', 3);
  await record('2025-12-31', 4);

  expect(groupIn(session).games.map(({ score }) => score?.a)).toEqual([3, 2, 1, 4]);
});

test.each<[string, (ids: Record<'sam' | 'alex' | 'jo', string>) => object]>([
  ['a player on both sides', ({ sam, alex }) => ({ sides: { a: [sam, alex], b: [alex] } })],
  ['a player on one side twice', ({ sam, alex }) => ({ sides: { a: [sam, sam], b: [alex] } })],
  ['an empty side', ({ sam }) => ({ sides: { a: [sam], b: [] } })],
  ['someone who is not a player', ({ sam }) => ({ sides: { a: [sam], b: ['nobody'] } })],
  ['a deleted player', ({ sam, jo }) => ({ sides: { a: [sam], b: [jo] } })],
  ['a negative score', () => ({ outcome: { a: -1, b: 0 } })],
  ['half a point', () => ({ outcome: { a: 1.5, b: 0 } })],
  ['a score that is not a number', () => ({ outcome: { a: NaN, b: 0 } })],
  ['no date', () => ({ date: '' })],
  ['a date that does not exist', () => ({ date: '2026-02-30' })],
])('a game with %s is neither recorded nor saved by editing', async (_, wrongPart) => {
  const { session, sam, alex, jo } = await openAppWithFourPlayers();
  await session.deletePlayer(jo);
  const details = {
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: 'a' as const,
  };
  await session.recordGame(details);
  const { games } = groupIn(session);
  const wrong = { ...details, ...wrongPart({ sam, alex, jo }) };

  await expect(session.recordGame(wrong)).rejects.toThrow();
  await expect(session.editGame(games[0].id, wrong)).rejects.toThrow();

  expect(groupIn(session).games).toEqual(games);
});

test('every part of a saved game can be edited', async () => {
  const { session, sam, alex, jo, pat } = await openAppWithFourPlayers();
  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: 'a',
  });
  const { id } = groupIn(session).games[0];

  await session.editGame(id, { date: '2026-12-24' });
  const sides = { a: [jo, alex], b: [pat] };
  await session.editGame(id, { sides, outcome: { a: 3, b: 6 } });

  const edited = {
    id,
    date: '2026-12-24',
    sides: { a: [{ name: 'Alex' }, { name: 'Jo' }], b: [{ name: 'Pat' }] },
  };
  expect(groupIn(session).games).toMatchObject([
    { ...edited, result: 'b', score: { a: 3, b: 6 } },
  ]);

  // Without a score again, so an old one can't disagree with the winner.
  await session.editGame(id, { sides, outcome: 'tie' });
  expect(groupIn(session).games).toMatchObject([
    { ...edited, result: 'tie', score: undefined },
  ]);
});

test('a game that does not exist is not edited', async () => {
  const session = await openAppWithGroup();

  await expect(session.editGame('nothing', { date: '2026-12-25' })).rejects.toThrow();
});

test('a player with games can only be hidden, and their games stay', async () => {
  const { session, sam, alex, jo } = await openAppWithFourPlayers();
  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: 'a',
  });

  expect(playerNamed(session, 'Alex').canDelete).toBe(false);
  await expect(session.deletePlayer(alex)).rejects.toThrow();
  await session.hidePlayer(alex);

  expect(groupIn(session).games).toMatchObject([
    { sides: { a: [{ name: 'Sam' }], b: [{ name: 'Alex' }] } },
  ]);

  // A hidden player's old games can still be corrected without taking them out.
  const { id } = groupIn(session).games[0];
  await session.editGame(id, { sides: { a: [alex], b: [sam, jo] }, outcome: 'a' });
  expect(groupIn(session).games).toMatchObject([
    { sides: { a: [{ name: 'Alex' }], b: [{ name: 'Jo' }, { name: 'Sam' }] } },
  ]);
});

/** Records a game that Sam wins against Alex, and returns it. */
async function recordGameIn(
  session: ReturnType<typeof openApp>,
  { sam, alex }: { sam: string; alex: string },
  date = '2026-12-25',
) {
  await session.recordGame({ date, sides: { a: [sam], b: [alex] }, outcome: { a: 7, b: 3 } });
  return groupIn(session).games.find((game) => game.date === date)!;
}

const datesOf = (games: { date: string }[]) => games.map(({ date }) => date);

test('a deleted game leaves History and is listed as deleted', async () => {
  const { session, ...ids } = await openAppWithFourPlayers();
  const game = await recordGameIn(session, ids);
  await recordGameIn(session, ids, '2026-12-24');
  expect(groupIn(session).deletedGames).toEqual([]);

  await session.deleteGame(game.id);

  expect(datesOf(groupIn(session).games)).toEqual(['2026-12-24']);
  expect(groupIn(session).deletedGames).toEqual([game]);
});

test('the last game deleted is listed first, whenever it was played', async () => {
  let time = 0;
  const session = openApp(undefined, undefined, undefined, undefined, {
    now: () => new Date(++time),
  });
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  const ids = { sam: playerNamed(session, 'Sam').id, alex: await session.addPlayer('Alex') };
  const older = await recordGameIn(session, ids, '2026-12-20');
  const newest = await recordGameIn(session, ids, '2026-12-25');
  const middle = await recordGameIn(session, ids, '2026-12-22');

  await session.deleteGame(newest.id);
  await session.deleteGame(older.id);
  await session.deleteGame(middle.id);

  expect(datesOf(groupIn(session).deletedGames)).toEqual([
    '2026-12-22',
    '2026-12-20',
    '2026-12-25',
  ]);
});

test('any member can restore a deleted game, with its date, sides and result unchanged', async () => {
  const { session, friend, sam, alex } = await openTwoPhones();
  const game = await recordGameIn(session, { sam, alex }, '2026-12-20');
  await recordGameIn(session, { sam, alex }, '2026-12-24');
  await session.deleteGame(game.id);
  expect(groupIn(friend).deletedGames).toMatchObject([{ lastChangedBy: { name: 'Sam' } }]);

  await friend.restoreGame(game.id);

  expect(datesOf(groupIn(session).games)).toEqual(['2026-12-24', '2026-12-20']);
  expect(groupIn(session).games[1]).toEqual({
    ...game,
    lastChangedBy: playerNamed(session, 'Alex'),
  });
  expect(groupIn(session).deletedGames).toEqual([]);
});

test('a deleted game is not edited or deleted, and only a deleted one is restored', async () => {
  const { session, ...ids } = await openAppWithFourPlayers();
  const { id } = await recordGameIn(session, ids);
  await expect(session.restoreGame(id)).rejects.toThrow();
  await session.deleteGame(id);

  await expect(session.editGame(id, { date: '2026-12-24' })).rejects.toThrow();
  await expect(session.deleteGame(id)).rejects.toThrow();
  await expect(session.restoreGame('nothing')).rejects.toThrow();

  expect(groupIn(session)).toMatchObject({
    games: [],
    deletedGames: [{ id, date: '2026-12-25' }],
  });
});

test('a player whose only game is deleted cannot be deleted, so it can be restored', async () => {
  const { session, ...ids } = await openAppWithFourPlayers();
  const { id } = await recordGameIn(session, ids);
  await session.deleteGame(id);

  expect(playerNamed(session, 'Alex').canDelete).toBe(false);
  await expect(session.deletePlayer(ids.alex)).rejects.toThrow();
  await session.hidePlayer(ids.alex);

  await session.restoreGame(id);
  expect(groupIn(session).games).toMatchObject([
    { sides: { a: [{ name: 'Sam' }], b: [{ name: 'Alex' }] } },
  ]);
});

const withNames = (leaderboard: LeaderboardRow[]) =>
  leaderboard.map(({ player, ...record }) => ({ name: player.name, ...record }));

const leaderboardIn = (session: ReturnType<typeof openApp>) =>
  withNames(groupIn(session).leaderboard);

/** Records games between two players, given as the outcome for the first of them. */
async function recordResults(
  session: ReturnType<typeof openApp>,
  a: string,
  b: string,
  outcomes: GameDetails['outcome'][],
) {
  for (const outcome of outcomes) {
    await session.recordGame({ date: '2026-12-25', sides: { a: [a], b: [b] }, outcome });
  }
}

test('the leaderboard counts results, with a tie as half a win in win percentage', async () => {
  const { session, sam, alex } = await openAppWithFourPlayers();

  await recordResults(session, sam, alex, ['a', { a: 7, b: 3 }, 'b', 'tie']);

  expect(leaderboardIn(session)).toEqual([
    { name: 'Sam', rank: 1, wins: 2, losses: 1, ties: 1, gamesPlayed: 4, winPercentage: 62.5 },
    { name: 'Alex', rank: 2, wins: 1, losses: 2, ties: 1, gamesPlayed: 4, winPercentage: 37.5 },
  ]);
});

test('the leaderboard is ordered by wins, and equal wins by win percentage', async () => {
  const { session, sam, alex, jo, pat } = await openAppWithFourPlayers();

  // Alex wins 2 of 5, Jo 2 of 3 and Pat 1 of 1.
  await recordResults(session, alex, sam, ['a', 'a', 'b', 'b', 'b']);
  await recordResults(session, jo, sam, ['a', 'a', 'b']);
  await recordResults(session, pat, sam, ['a']);

  expect(leaderboardIn(session)).toMatchObject([
    { name: 'Sam', rank: 1, wins: 4 },
    { name: 'Jo', rank: 2, wins: 2, gamesPlayed: 3 },
    { name: 'Alex', rank: 3, wins: 2, gamesPlayed: 5 },
    { name: 'Pat', rank: 4, wins: 1, winPercentage: 100 },
  ]);
});

test('players equal on wins and win percentage share a rank, and the next is skipped', async () => {
  const { session, sam, alex, jo, pat } = await openAppWithFourPlayers();

  await recordResults(session, sam, pat, ['a', 'a', 'b']);
  await recordResults(session, jo, pat, ['a', 'a', 'tie', 'tie', 'b', 'b']);
  await recordResults(session, alex, pat, ['a', 'a', 'b']);

  // Pat has 4 wins, and Jo has 2 wins and 2 ties in 6 games.
  expect(leaderboardIn(session)).toMatchObject([
    { name: 'Pat', rank: 1 },
    { name: 'Alex', rank: 2, wins: 2 },
    { name: 'Sam', rank: 2, wins: 2 },
    { name: 'Jo', rank: 4, wins: 2, winPercentage: 50 },
  ]);
});

test('hidden players with games are on the leaderboard, and players without games are not', async () => {
  const { session, sam, alex, jo } = await openAppWithFourPlayers();
  await recordResults(session, alex, sam, ['a']);

  await session.hidePlayer(alex);
  await session.hidePlayer(jo);

  expect(leaderboardIn(session)).toMatchObject([{ name: 'Alex' }, { name: 'Sam' }]);
});

test('everyone’s leaderboard follows games as they are recorded, edited, deleted and restored', async () => {
  const { session, friend, sam, alex } = await openTwoPhones();
  const winsOnFriendsPhone = () =>
    leaderboardIn(friend).map(({ name, wins, gamesPlayed }) => [name, wins, gamesPlayed]);
  expect(winsOnFriendsPhone()).toEqual([]);

  const { id } = await recordGameIn(session, { sam, alex });
  expect(winsOnFriendsPhone()).toEqual([['Sam', 1, 1], ['Alex', 0, 1]]);

  await session.editGame(id, { sides: { a: [sam], b: [alex] }, outcome: 'b' });
  expect(winsOnFriendsPhone()).toEqual([['Alex', 1, 1], ['Sam', 0, 1]]);

  await session.deleteGame(id);
  expect(winsOnFriendsPhone()).toEqual([]);

  await session.restoreGame(id);
  expect(winsOnFriendsPhone()).toEqual([['Alex', 1, 1], ['Sam', 0, 1]]);
});

test('players with different records but equal wins and win percentage share a rank', async () => {
  const { session, sam, alex, jo } = await openAppWithFourPlayers();

  // Ties worth half a win leave Alex at 50%, as if they had never been played.
  await recordResults(session, sam, jo, ['a', 'a', 'b', 'b']);
  await recordResults(session, alex, jo, ['a', 'a', 'b', 'b', 'tie', 'tie']);

  expect(leaderboardIn(session)).toMatchObject([
    { name: 'Jo', rank: 1 },
    { name: 'Alex', rank: 2, wins: 2, ties: 2, winPercentage: 50 },
    { name: 'Sam', rank: 2, wins: 2, ties: 0, winPercentage: 50 },
  ]);
});

test('a game counts for everyone on both sides, and correcting who played moves it', async () => {
  const { session, sam, alex, jo, pat } = await openAppWithFourPlayers();
  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam, alex], b: [jo, pat] },
    outcome: 'a',
  });
  expect(leaderboardIn(session)).toMatchObject([
    { name: 'Alex', rank: 1, wins: 1, losses: 0 },
    { name: 'Sam', rank: 1, wins: 1, losses: 0 },
    { name: 'Jo', rank: 3, wins: 0, losses: 1 },
    { name: 'Pat', rank: 3, wins: 0, losses: 1 },
  ]);

  const { id } = groupIn(session).games[0];
  await session.editGame(id, { sides: { a: [sam, jo], b: [pat] }, outcome: 'a' });

  expect(leaderboardIn(session)).toMatchObject([
    { name: 'Jo', wins: 1, losses: 0 },
    { name: 'Sam', wins: 1, losses: 0 },
    { name: 'Pat', wins: 0, losses: 1 },
  ]);
});

/**
 * Opens a group where Sam beat Alex on each date, on a phone where it is `today`
 * until `setToday` is called.
 */
async function openAppWithGamesOn(dates: string[], today: string) {
  let date = today;
  const session = openApp(undefined, undefined, undefined, undefined, {
    now: () => new Date(`${date}T12:00:00`),
  });
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  const sam = playerNamed(session, 'Sam').id;
  const alex = await session.addPlayer('Alex');
  await session.addPlayer('Jo');
  for (const played of dates) {
    await session.recordGame({ date: played, sides: { a: [sam], b: [alex] }, outcome: 'a' });
  }
  const setToday = (next: string) => {
    date = next;
  };
  return { session, alex, setToday };
}

test('the past week counts games from the same weekday last week to today', async () => {
  const { session } = await openAppWithGamesOn(
    ['2026-12-19', '2026-12-20', '2026-12-27', '2026-12-28'],
    '2026-12-27',
  );

  const { rows, from } = session.leaderboardFor('week');

  expect(from).toBe('2026-12-20');
  // Jo has no games, so isn't listed.
  expect(withNames(rows)).toEqual([
    { name: 'Sam', rank: 1, wins: 2, losses: 0, ties: 0, gamesPlayed: 2, winPercentage: 100 },
    { name: 'Alex', rank: 2, wins: 0, losses: 2, ties: 0, gamesPlayed: 2, winPercentage: 0 },
  ]);
});

test.each([
  ['week', '2026-12-27', '2026-12-20', '2026-12-19'],
  ['month', '2026-12-27', '2026-11-27', '2026-11-26'],
  ['year', '2026-12-27', '2025-12-27', '2025-12-26'],
  // Across a new year.
  ['week', '2027-01-03', '2026-12-27', '2026-12-26'],
  ['month', '2027-01-15', '2026-12-15', '2026-12-14'],
  // The day doesn't exist, so the last one of that month is used.
  ['month', '2026-03-31', '2026-02-28', '2026-02-27'],
  ['month', '2028-03-31', '2028-02-29', '2028-02-28'],
  ['month', '2026-07-31', '2026-06-30', '2026-06-29'],
  ['year', '2028-02-29', '2027-02-28', '2027-02-27'],
] as const)(
  'the past %s on %s starts on %s, and leaves out the day before',
  async (period, today, first, dayBefore) => {
    const { session } = await openAppWithGamesOn([dayBefore, first, today], today);

    const { rows, from } = session.leaderboardFor(period);

    expect(from).toBe(first);
    expect(withNames(rows)).toMatchObject([
      { name: 'Sam', wins: 2 },
      { name: 'Alex', losses: 2 },
    ]);
  },
);

test('games dated later than today count only in all time', async () => {
  const { session } = await openAppWithGamesOn(['2026-12-28'], '2026-12-27');

  for (const period of ['week', 'month', 'year'] as const) {
    expect(session.leaderboardFor(period).rows).toEqual([]);
  }
  const allTime = session.leaderboardFor('all');
  expect(allTime.from).toBeUndefined();
  expect(allTime.rows).toEqual(groupIn(session).leaderboard);
  expect(withNames(allTime.rows)).toMatchObject([{ name: 'Sam', wins: 1 }, { name: 'Alex' }]);
});

test('a period without games lists nobody, and still says when it starts', async () => {
  const { session } = await openAppWithGamesOn(['2026-12-01'], '2026-12-27');

  expect(session.leaderboardFor('week')).toEqual({ rows: [], from: '2026-12-20' });
});

test('a period moves on when a new day starts while the app is open', async () => {
  const { session, setToday } = await openAppWithGamesOn(
    ['2026-12-20', '2026-12-28'],
    '2026-12-27',
  );
  expect(session.leaderboardFor('week').from).toBe('2026-12-20');

  setToday('2026-12-28');

  const { rows, from } = session.leaderboardFor('week');
  expect(from).toBe('2026-12-21');
  // The game of the new day counts, and the one a week before the old day doesn't.
  expect(withNames(rows)).toMatchObject([
    { name: 'Sam', wins: 1 },
    { name: 'Alex', losses: 1 },
  ]);
});

test('a period lists hidden players and leaves out deleted games', async () => {
  const { session, alex } = await openAppWithGamesOn(
    ['2026-12-25', '2026-12-26'],
    '2026-12-27',
  );
  await session.hidePlayer(alex);

  await session.deleteGame(groupIn(session).games[0].id);

  expect(withNames(session.leaderboardFor('week').rows)).toMatchObject([
    { name: 'Sam', wins: 1 },
    { name: 'Alex', losses: 1 },
  ]);
});

test('starting totals count in all time, but not in a period', async () => {
  const { session, sam, alex, jo } = await openAppWithFourPlayers();
  await recordResults(session, sam, alex, ['a']);

  await session.setStartingTotals(alex, { wins: 4, losses: 1, ties: 2 });
  await session.setStartingTotals(jo, { wins: 0, losses: 3, ties: 0 });

  // Alex also lost a game. Jo has only starting totals.
  expect(leaderboardIn(session)).toEqual([
    { name: 'Alex', rank: 1, wins: 4, losses: 2, ties: 2, gamesPlayed: 8, winPercentage: 62.5 },
    { name: 'Sam', rank: 2, wins: 1, losses: 0, ties: 0, gamesPlayed: 1, winPercentage: 100 },
    { name: 'Jo', rank: 3, wins: 0, losses: 3, ties: 0, gamesPlayed: 3, winPercentage: 0 },
  ]);
  expect(withNames(session.leaderboardFor('week').rows)).toEqual([
    { name: 'Sam', rank: 1, wins: 1, losses: 0, ties: 0, gamesPlayed: 1, winPercentage: 100 },
    { name: 'Alex', rank: 2, wins: 0, losses: 1, ties: 0, gamesPlayed: 1, winPercentage: 0 },
  ]);
});

test('any member can enter starting totals, and correct them later', async () => {
  const { session, friend, sam } = await openTwoPhones();

  await friend.setStartingTotals(sam, { wins: 12, losses: 3, ties: 0 });
  expect(playerNamed(session, 'Sam').startingTotals).toEqual({ wins: 12, losses: 3, ties: 0 });

  await session.setStartingTotals(sam, { wins: 2, losses: 3, ties: 0 });
  expect(leaderboardIn(friend)).toMatchObject([{ name: 'Sam', wins: 2, gamesPlayed: 5 }]);

  await session.setStartingTotals(sam, { wins: 0, losses: 0, ties: 0 });
  expect(leaderboardIn(friend)).toEqual([]);
});

test('a hidden player with starting totals is on the leaderboard', async () => {
  const { session, alex } = await openAppWithFourPlayers();
  await session.setStartingTotals(alex, { wins: 1, losses: 0, ties: 0 });

  await session.hidePlayer(alex);

  expect(leaderboardIn(session)).toMatchObject([{ name: 'Alex', wins: 1 }]);
});

test.each([
  ['negative', -1],
  ['not whole', 1.5],
  ['not a number', NaN],
])('starting totals are refused when one is %s', async (_, losses) => {
  const { session, sam } = await openAppWithFourPlayers();

  await expect(
    session.setStartingTotals(sam, { wins: 1, losses, ties: 0 }),
  ).rejects.toThrow();

  expect(leaderboardIn(session)).toEqual([]);
});

test('a player with starting totals cannot be deleted until they are cleared', async () => {
  const { session, alex } = await openAppWithFourPlayers();
  await session.setStartingTotals(alex, { wins: 0, losses: 0, ties: 1 });
  expect(playerNamed(session, 'Alex').canDelete).toBe(false);
  await expect(session.deletePlayer(alex)).rejects.toThrow();

  await session.setStartingTotals(alex, { wins: 0, losses: 0, ties: 0 });
  await session.deletePlayer(alex);

  expect(namesOf(groupIn(session).players)).toEqual(['Jo', 'Pat', 'Sam']);
});

test('a game can be deleted and restored without signal', async () => {
  const { phone, session, friend, sam, alex } = await openTwoPhones();
  const { id } = await recordGameIn(session, { sam, alex });
  phone.loseSignal();

  await session.deleteGame(id);
  expect(groupIn(session).games).toEqual([]);
  expect(groupIn(friend).games).toHaveLength(1);
  phone.regainSignal();
  expect(groupIn(friend).games).toEqual([]);

  phone.loseSignal();
  await session.restoreGame(id);
  expect(groupIn(session).games).toHaveLength(1);
  phone.regainSignal();
  expect(groupIn(friend).games).toHaveLength(1);
});

test('two people deleting the same game is not a refused change', async () => {
  const { phone, session, friend, sam, alex } = await openTwoPhones();
  const { id } = await recordGameIn(session, { sam, alex });
  phone.loseSignal();
  await session.deleteGame(id);
  await friend.deleteGame(id);

  phone.regainSignal();
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(groupStateOf(session).wasChangeRefused).toBe(false);
  expect(groupIn(friend).deletedGames).toMatchObject([{ id }]);
});

test('two phones see each other’s games, and who last changed them', async () => {
  const database = createInMemoryDatabase();
  const { session, sam, alex: otherAlex, jo } = await openAppWithFourPlayers(database);
  await session.renamePlayer(otherAlex, 'Lee');
  const friend = await joinOpenGroup(database, session, 'phone-2');

  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [jo] },
    outcome: 'a',
  });
  const [game] = groupIn(friend).games;
  expect(game).toMatchObject({
    sides: { a: [{ name: 'Sam', isYou: false }], b: [{ name: 'Jo' }] },
    lastChangedBy: { name: 'Sam' },
  });

  // Changes to different parts of the same game are both kept.
  await Promise.all([
    session.editGame(game.id, { date: '2026-12-24' }),
    friend.editGame(game.id, {
      sides: { a: [sam], b: [jo] },
      outcome: { a: 1, b: 2 },
    }),
  ]);

  for (const phone of [session, friend]) {
    expect(groupIn(phone).games).toMatchObject([
      { date: '2026-12-24', result: 'b', lastChangedBy: { name: 'Alex' } },
    ]);
  }
});

test('two corrections of the same mistake don’t combine into a wrong result', async () => {
  const database = createInMemoryDatabase();
  const { session, sam, jo } = await openAppWithFourPlayers(database);
  await session.renamePlayer(playerNamed(session, 'Alex').id, 'Lee');
  const friend = await joinOpenGroup(database, session, 'phone-2');
  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [jo] },
    outcome: 'a',
  });
  const { id } = groupIn(session).games[0];

  // Jo won. One phone swaps the sides, and the other changes who won.
  await Promise.all([
    session.editGame(id, { sides: { a: [jo], b: [sam] }, outcome: 'a' }),
    friend.editGame(id, { sides: { a: [sam], b: [jo] }, outcome: 'b' }),
  ]);

  const [{ sides, result }] = groupIn(session).games;
  expect(result === 'tie' ? [] : namesOf(sides[result])).toEqual(['Jo']);
});

test('a player hidden while a game is being entered can still be in it', async () => {
  const { session, sam, alex } = await openAppWithFourPlayers();
  await session.hidePlayer(alex);

  await session.recordGame({
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: 'a',
  });

  expect(groupIn(session).games).toMatchObject([{ sides: { b: [{ name: 'Alex' }] } }]);
});

/** Two people in one group. The first one's phone can lose its signal. */
async function openTwoPhones() {
  const database = createInMemoryDatabase();
  let phone!: InMemoryPhone;
  const session = openApp({ connect: (userId) => (phone = database.connect(userId)) });
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  const friend = await joinOpenGroup(database, session, 'phone-2');
  const sam = playerNamed(session, 'Sam').id;
  const alex = playerNamed(session, 'Alex').id;
  const game: GameDetails = {
    date: '2026-12-25',
    sides: { a: [sam], b: [alex] },
    outcome: 'a',
  };
  return { database, phone, session, friend, sam, alex, game };
}

test('a game can be recorded and edited without signal, and is shared on reconnecting', async () => {
  const { phone, session, friend, game } = await openTwoPhones();
  phone.loseSignal();

  await session.recordGame(game);
  await session.editGame(groupIn(session).games[0].id, { date: '2026-12-24' });

  expect(groupIn(session).games).toMatchObject([{ date: '2026-12-24', result: 'a' }]);
  expect(groupIn(friend).games).toEqual([]);

  phone.regainSignal();
  expect(groupIn(friend).games).toMatchObject([{ date: '2026-12-24', result: 'a' }]);
});

function groupStateOf(session: ReturnType<typeof openApp>) {
  const state = session.getState();
  if (state.status !== 'group') throw new Error(`The session is ${state.status}`);
  return state;
}

test('the app says when changes on this phone haven’t been shared', async () => {
  const { phone, session, friend, game } = await openTwoPhones();
  expect(groupStateOf(session).hasUnsharedChanges).toBe(false);

  phone.loseSignal();
  expect(groupStateOf(session).hasUnsharedChanges).toBe(false);
  await session.recordGame(game);
  expect(groupStateOf(session).hasUnsharedChanges).toBe(true);
  expect(groupStateOf(friend).hasUnsharedChanges).toBe(false);

  phone.regainSignal();
  expect(groupStateOf(session).hasUnsharedChanges).toBe(false);
});

test('when two people change the same thing, the last change to arrive wins', async () => {
  const { phone, session, friend, alex } = await openTwoPhones();
  phone.loseSignal();
  await session.renamePlayer(alex, 'Alexander');
  await friend.renamePlayer(alex, 'Alexandra');

  phone.regainSignal();

  for (const each of [session, friend]) {
    expect(namesOf(groupIn(each).players)).toEqual(['Alexander', 'Sam']);
  }
});

test('a change the database refuses is undone, and the app says so', async () => {
  const { phone, session, friend } = await openTwoPhones();
  const jo = await session.addPlayer('Jo');
  phone.loseSignal();
  await session.renamePlayer(jo, 'Joanna');
  await friend.deletePlayer(jo);
  expect(groupStateOf(session).wasChangeRefused).toBe(false);

  phone.regainSignal();
  await until(session, 'group', ({ wasChangeRefused }) => wasChangeRefused);
  expect(namesOf(groupIn(session).players)).toEqual(['Alex', 'Sam']);

  session.dismissRefusedChange();
  expect(groupStateOf(session).wasChangeRefused).toBe(false);
});

test('deleting, and creating a group, need signal and are not done later', async () => {
  const { phone, session } = await openTwoPhones();
  const jo = await session.addPlayer('Jo');
  phone.loseSignal();

  await expect(session.deletePlayer(jo)).rejects.toThrow();
  await expect(session.deleteGroup()).rejects.toThrow();
  const names = { type: 'basic', groupName: 'Basketball', playerName: 'Sam' } as const;
  await expect(session.createGroup(names)).rejects.toThrow();
  expect(groupStateOf(session).hasUnsharedChanges).toBe(false);

  phone.regainSignal();
  expect(namesOf(groupIn(session).players)).toEqual(['Alex', 'Jo', 'Sam']);
  expect(namesOf(groupStateOf(session).groups)).toEqual(['Sunday Football']);
});

test('opening an invite without signal says so, and continues with signal', async () => {
  const database = createInMemoryDatabase();
  const link = await inviteLinkFrom(await openAppWithGroup(database));
  const phone = database.connect('phone-2');
  phone.loseSignal();
  const friend = openApp({ connect: () => phone }, 'phone-2', createDevice(), link);
  expect(await until(friend, 'loading')).toMatchObject({ isOpeningInvite: true });

  phone.regainSignal();
  await until(friend, 'invited');
});

test('while another group can’t be loaded, the person can open their others', async () => {
  const database = createInMemoryDatabase();
  const unloaded = new Set<string>();
  const connect = (userId: string): Storage => {
    const storage = database.connect(userId);
    return {
      ...storage,
      watchGroup: (groupId, onData, onError) =>
        unloaded.has(groupId) ? () => {} : storage.watchGroup(groupId, onData, onError),
    };
  };
  const session = openApp({ connect });
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  const { group: football } = await untilOpen(session, 'Sunday Football');
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Sam' });
  const { group: basketball } = await untilOpen(session, 'Basketball');
  unloaded.add(football.id);

  session.openGroup(football.id);

  const { otherGroups } = await until(session, 'loading');
  expect(otherGroups).toEqual([
    { id: basketball.id, name: 'Basketball', type: 'basic' },
  ]);

  // The same goes for opening the app again.
  const lastGroup = createDevice();
  lastGroup.save(football.id);
  const reopened = openApp({ connect }, 'phone-1', lastGroup);
  await until(reopened, 'loading', (state) => state.otherGroups.length === 1);

  session.openGroup(basketball.id);
  await untilOpen(session, 'Basketball');
});

test('a pasted invite link opens the invite, and anything else is turned down', async () => {
  const database = createInMemoryDatabase();
  const link = await inviteLinkFrom(await openAppWithGroup(database));
  const friend = openApp(database, 'phone-2');
  await until(friend, 'no-group');

  expect(friend.openInviteLink('Sunday Football')).toBe(false);
  expect(friend.openInviteLink('https://braket.example/')).toBe(false);
  expect(friend.getState().status).toBe('no-group');

  expect(friend.openInviteLink(` ${link}\n`)).toBe(true);
  await until(friend, 'invited');
});

/** A team for each player, named after them. */
function onePlayerTeams(session: ReturnType<typeof openApp>) {
  return groupIn(session).players.map(({ id, name }) => ({ name, playerIds: [id] }));
}

/** Opens a group with a player for each team, and a bracket between them. */
async function openAppWithBracket(teamCount: number, database = createInMemoryDatabase()) {
  const session = await openAppWithPlayers(teamCount, database);
  const teams = onePlayerTeams(session);
  const id = await session.createBracket({ name: 'Christmas Cup', teams });
  return { session, id, teams };
}

function bracketIn(session: ReturnType<typeof openApp>, bracketId: string) {
  const bracket = groupIn(session).brackets.find(({ id }) => id === bracketId);
  if (!bracket) throw new Error(`There is no bracket ${bracketId}`);
  return bracket;
}

const MATCHES_IN_4 = [
  [1, 4],
  [2, 3],
];
const MATCHES_IN_8 = [
  [1, 8],
  [4, 5],
  [2, 7],
  [3, 6],
];
const MATCHES_IN_16 = [
  [1, 16],
  [8, 9],
  [4, 13],
  [5, 12],
  [2, 15],
  [7, 10],
  [3, 14],
  [6, 11],
];

// A position with no team is a bye for the other.
test.each([
  { teams: 3, byes: 1, rounds: [2, 1], positions: MATCHES_IN_4 },
  { teams: 4, byes: 0, rounds: [2, 1], positions: MATCHES_IN_4 },
  { teams: 5, byes: 3, rounds: [4, 2, 1], positions: MATCHES_IN_8 },
  { teams: 6, byes: 2, rounds: [4, 2, 1], positions: MATCHES_IN_8 },
  { teams: 7, byes: 1, rounds: [4, 2, 1], positions: MATCHES_IN_8 },
  { teams: 8, byes: 0, rounds: [4, 2, 1], positions: MATCHES_IN_8 },
  { teams: 9, byes: 7, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
  { teams: 10, byes: 6, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
  { teams: 11, byes: 5, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
  { teams: 12, byes: 4, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
  { teams: 13, byes: 3, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
  { teams: 14, byes: 2, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
  { teams: 15, byes: 1, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
  { teams: 16, byes: 0, rounds: [8, 4, 2, 1], positions: MATCHES_IN_16 },
])(
  'a bracket of $teams teams gives the top $byes a bye and keeps the top two apart',
  async ({ teams: teamCount, byes, rounds, positions }) => {
    const { session, id, teams } = await openAppWithBracket(teamCount);

    const bracket = bracketIn(session, id);

    expect(bracket.name).toBe('Christmas Cup');
    expect(namesOf(bracket.teams).sort()).toEqual(namesOf(teams).sort());
    expect(bracket.rounds.map((matches) => matches.length)).toEqual(rounds);
    const [first, second = []] = bracket.rounds;
    const nameAt = (position: number) => bracket.teams[position - 1]?.name;
    expect(first.map(({ sides }) => [sides.a?.name, sides.b?.name])).toEqual(
      positions.map((match) => match.map(nameAt)),
    );
    const resting = first.filter(({ isBye }) => isBye).map(({ sides }) => sides.a!.name);
    expect(resting.sort()).toEqual(namesOf(bracket.teams.slice(0, byes)).sort());
    // Only those with a bye are in the second round already.
    const inSecond = second.flatMap(({ sides }) => [sides.a, sides.b]);
    expect(inSecond.map((team) => team?.name)).toEqual(
      first.map(({ isBye, sides }) => (isBye ? sides.a?.name : undefined)),
    );
  },
);

test.each([
  ['2 teams', [['Sam'], ['Player 2']], /3 to 16 teams/],
  ['a team without players', [['Sam'], ['Player 2'], []], /needs a player/],
  [
    'someone on two teams',
    [['Sam'], ['Player 2', 'Player 3'], ['Player 3']],
    /only be on one team/,
  ],
  [
    'someone listed twice on a team',
    [['Sam'], ['Player 2'], ['Player 3', 'Player 3']],
    /only be on one team/,
  ],
  ['someone who is not in the group', [['Sam'], ['Player 2'], ['stranger']], /in the group/],
])('a bracket is not made with %s', async (_, teams, reason) => {
  const session = await openAppWithPlayers(3);
  const idOf = (name: string) => (name === 'stranger' ? name : playerNamed(session, name).id);

  await expect(
    session.createBracket({
      name: 'Christmas Cup',
      teams: teams.map((names, index) => ({
        name: `Team ${index + 1}`,
        playerIds: names.map(idOf),
      })),
    }),
  ).rejects.toThrow(reason);

  expect(groupIn(session).brackets).toEqual([]);
});

test('a bracket is not made with 17 teams or a blank name', async () => {
  const session = await openAppWithPlayers(17);
  const teams = onePlayerTeams(session);

  await expect(session.createBracket({ name: 'Christmas Cup', teams })).rejects.toThrow(
    /3 to 16 teams/,
  );
  await expect(
    session.createBracket({ name: ' ', teams: teams.slice(0, 16) }),
  ).rejects.toThrow();

  expect(groupIn(session).brackets).toEqual([]);
});

test('the current teams can be put in a bracket, which later changes to them leave alone', async () => {
  const session = await openAppWithPlayers(7);
  await session.makeTeams(idsOf(groupIn(session).players), 3);
  const made = teamsIn(session);

  const id = await session.createBracket({
    name: 'Christmas Cup',
    teams: groupIn(session).currentTeams!.playable.map(({ number, players }) => ({
      name: `Team ${number}`,
      playerIds: idsOf(players),
    })),
  });
  await session.movePlayer(playerNamed(session, made[0][0]).id, 2);

  const teams = [...bracketIn(session, id).teams].sort((a, b) => a.name.localeCompare(b.name));
  expect(namesOf(teams)).toEqual(['Team 1', 'Team 2', 'Team 3']);
  expect(teams.map(({ players }) => namesOf(players))).toEqual(made);
});

test('the latest bracket is listed first', async () => {
  let time = Date.parse('2026-12-25T12:00:00Z');
  const session = openApp(undefined, 'phone-1', createDevice(), undefined, {
    now: () => new Date((time += 1000)),
  });
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  await session.addPlayer('Alex');
  await session.addPlayer('Jo');
  const teams = onePlayerTeams(session);

  await session.createBracket({ name: 'First Cup', teams });
  await session.createBracket({ name: 'Second Cup', teams });

  expect(namesOf(groupIn(session).brackets)).toEqual(['Second Cup', 'First Cup']);
});

test('the order of a bracket is random and can be redrawn', async () => {
  const { session, id, teams } = await openAppWithBracket(8);
  const orders = new Set([namesOf(bracketIn(session, id).teams).join()]);
  // Drawn from the start, rather than in the order the teams were entered.
  expect(orders).not.toContain(namesOf(teams).join());

  for (let draw = 0; draw < 5; draw++) {
    await session.redrawBracket(id);

    const redrawn = bracketIn(session, id);
    expect(namesOf(redrawn.teams).sort()).toEqual(namesOf(teams).sort());
    orders.add(namesOf(redrawn.teams).join());
  }

  expect(orders.size).toBeGreaterThan(3);
});

test('two teams in a bracket can swap places, and the bye goes with the place', async () => {
  const { session, id } = await openAppWithBracket(5);
  const [first, second, third, fourth, fifth] = bracketIn(session, id).teams;

  await session.swapBracketTeams(id, first.id, fifth.id);

  const swapped = bracketIn(session, id);
  expect(swapped.teams).toEqual([fifth, second, third, fourth, first]);
  expect(swapped.rounds[0]).toEqual([
    { sides: { a: fifth }, isBye: true },
    { sides: { a: fourth, b: first }, isBye: false },
    { sides: { a: second }, isBye: true },
    { sides: { a: third }, isBye: true },
  ]);
  await expect(session.swapBracketTeams(id, first.id, 'no-team')).rejects.toThrow();
  await expect(session.swapBracketTeams('no-bracket', first.id, fifth.id)).rejects.toThrow();
  await expect(session.redrawBracket('no-bracket')).rejects.toThrow();
  expect(bracketIn(session, id)).toEqual(swapped);
});

test('every member sees and can change a bracket', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  const friend = await joinOpenGroup(database, session, 'phone-2');
  expect(namesOf(bracketIn(friend, id).teams)).toEqual(
    namesOf(bracketIn(session, id).teams),
  );
  const [first, second, ...others] = bracketIn(friend, id).teams;

  await friend.swapBracketTeams(id, first.id, second.id);

  expect(namesOf(bracketIn(session, id).teams)).toEqual(
    namesOf([second, first, ...others]),
  );
});

test('a player in a bracket can be hidden but not deleted, and stays in it', async () => {
  const { session, id } = await openAppWithBracket(3);
  const player = playerNamed(session, 'Player 2');

  expect(player.canDelete).toBe(false);
  await expect(session.deletePlayer(player.id)).rejects.toThrow();
  await session.hidePlayer(player.id);

  const everyone = bracketIn(session, id).teams.flatMap(({ players }) => players);
  expect(namesOf(everyone).sort()).toEqual(['Player 2', 'Player 3', 'Sam']);
});

test('a bracket can be made and changed without signal', async () => {
  const phone = createInMemoryDatabase().connect('phone-1');
  const session = await openAppWithPlayers(3, { connect: () => phone });
  const teams = onePlayerTeams(session);
  phone.loseSignal();

  const id = await session.createBracket({ name: 'Christmas Cup', teams });
  const [first, second, third] = bracketIn(session, id).teams;
  await session.swapBracketTeams(id, first.id, third.id);
  phone.regainSignal();
  await until(session, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(bracketIn(session, id).teams).toEqual([third, second, first]);
});

/** Records every match that can be played, round by round, that side A wins. */
async function playToChampion(session: ReturnType<typeof openApp>, bracketId: string) {
  for (const [round, matches] of bracketIn(session, bracketId).rounds.entries()) {
    for (const [slot, { isBye }] of matches.entries()) {
      if (!isBye) await session.recordMatch(bracketId, { round, slot }, { winner: 'a' });
    }
  }
}

// Side A always has the better position, so the top one wins them all.
test.each([
  { teams: 3, championPlays: 1 },
  { teams: 4, championPlays: 2 },
  { teams: 5, championPlays: 2 },
  { teams: 6, championPlays: 2 },
  { teams: 7, championPlays: 2 },
  { teams: 8, championPlays: 3 },
  { teams: 9, championPlays: 3 },
  { teams: 10, championPlays: 3 },
  { teams: 11, championPlays: 3 },
  { teams: 12, championPlays: 3 },
  { teams: 13, championPlays: 3 },
  { teams: 14, championPlays: 3 },
  { teams: 15, championPlays: 3 },
  { teams: 16, championPlays: 4 },
])(
  'a bracket of $teams teams is played to a champion, and only games played count',
  async ({ teams: teamCount, championPlays }) => {
    const { session, id } = await openAppWithBracket(teamCount);
    const [top] = bracketIn(session, id).teams;
    expect(bracketIn(session, id).champion).toBeUndefined();

    await playToChampion(session, id);

    expect(bracketIn(session, id).champion).toEqual(top);
    // Everyone but the champion is knocked out by one game.
    expect(groupIn(session).games).toHaveLength(teamCount - 1);
    const rows = leaderboardIn(session);
    expect(rows[0]).toMatchObject({ name: top.name, wins: championPlays, losses: 0 });
    expect(rows.slice(1).map(({ losses }) => losses)).toEqual(Array(teamCount - 1).fill(1));
  },
);

const FIRST = { round: 0, slot: 0 };
const SECOND = { round: 0, slot: 1 };
const FINAL = { round: 1, slot: 0 };

function matchIn(
  session: ReturnType<typeof openApp>,
  bracketId: string,
  { round, slot }: { round: number; slot: number },
) {
  return bracketIn(session, bracketId).rounds[round][slot];
}

test('the winner of a match advances, and the game shows which match it was', async () => {
  const { session, id } = await openAppWithBracket(4);
  const { a, b } = matchIn(session, id, FIRST).sides;

  await session.recordMatch(id, FIRST, { winner: 'b' });

  expect(matchIn(session, id, FINAL)).toMatchObject({ sides: { a: b }, game: undefined });
  const { games } = groupIn(session);
  expect(games).toMatchObject([
    {
      date: session.today(),
      sides: { a: a!.players, b: b!.players },
      result: 'b',
      score: undefined,
      bracketMatch: { bracketId: id, bracketName: 'Christmas Cup', isBowl: false, roundCount: 2, ...FIRST },
    },
  ]);
  expect(matchIn(session, id, FIRST).game).toEqual(games[0]);
});

test('a match can have a score, and a level one goes to whoever is said to have won', async () => {
  const { session, id } = await openAppWithBracket(4);
  const { b } = matchIn(session, id, FIRST).sides;

  await session.recordMatch(id, FIRST, { winner: 'b', score: { a: 14, b: 14 } });
  await session.recordMatch(id, SECOND, { winner: 'a', score: { a: 7, b: 3 } });

  expect(matchIn(session, id, FIRST).game).toMatchObject({
    result: 'b',
    score: { a: 14, b: 14 },
  });
  expect(matchIn(session, id, FINAL).sides.a).toEqual(b);
  const row = leaderboardIn(session).find(({ name }) => name === b!.name);
  expect(row).toMatchObject({ wins: 1, losses: 0, ties: 0 });
});

test('a match is refused with a wrong score, for a bye, or before both teams are known', async () => {
  const { session, id } = await openAppWithBracket(3);
  const record = (position: typeof FIRST, result: Parameters<typeof session.recordMatch>[2]) =>
    session.recordMatch(id, position, result);

  await expect(record(SECOND, { winner: 'a', score: { a: 3, b: 7 } })).rejects.toThrow();
  await expect(record(SECOND, { winner: 'a', score: { a: 1.5, b: 0 } })).rejects.toThrow();
  await expect(record(SECOND, { winner: 'a', date: '2026-02-30' })).rejects.toThrow();
  await expect(record(FIRST, { winner: 'a' })).rejects.toThrow();
  await expect(record(FINAL, { winner: 'a' })).rejects.toThrow();
  await expect(record({ round: 2, slot: 0 }, { winner: 'a' })).rejects.toThrow();
  await expect(
    session.recordMatch('no-bracket', SECOND, { winner: 'a' }),
  ).rejects.toThrow();

  expect(groupIn(session).games).toEqual([]);
});

test('the order locks at the first result, until that result is deleted', async () => {
  const { session, id } = await openAppWithBracket(4);
  const { teams } = bracketIn(session, id);
  expect(bracketIn(session, id).canReorder).toBe(true);
  await session.recordMatch(id, FIRST, { winner: 'a' });

  expect(bracketIn(session, id).canReorder).toBe(false);
  await expect(session.redrawBracket(id)).rejects.toThrow();
  await expect(session.swapBracketTeams(id, teams[0].id, teams[1].id)).rejects.toThrow();
  expect(bracketIn(session, id).teams).toEqual(teams);

  await session.deleteGame(groupIn(session).games[0].id);
  expect(matchIn(session, id, FIRST).game).toBeUndefined();
  await session.swapBracketTeams(id, teams[0].id, teams[1].id);

  // The match can be played again, now by other teams.
  await session.recordMatch(id, FIRST, { winner: 'a' });
  expect(matchIn(session, id, FINAL).sides.a).toEqual(teams[1]);
  expect(groupIn(session).deletedGames).toEqual([]);
});

test('correcting a result keeps later matches unless it changes who advanced', async () => {
  const { session, id } = await openAppWithBracket(4);
  await session.recordMatch(id, FIRST, { winner: 'a', date: '2026-12-20' });
  const { b } = matchIn(session, id, FIRST).sides;

  await session.recordMatch(id, FIRST, { winner: 'b' });
  expect(matchIn(session, id, FINAL).sides.a).toEqual(b);
  expect(matchIn(session, id, FIRST).game).toMatchObject({
    date: '2026-12-20',
    laterMatches: [],
  });

  await session.recordMatch(id, SECOND, { winner: 'a' });
  await session.recordMatch(id, FINAL, { winner: 'a' });
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await expect(session.deleteGame(gameId)).rejects.toThrow();

  // Who advanced stays the same, so later matches stay too.
  const result = { winner: 'b', score: { a: 0, b: 6 }, date: '2026-12-21' } as const;
  await session.recordMatch(id, FIRST, result);
  expect(matchIn(session, id, FIRST).game).toMatchObject({
    date: '2026-12-21',
    score: { a: 0, b: 6 },
  });
  expect(bracketIn(session, id).champion).toEqual(b);
});

test('changing who advanced clears the later matches played from it, and no others', async () => {
  const { session, id } = await openAppWithBracket(8);
  await playToChampion(session, id);
  const before = bracketIn(session, id);
  const semifinal = { round: 1, slot: 0 };
  const final = { round: 2, slot: 0 };
  const { a, b } = matchIn(session, id, FIRST).sides;
  const { laterMatches } = matchIn(session, id, FIRST).game!;
  expect(laterMatches).toEqual([semifinal, final]);

  await session.recordMatch(id, FIRST, { winner: 'b' }, laterMatches);

  const { rounds, champion } = bracketIn(session, id);
  expect(rounds[0][0].game).toMatchObject({ result: 'b', laterMatches: [] });
  expect(rounds[1][0]).toMatchObject({ sides: { a: b }, game: undefined });
  expect(rounds[2][0].game).toBeUndefined();
  expect(champion).toBeUndefined();
  expect(rounds[0].slice(1).map(({ game }) => game?.result)).toEqual(['a', 'a', 'a']);
  expect(rounds[1][1]).toEqual({
    ...before.rounds[1][1],
    game: { ...before.rounds[1][1].game, laterMatches: [] },
  });

  const rows = leaderboardIn(session);
  expect(rows.find(({ name }) => name === a!.name)).toMatchObject({ wins: 0, losses: 1 });
  expect(rows.find(({ name }) => name === b!.name)).toMatchObject({ wins: 1, losses: 0 });
  expect(groupIn(session).games).toHaveLength(5);
  expect(groupIn(session).deletedGames).toHaveLength(2);

  // The cleared matches can be played again.
  await session.recordMatch(id, semifinal, { winner: 'a' });
  await session.recordMatch(id, final, { winner: 'a' });
  expect(bracketIn(session, id).champion).toEqual(b);
});

test('later matches are never cleared without having been listed first', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(8, database);
  const friend = await joinOpenGroup(database, session, 'phone-2');
  const semifinal = { round: 1, slot: 0 };
  for (const position of [FIRST, SECOND, semifinal]) {
    await session.recordMatch(id, position, { winner: 'a' });
  }
  const { laterMatches } = matchIn(session, id, FIRST).game!;
  expect(laterMatches).toEqual([semifinal]);
  await expect(session.recordMatch(id, FIRST, { winner: 'b' })).rejects.toThrow();

  // The final is played on another phone while this one shows the warning.
  for (const position of [
    { round: 0, slot: 2 },
    { round: 0, slot: 3 },
    { round: 1, slot: 1 },
    { round: 2, slot: 0 },
  ]) {
    await friend.recordMatch(id, position, { winner: 'a' });
  }
  const before = groupIn(session);
  await expect(
    session.recordMatch(id, FIRST, { winner: 'b' }, laterMatches),
  ).rejects.toThrow();

  expect(groupIn(session)).toEqual(before);
  expect(bracketIn(session, id).champion).toBeDefined();
});

test('a match is not edited like other games, which could change its teams', async () => {
  const { session, id } = await openAppWithBracket(4);
  await session.recordMatch(id, FIRST, { winner: 'a' });
  const [game] = groupIn(session).games;
  const sides = { a: idsOf(game.sides.a), b: idsOf(game.sides.b) };

  await expect(session.editGame(game.id, { sides, outcome: 'tie' })).rejects.toThrow();
  expect(groupIn(session).games).toEqual([game]);

  await session.editGame(game.id, { date: '2026-12-20' });
  expect(groupIn(session).games).toEqual([{ ...game, date: '2026-12-20' }]);
});

test('a bracket can be left and finished another day, and is then in history', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  await session.recordMatch(id, FIRST, { winner: 'b' });
  await session.recordMatch(id, SECOND, { winner: 'a' });
  expect(groupIn(session).finishedBrackets).toEqual([]);

  const later = openApp(database, 'phone-1', createDevice(), undefined, {
    now: () => new Date('2026-12-28T12:00:00Z'),
  });
  await until(later, 'group');
  await later.recordMatch(id, FINAL, { winner: 'a', score: { a: 21, b: 20 } });

  const [finished] = groupIn(session).finishedBrackets;
  expect(finished).toEqual(bracketIn(session, id));
  expect(finished).toMatchObject({
    name: 'Christmas Cup',
    champion: { name: matchIn(session, id, FIRST).sides.b!.name },
    finishedOn: '2026-12-28',
  });
  expect(finished.rounds.flat().map(({ game }) => game?.result)).toEqual(['b', 'a', 'a']);
});

test('finished brackets are listed with the last one finished first', async () => {
  const session = await openAppWithPlayers(3);
  const teams = onePlayerTeams(session);
  const finish = async (name: string, date: string) => {
    const id = await session.createBracket({ name, teams });
    await session.recordMatch(id, SECOND, { winner: 'a', date });
    await session.recordMatch(id, FINAL, { winner: 'a', date });
  };

  await finish('Second Cup', '2026-12-24');
  await finish('Third Cup', '2026-12-25');
  await finish('First Cup', '2026-12-23');

  expect(namesOf(groupIn(session).finishedBrackets)).toEqual([
    'Third Cup',
    'Second Cup',
    'First Cup',
  ]);
});

test('two phones recording the same match update one game', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');

  // Neither knows of the other's result.
  phone.loseSignal();
  await friend.recordMatch(id, FIRST, { winner: 'b', score: { a: 3, b: 6 } });
  await session.recordMatch(id, FIRST, { winner: 'a' });
  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  for (const each of [session, friend]) {
    expect(groupIn(each).games).toMatchObject([{ result: 'b', score: { a: 3, b: 6 } }]);
    const { sides } = matchIn(each, id, FIRST);
    expect(matchIn(each, id, FINAL).sides.a).toEqual(sides.b);
  }

  // The second one to record it already sees the first one's result.
  await session.recordMatch(id, SECOND, { winner: 'a' });
  await friend.recordMatch(id, SECOND, { winner: 'a' });
  expect(groupIn(session).games).toHaveLength(2);
});

test('a later match counts only between the teams that earlier results put in it', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  phone.loseSignal();
  await friend.recordMatch(id, FIRST, { winner: 'b' });
  for (const position of [FIRST, SECOND, FINAL]) {
    await session.recordMatch(id, position, { winner: 'a' });
  }
  expect(bracketIn(session, id).champion).toBeDefined();

  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  const { sides } = matchIn(session, id, FIRST);
  expect(matchIn(session, id, FINAL)).toMatchObject({
    sides: { a: sides.b },
    game: undefined,
  });
  expect(bracketIn(session, id).champion).toBeUndefined();

  // Playing it again replaces the final between the wrong teams.
  await session.recordMatch(id, FINAL, { winner: 'a' });
  expect(bracketIn(session, id).champion).toEqual(sides.b);
  expect(groupIn(session).games).toHaveLength(3);
});

test('correcting the date of a match keeps a score added on another phone', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  await session.recordMatch(id, FIRST, { winner: 'a' });
  phone.loseSignal();
  await friend.editGame(groupIn(friend).games[0].id, { date: '2026-12-20' });
  await session.recordMatch(id, FIRST, { winner: 'b', score: { a: 14, b: 21 } });

  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(groupIn(session).games).toMatchObject([
    { date: '2026-12-20', result: 'b', score: { a: 14, b: 21 } },
  ]);
});

test('a correction never decides a match between other teams than it was made for', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  for (const position of [FIRST, SECOND, FINAL]) {
    await session.recordMatch(id, position, { winner: 'a' });
  }
  phone.loseSignal();
  await friend.recordMatch(id, FINAL, { winner: 'b' });

  // Meanwhile another team turns out to have reached the final, and wins it.
  await session.deleteGame(matchIn(session, id, FINAL).game!.id);
  await session.recordMatch(id, FIRST, { winner: 'b' });
  await session.recordMatch(id, FINAL, { winner: 'a' });
  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(matchIn(session, id, FINAL).game).toBeUndefined();
  expect(bracketIn(session, id).champion).toBeUndefined();
});

test('deleting a bracket takes its games with it, and any member can restore both', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  const friend = await joinOpenGroup(database, session, 'phone-2');
  await playToChampion(session, id);
  await session.recordGame({
    date: '2026-12-24',
    sides: { a: [playerNamed(session, 'Sam').id], b: [playerNamed(session, 'Alex').id] },
    outcome: 'a',
  });
  const before = groupIn(session);
  // The other game isn't one of those that go with it.
  expect(bracketIn(session, id).gameCount).toBe(3);

  await session.deleteBracket(id);

  const deleted = groupIn(friend);
  expect(deleted.brackets).toEqual([]);
  expect(deleted.finishedBrackets).toEqual([]);
  expect(deleted.games).toMatchObject([{ date: '2026-12-24' }]);
  expect(deleted.deletedGames).toEqual([]);
  expect(deleted.deletedBrackets).toMatchObject([
    { id, name: 'Christmas Cup', gameCount: 3, deletedBy: { name: 'Sam' } },
  ]);
  expect(leaderboardIn(session)).toMatchObject([
    { name: 'Sam', wins: 1, losses: 0 },
    { name: 'Alex', wins: 0, losses: 1 },
  ]);
  // Only the other game is left.
  expect(withNames(session.leaderboardFor('week').rows)).toMatchObject([
    { name: 'Sam', gamesPlayed: 1 },
    { name: 'Alex', gamesPlayed: 1 },
  ]);

  await friend.restoreBracket(id);

  expect(groupIn(session)).toEqual(before);
});

test('restoring a bracket leaves games deleted before it deleted', async () => {
  const { session, id } = await openAppWithBracket(4);
  await session.recordMatch(id, FIRST, { winner: 'a' });
  await session.recordMatch(id, SECOND, { winner: 'a' });
  const { id: earlierId } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(earlierId);

  await session.deleteBracket(id);
  expect(groupIn(session).deletedBrackets).toMatchObject([{ gameCount: 1 }]);
  await session.restoreBracket(id);

  expect(matchIn(session, id, FIRST).game).toBeUndefined();
  expect(matchIn(session, id, SECOND).game).toBeDefined();
  expect(idsOf(groupIn(session).deletedGames)).toEqual([earlierId]);
});

test('the last bracket deleted is listed first', async () => {
  let time = new Date('2026-12-25T12:00:00Z').getTime();
  const database = createInMemoryDatabase();
  const { teams, session: first } = await openAppWithBracket(3, database);
  const session = openApp(database, 'phone-1', createDevice(), undefined, {
    now: () => new Date((time += 1000)),
  });
  await until(session, 'group');
  const early = groupIn(first).brackets[0].id;
  const late = await session.createBracket({ name: 'New Year Cup', teams });

  await session.deleteBracket(late);
  await session.deleteBracket(early);

  expect(namesOf(groupIn(session).deletedBrackets)).toEqual([
    'Christmas Cup',
    'New Year Cup',
  ]);
});

test('a deleted bracket and its games can’t be changed, and only a deleted one is restored', async () => {
  const { session, id } = await openAppWithBracket(4);
  await session.recordMatch(id, FIRST, { winner: 'a' });
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await expect(session.restoreBracket(id)).rejects.toThrow();
  await session.deleteBracket(id);
  const before = groupIn(session);

  await expect(session.deleteBracket(id)).rejects.toThrow();
  await expect(session.recordMatch(id, SECOND, { winner: 'a' })).rejects.toThrow();
  await expect(session.redrawBracket(id)).rejects.toThrow();
  await expect(session.editGame(gameId, { date: '2026-12-20' })).rejects.toThrow();
  await expect(session.deleteGame(gameId)).rejects.toThrow();

  expect(groupIn(session)).toEqual(before);
});

test('a match recorded without signal goes with a bracket deleted meanwhile', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(4, database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  phone.loseSignal();
  await friend.recordMatch(id, FIRST, { winner: 'a' });
  await session.deleteBracket(id);

  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(groupIn(friend).games).toEqual([]);
  expect(leaderboardIn(friend)).toEqual([]);
  await friend.restoreBracket(id);
  expect(matchIn(session, id, FIRST).game).toBeDefined();
});

test('two people deleting the same bracket without signal is not a refused change', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBracket(3, database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  phone.loseSignal();
  await friend.deleteBracket(id);
  await session.deleteBracket(id);

  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(friend.getState()).toMatchObject({ wasChangeRefused: false });
  expect(groupIn(session).deletedBrackets).toHaveLength(1);
});

test('deleting a match game reopens the match, and clears later ones only once listed', async () => {
  const { session, id } = await openAppWithBracket(8);
  await playToChampion(session, id);
  const semifinal = { round: 1, slot: 0 };
  const final = { round: 2, slot: 0 };
  const { a, b } = matchIn(session, id, FIRST).sides;
  const { id: gameId, laterMatches } = matchIn(session, id, FIRST).game!;
  const before = groupIn(session);

  await expect(session.deleteGame(gameId)).rejects.toThrow();
  await expect(session.deleteGame(gameId, [semifinal])).rejects.toThrow();
  expect(groupIn(session)).toEqual(before);

  await session.deleteGame(gameId, laterMatches);

  const { rounds, champion } = bracketIn(session, id);
  expect(rounds[0][0]).toMatchObject({ sides: { a, b }, game: undefined });
  expect(rounds[1][0].sides.a).toBeUndefined();
  expect(champion).toBeUndefined();
  // The other half of the bracket stays.
  expect(rounds[0].slice(1).map(({ game }) => game?.result)).toEqual(['a', 'a', 'a']);
  expect(rounds[1][1].game?.result).toBe('a');
  expect(groupIn(session).games).toHaveLength(4);
  expect(groupIn(session).deletedGames.map(({ bracketMatch }) => bracketMatch)).toEqual(
    expect.arrayContaining(
      [FIRST, semifinal, final].map((position) => expect.objectContaining(position)),
    ),
  );
  expect(leaderboardIn(session).map(({ name }) => name)).not.toContain(a!.name);

  await session.recordMatch(id, FIRST, { winner: 'b' });
  expect(matchIn(session, id, semifinal).sides.a).toEqual(b);
});

function deletedGameAt(
  session: ReturnType<typeof openApp>,
  { round, slot }: { round: number; slot: number },
) {
  const game = groupIn(session).deletedGames.find(
    ({ bracketMatch }) => bracketMatch?.round === round && bracketMatch.slot === slot,
  );
  if (!game) throw new Error(`No game was deleted at ${round}, ${slot}`);
  return game;
}

test('a deleted match game is restored only while its match has the same two sides', async () => {
  const { session, id } = await openAppWithBracket(4);
  await playToChampion(session, id);
  const before = groupIn(session);
  const { id: gameId, laterMatches } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(gameId, laterMatches);

  // Until the first match is decided, one side of the final isn't known.
  expect(deletedGameAt(session, FIRST).restoreProblem).toBeUndefined();
  const final = deletedGameAt(session, FINAL);
  expect(final.restoreProblem).toBe('sides-changed');
  await expect(session.restoreGame(final.id)).rejects.toThrow();

  // Now the other team has reached it.
  await session.recordMatch(id, FIRST, { winner: 'b' });
  expect(deletedGameAt(session, FINAL).restoreProblem).toBe('sides-changed');
  await expect(session.restoreGame(final.id)).rejects.toThrow();
  expect(bracketIn(session, id).champion).toBeUndefined();
  expect(leaderboardIn(session)).toHaveLength(4);

  await session.recordMatch(id, FIRST, { winner: 'a' });
  expect(deletedGameAt(session, FINAL).restoreProblem).toBeUndefined();
  await session.restoreGame(final.id);

  expect(bracketIn(session, id).champion).toEqual(before.brackets[0].champion);
  expect(groupIn(session).leaderboard).toEqual(before.leaderboard);
  expect(groupIn(session).deletedGames).toEqual([]);
});

test('a deleted match game doesn’t fit its match once the two teams swap places', async () => {
  const { session, id } = await openAppWithBracket(4);
  await session.recordMatch(id, FIRST, { winner: 'a' });
  const { a, b } = matchIn(session, id, FIRST).sides;
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(gameId);

  await session.swapBracketTeams(id, a!.id, b!.id);
  expect(deletedGameAt(session, FIRST).restoreProblem).toBe('sides-changed');
  await expect(session.restoreGame(gameId)).rejects.toThrow();

  await session.swapBracketTeams(id, a!.id, b!.id);
  await session.restoreGame(gameId);
  expect(matchIn(session, id, FINAL).sides.a).toEqual(a);
});

test('a deleted match game that was played again can’t be restored over the new result', async () => {
  const { session, id } = await openAppWithBracket(4);
  await session.recordMatch(id, FIRST, { winner: 'a' });
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(gameId);
  await session.recordMatch(id, FIRST, { winner: 'b' });

  await expect(session.restoreGame(gameId)).rejects.toThrow();

  expect(groupIn(session).deletedGames).toEqual([]);
  expect(matchIn(session, id, FIRST).game?.result).toBe('b');
});

test('a game of a deleted bracket is restored only after its bracket', async () => {
  const { session, id } = await openAppWithBracket(4);
  await session.recordMatch(id, FIRST, { winner: 'a' });
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(gameId);
  await session.deleteBracket(id);

  expect(groupIn(session).deletedGames).toMatchObject([
    { restoreProblem: 'bracket-deleted', bracketMatch: { bracketName: 'Christmas Cup' } },
  ]);
  await expect(session.restoreGame(gameId)).rejects.toThrow();

  await session.restoreBracket(id);
  await session.restoreGame(gameId);
  expect(matchIn(session, id, FIRST).game?.result).toBe('a');
});

/** Opens a group with enough players, and a bowl with all of them. */
async function openAppWithBowl(playerCount: number, database: Connects = createInMemoryDatabase()) {
  const session = await openAppWithPlayers(playerCount, database, 'bowl');
  const playerIds = idsOf(groupIn(session).players);
  const id = await session.createBowl({ name: 'Christmas Bowl', playerIds });
  return { session, id };
}

test.each([
  { players: 4, byes: 0 },
  { players: 5, byes: 3 },
  { players: 6, byes: 2 },
  { players: 7, byes: 1 },
  { players: 8, byes: 0 },
  { players: 9, byes: 7 },
  { players: 10, byes: 6 },
  { players: 11, byes: 5 },
  { players: 12, byes: 4 },
  { players: 13, byes: 3 },
  { players: 14, byes: 2 },
  { players: 15, byes: 1 },
  { players: 16, byes: 0 },
])(
  'a bowl enters each of $players players as a quarterback, with $byes byes',
  async ({ players: playerCount, byes }) => {
    const { session, id } = await openAppWithBowl(playerCount);

    const bowl = bracketIn(session, id);

    expect(bowl).toMatchObject({ name: 'Christmas Bowl', isBowl: true });
    expect(bowl.teams.map(({ players }) => namesOf(players))).toEqual(
      bowl.teams.map(({ name }) => [name]),
    );
    expect(namesOf(bowl.teams).sort()).toEqual(namesOf(groupIn(session).players).sort());
    const resting = bowl.rounds[0].filter(({ isBye }) => isBye).map(({ sides }) => sides.a);
    expect(resting).toHaveLength(byes);
    expect(bowl.teams.slice(0, byes)).toEqual(expect.arrayContaining(resting));
  },
);

test.each([
  ['3 players', 3, /4 to 16 players/],
  ['17 players', 17, /4 to 16 players/],
])('a bowl is not started with %s', async (_, count, reason) => {
  const session = await openAppWithPlayers(count, undefined, 'bowl');
  const playerIds = idsOf(groupIn(session).players);

  await expect(session.createBowl({ name: 'Christmas Bowl', playerIds })).rejects.toThrow(
    reason,
  );

  expect(groupIn(session).brackets).toEqual([]);
});

test('a bowl is not started with someone listed twice, a stranger or a blank name', async () => {
  const session = await openAppWithPlayers(4, undefined, 'bowl');
  const playerIds = idsOf(groupIn(session).players);
  const start = (ids: string[], name = 'Christmas Bowl') =>
    session.createBowl({ name, playerIds: ids });

  await expect(start([...playerIds, playerIds[0]])).rejects.toThrow(/only be on one team/);
  await expect(start([...playerIds, 'stranger'])).rejects.toThrow(/in the group/);
  await expect(start(playerIds, ' ')).rejects.toThrow();

  expect(groupIn(session).brackets).toEqual([]);
});

test('a quarterback who is renamed has the new name in the bowl', async () => {
  const { session, id } = await openAppWithBowl(4);

  await session.renamePlayer(playerNamed(session, 'Player 2').id, 'Pat');

  expect(namesOf(bracketIn(session, id).teams).sort()).toEqual([
    'Pat',
    'Player 3',
    'Player 4',
    'Sam',
  ]);
});

test('a bowl is refused outside a Steve Young Bowl group', async () => {
  const session = await openAppWithPlayers(4);
  const playerIds = idsOf(groupIn(session).players);

  await expect(session.createBowl({ name: 'Christmas Bowl', playerIds })).rejects.toThrow(
    /basic group/,
  );

  expect(groupIn(session).brackets).toEqual([]);
});

test('teams, casual games, team brackets and starting totals are refused in a bowl group', async () => {
  const session = await openAppWithPlayers(4, undefined, 'bowl');
  const [a, b] = idsOf(groupIn(session).players);
  const totals = { wins: 1, losses: 0, ties: 0 };
  const game: GameDetails = {
    date: '2026-12-25',
    sides: { a: [a], b: [b] },
    outcome: 'a',
  };

  for (const attempt of [
    () => session.makeTeams([a, b], 2),
    () => session.recordGame(game),
    () => session.createBracket({ name: 'Christmas Cup', teams: onePlayerTeams(session) }),
    () => session.setStartingTotals(a, totals),
  ]) {
    await expect(attempt()).rejects.toThrow(/bowl group/);
  }

  expect(groupIn(session)).toMatchObject({ games: [], brackets: [], leaderboard: [] });
  expect(groupIn(session).currentTeams).toBeUndefined();
});

/** Opens a Mario Kart group with Sam and Players 2 to 5, and returns their IDs too. */
async function openAppWithRacers() {
  const session = await openAppWithPlayers(5, undefined, 'kart');
  const [sam, two, three, four, five] = ['Sam', 'Player 2', 'Player 3', 'Player 4', 'Player 5'].map(
    (name) => playerNamed(session, name).id,
  );
  /** Records a game that the first racer wins. */
  const race = (racers: string[], date = '2026-12-25') =>
    session.recordGame({
      date,
      sides: { a: [racers[0]], b: racers.slice(1) },
      outcome: 'a',
    });
  return { session, race, sam, two, three, four, five };
}

test.each([
  [2, ['Sam']],
  [3, ['Player 3', 'Sam']],
  [4, ['Player 3', 'Player 4', 'Sam']],
])('a Mario Kart game has %i racers, one of whom wins', async (count, others) => {
  const { session, race, sam, two, three, four } = await openAppWithRacers();

  await race([two, sam, three, four].slice(0, count));

  expect(gamesIn(session)).toEqual([{ a: ['Player 2'], b: others, result: 'a' }]);
});

test.each<[string, (ids: Record<'sam' | 'two' | 'three' | 'four' | 'five', string>) => object]>([
  ['one racer', ({ sam }) => ({ sides: { a: [sam], b: [] } })],
  [
    'five racers',
    ({ sam, two, three, four, five }) => ({ sides: { a: [sam], b: [two, three, four, five] } }),
  ],
  ['two winners', ({ sam, two, three }) => ({ sides: { a: [sam, two], b: [three] } })],
  ['a winner on side B', () => ({ outcome: 'b' })],
  ['a tie', () => ({ outcome: 'tie' })],
  ['a score', () => ({ outcome: { a: 3, b: 1 } })],
])('a Mario Kart game with %s is neither recorded nor saved by editing', async (_, wrongPart) => {
  const { session, race, ...ids } = await openAppWithRacers();
  await race([ids.sam, ids.two]);
  const { games } = groupIn(session);
  const wrong = {
    date: '2026-12-25',
    sides: { a: [ids.sam], b: [ids.two] },
    outcome: 'a' as const,
    ...wrongPart(ids),
  };

  await expect(session.recordGame(wrong)).rejects.toThrow();
  await expect(session.editGame(games[0].id, wrong)).rejects.toThrow();

  expect(groupIn(session).games).toEqual(games);
});

test('a Mario Kart game’s racers, winner and date can be changed, and it can be restored', async () => {
  const { session, race, sam, two, three } = await openAppWithRacers();
  await race([sam, two]);
  const { id } = groupIn(session).games[0];

  await session.editGame(id, { date: '2026-12-24' });
  await session.editGame(id, { sides: { a: [three], b: [sam, two] }, outcome: 'a' });

  const edited = [{ a: ['Player 3'], b: ['Player 2', 'Sam'], result: 'a' }];
  expect(gamesIn(session)).toEqual(edited);
  expect(datesOf(groupIn(session).games)).toEqual(['2026-12-24']);

  await session.deleteGame(id);
  expect(gamesIn(session)).toEqual([]);
  await session.restoreGame(id);
  expect(gamesIn(session)).toEqual(edited);
});

test('rings are ranked by how many, then by share of games won, in each period', async () => {
  const { session, race, sam, two, three, four } = await openAppWithRacers();
  // Sam has 2 rings from 4 games, Player 2 has 2 from 3, and the others have none.
  await race([sam, two, three, four], '2026-12-01');
  await race([sam, three, four]);
  await race([two, sam]);
  await race([two, sam]);
  const ringsFor = (period: 'all' | 'week') =>
    withNames(session.leaderboardFor(period).rows).map(({ name, rank, wins, gamesPlayed }) => [
      rank,
      name,
      wins,
      gamesPlayed,
    ]);

  expect(ringsFor('all')).toEqual([
    [1, 'Player 2', 2, 3],
    [2, 'Sam', 2, 4],
    [3, 'Player 3', 0, 2],
    [3, 'Player 4', 0, 2],
  ]);
  expect(ringsFor('week')).toEqual([
    [1, 'Player 2', 2, 2],
    [2, 'Sam', 1, 3],
    [3, 'Player 3', 0, 1],
    [3, 'Player 4', 0, 1],
  ]);
});

test('teams, brackets, bowls and starting totals are refused in a Mario Kart group', async () => {
  const session = await openAppWithPlayers(4, undefined, 'kart');
  const playerIds = idsOf(groupIn(session).players);

  for (const attempt of [
    () => session.makeTeams(playerIds, 2),
    () => session.createBracket({ name: 'Christmas Cup', teams: onePlayerTeams(session) }),
    () => session.createBowl({ name: 'Christmas Bowl', playerIds }),
    () => session.setStartingTotals(playerIds[0], { wins: 1, losses: 0, ties: 0 }),
  ]) {
    await expect(attempt()).rejects.toThrow(/kart group/);
  }

  expect(groupIn(session)).toMatchObject({ brackets: [], leaderboard: [] });
  expect(groupIn(session).currentTeams).toBeUndefined();
});

test('a team bracket is not a bowl', async () => {
  const { session, id } = await openAppWithBracket(4);

  expect(bracketIn(session, id).isBowl).toBe(false);
});

test('the captain is either quarterback, at random, and the same on every phone', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBowl(16, database);
  const captainsIn = (viewer: typeof session, bowlId: string) =>
    bracketIn(viewer, bowlId).rounds[0].map(({ matchup }) => matchup?.captain);
  const captains = captainsIn(session, id);

  expect(captains).toHaveLength(8);
  expect(new Set(captains)).toEqual(new Set(['a', 'b']));
  const again = await session.createBowl({
    name: 'Another Bowl',
    playerIds: idsOf(groupIn(session).players),
  });
  expect(captainsIn(session, again)).not.toEqual(captains);
  const friend = await joinOpenGroup(database, session, 'phone-2');
  expect(captainsIn(friend, id)).toEqual(captains);
});

test('a matchup has a captain once both quarterbacks are known, and a bye never does', async () => {
  const { session, id } = await openAppWithBowl(5);
  const matchups = bracketIn(session, id).rounds.map((matches) =>
    matches.map(({ matchup }) => matchup !== undefined),
  );

  // Only one pair plays in the first round, and the others with a bye meet in the second.
  expect(matchups).toEqual([[false, true, false, false], [false, true], [false]]);
});

function matchupIn(
  session: ReturnType<typeof openApp>,
  bracketId: string,
  position: { round: number; slot: number },
) {
  const { matchup } = matchIn(session, bracketId, position);
  if (!matchup) throw new Error('The match has no matchup');
  return matchup;
}

/** Puts the first players available on offense, and returns who was put there. */
async function pickSides(
  session: ReturnType<typeof openApp>,
  bracketId: string,
  position: { round: number; slot: number },
) {
  const { available, offenseSize } = matchupIn(session, bracketId, position);
  const offense = available.slice(0, offenseSize);
  await session.pickOffense(bracketId, position, idsOf(offense));
  return offense;
}

test.each([
  { players: 4, offense: 1, defense: 1 },
  { players: 5, offense: 2, defense: 1 },
  { players: 6, offense: 2, defense: 2 },
  { players: 7, offense: 3, defense: 2 },
  { players: 8, offense: 3, defense: 3 },
  { players: 9, offense: 4, defense: 3 },
  { players: 10, offense: 4, defense: 4 },
  { players: 11, offense: 5, defense: 4 },
  { players: 12, offense: 5, defense: 5 },
  { players: 13, offense: 6, defense: 5 },
  { players: 14, offense: 6, defense: 6 },
  { players: 15, offense: 7, defense: 6 },
  { players: 16, offense: 7, defense: 7 },
])(
  'with $players players, $offense go on offense and the other $defense on defense',
  async ({ players: playerCount, offense, defense }) => {
    const { session, id } = await openAppWithBowl(playerCount);
    const slot = bracketIn(session, id).rounds[0].findIndex(({ isBye }) => !isBye);
    const position = { round: 0, slot };
    const { a, b } = matchIn(session, id, position).sides;
    expect(matchupIn(session, id, position)).toMatchObject({
      offenseSize: offense,
      hasExtraReceiver: offense > defense,
      sides: undefined,
    });

    const picked = await pickSides(session, id, position);

    const sides = matchupIn(session, id, position).sides!;
    expect(sides.offense).toEqual(picked);
    expect(sides.offense).toHaveLength(offense);
    expect(sides.defense).toHaveLength(defense);
    const everyone = [a!.name, b!.name, ...namesOf([...sides.offense, ...sides.defense])];
    expect(everyone.sort()).toEqual(namesOf(groupIn(session).players).sort());
  },
);

test('the offense is refused with the wrong number, a quarterback, a repeat or a stranger', async () => {
  const { session, id } = await openAppWithBowl(6);
  const outsider = await session.addPlayer('Latecomer');
  const slot = bracketIn(session, id).rounds[0].findIndex(({ isBye }) => !isBye);
  const position = { round: 0, slot };
  const [first, second, third] = idsOf(matchupIn(session, id, position).available);
  const quarterback = matchIn(session, id, position).sides.a!.players[0].id;
  const pick = (playerIds: string[], at = position) =>
    session.pickOffense(id, at, playerIds);

  await expect(pick([first])).rejects.toThrow(/2 players/);
  await expect(pick([first, second, third])).rejects.toThrow(/2 players/);
  await expect(pick([first, first])).rejects.toThrow();
  await expect(pick([first, quarterback])).rejects.toThrow();
  await expect(pick([first, outsider])).rejects.toThrow();
  // A bye, and the final before its quarterbacks are known.
  const bye = bracketIn(session, id).rounds[0].findIndex(({ isBye }) => isBye);
  await expect(pick([first, second], { round: 0, slot: bye })).rejects.toThrow();
  await expect(pick([first, second], { round: 2, slot: 0 })).rejects.toThrow();

  expect(matchupIn(session, id, position).sides).toBeUndefined();
});

test('a match between teams has no sides to pick', async () => {
  const { session, id } = await openAppWithBracket(4);
  const { players } = groupIn(session);

  expect(matchIn(session, id, FIRST).matchup).toBeUndefined();
  await expect(session.pickOffense(id, FIRST, [players[0].id])).rejects.toThrow();
});

test('the offense can be picked again until the first drive', async () => {
  const { session, id } = await openAppWithBowl(4);
  const { available } = matchupIn(session, id, FIRST);
  const pickFirst = () => session.pickOffense(id, FIRST, [available[0].id]);
  await pickFirst();

  await session.pickOffense(id, FIRST, [available[1].id]);
  expect(matchupIn(session, id, FIRST).canPickSides).toBe(true);
  await recordDrives(session, id, FIRST, [true]);

  expect(matchupIn(session, id, FIRST).canPickSides).toBe(false);
  await expect(pickFirst()).rejects.toThrow(/first drive/);
  await recordDrives(session, id, FIRST, [false, false, false]);
  await expect(pickFirst()).rejects.toThrow(/first drive/);
  expect(matchupIn(session, id, FIRST).sides).toEqual({
    offense: [available[1]],
    defense: [available[0]],
  });
});

test('players knocked out as quarterbacks can still be picked', async () => {
  const { session, id } = await openAppWithBowl(4);
  const loserOf = (position: typeof FIRST) => matchIn(session, id, position).sides.b!.name;
  for (const position of [FIRST, SECOND]) {
    await playMatchup(session, id, position, 'a');
  }
  const knockedOut = [loserOf(FIRST), loserOf(SECOND)].sort();

  expect(namesOf(matchupIn(session, id, FINAL).available)).toEqual(knockedOut);
  await playMatchup(session, id, FINAL, 'b');

  const champion = matchIn(session, id, FINAL).sides.b;
  expect(bracketIn(session, id).champion).toEqual(champion);
  // Only quarterbacks get a result.
  expect(leaderboardIn(session).map(({ gamesPlayed }) => gamesPlayed)).toEqual([2, 2, 1, 1]);
});

test('sides picked for quarterbacks who no longer meet are left out', async () => {
  const { session, id } = await openAppWithBowl(4);
  await pickSides(session, id, FIRST);
  const [first, second] = bracketIn(session, id).teams;

  await session.swapBracketTeams(id, first.id, second.id);

  expect(matchupIn(session, id, FIRST).sides).toBeUndefined();
  await pickSides(session, id, FIRST);
  expect(matchupIn(session, id, FIRST).sides).toBeDefined();
});

test('everyone sees the sides, and two phones picking for one matchup leave one pick', async () => {
  const database = createInMemoryDatabase();
  const { session, id } = await openAppWithBowl(4, database);
  const friend = await joinOpenGroup(database, session, 'phone-2');
  const { available } = matchupIn(session, id, FIRST);
  await session.pickOffense(id, FIRST, [available[0].id]);
  const offenseIn = (viewer: typeof session) =>
    namesOf(matchupIn(viewer, id, FIRST).sides!.offense);
  expect(offenseIn(friend)).toEqual([available[0].name]);

  await friend.pickOffense(id, FIRST, [available[1].id]);

  expect(offenseIn(session)).toEqual([available[1].name]);
  expect(offenseIn(friend)).toEqual([available[1].name]);
});

test('sides can be picked without signal, and are shared on reconnecting', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect('phone-1');
  const { session, id } = await openAppWithBowl(4, { connect: () => phone });
  const friend = await joinOpenGroup(database, session, 'phone-2');
  phone.loseSignal();

  const offense = await pickSides(session, id, FIRST);
  expect(namesOf(matchupIn(session, id, FIRST).sides!.offense)).toEqual(namesOf(offense));
  phone.regainSignal();
  await until(session, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(namesOf(matchupIn(friend, id, FIRST).sides!.offense)).toEqual(namesOf(offense));
});

test('two quarterbacks who swap places keep their captain and sides', async () => {
  const { session, id } = await openAppWithBowl(4);
  const captainIn = () => {
    const { sides, matchup } = matchIn(session, id, FIRST);
    return sides[matchup!.captain]!.name;
  };
  const captain = captainIn();
  await pickSides(session, id, FIRST);
  const { sides } = matchupIn(session, id, FIRST);
  const { a, b } = matchIn(session, id, FIRST).sides;

  await session.swapBracketTeams(id, a!.id, b!.id);

  expect(matchIn(session, id, FIRST).sides).toEqual({ a: b, b: a });
  expect(captainIn()).toBe(captain);
  expect(matchupIn(session, id, FIRST).sides).toEqual(sides);
});

test('a restored result still has its sides after others were picked for its match', async () => {
  const { session, id } = await openAppWithBowl(4);
  for (const position of [FIRST, SECOND, FINAL]) {
    await playMatchup(session, id, position, 'a');
  }
  const { sides } = matchupIn(session, id, FINAL);
  // Someone else reaches the final, and has sides picked too.
  await session.deleteGame(matchIn(session, id, FIRST).game!.id, [FINAL]);
  await playMatchup(session, id, FIRST, 'b');
  await pickSides(session, id, FINAL);
  await session.deleteGame(matchIn(session, id, FIRST).game!.id);
  await playMatchup(session, id, FIRST, 'a');

  await session.restoreGame(deletedGameAt(session, FINAL).id);

  expect(matchIn(session, id, FINAL).game).toBeDefined();
  expect(matchupIn(session, id, FINAL).sides).toEqual(sides);
});

const NO_CATCH = { isTouchdown: true };
const NO_TOUCHDOWN = { isTouchdown: false };

/** A touchdown caught by the first player on offense in a matchup, if anyone is. */
function touchdownIn(
  session: ReturnType<typeof openApp>,
  bracketId: string,
  position: { round: number; slot: number },
) {
  const [receiver] = matchupIn(session, bracketId, position).sides!.offense;
  return { isTouchdown: true, caughtBy: receiver?.id };
}

/** Records the next drives of a matchup, in order, by whether each is a touchdown. */
async function recordDrives(
  session: ReturnType<typeof openApp>,
  bracketId: string,
  position: { round: number; slot: number },
  touchdowns: boolean[],
) {
  for (const isTouchdown of touchdowns) {
    const { order } = matchupIn(session, bracketId, position).next!;
    const result = isTouchdown ? touchdownIn(session, bracketId, position) : NO_TOUCHDOWN;
    await session.recordDrive(bracketId, position, order, result);
  }
}

/** Picks a matchup's sides and records all its drives, with one touchdown for the winner. */
async function playMatchup(
  session: ReturnType<typeof openApp>,
  bracketId: string,
  position: { round: number; slot: number },
  winner: 'a' | 'b',
) {
  await pickSides(session, bracketId, position);
  for (let drive = 0; drive < 4; drive++) {
    const { side } = matchupIn(session, bracketId, position).next!;
    await recordDrives(session, bracketId, position, [drive < 2 && side === winner]);
  }
}

/** Opens a group with a bowl of 4, and picks the sides of its first matchup. */
async function openAppWithMatchup(database: Connects = createInMemoryDatabase()) {
  const { session, id } = await openAppWithBowl(4, database);
  const [receiver] = await pickSides(session, id, FIRST);
  const { captain } = matchupIn(session, id, FIRST);
  const other: 'a' | 'b' = captain === 'a' ? 'b' : 'a';
  return { session, id, receiver, captain, other };
}

test('the captain drives first, and drives alternate with two each', async () => {
  const { session, id, captain, other } = await openAppWithMatchup();
  const order = [];

  // The captain scores first, so that it doesn't go to overtime.
  for (const isTouchdown of [true, false, false, false]) {
    order.push(matchupIn(session, id, FIRST).next!.side);
    await recordDrives(session, id, FIRST, [isTouchdown]);
  }

  expect(order).toEqual([captain, other, captain, other]);
  expect(matchupIn(session, id, FIRST).next).toBeUndefined();
  expect(matchupIn(session, id, FIRST).drives.map(({ side }) => side)).toEqual(order);
});

test('nobody drives until the sides are picked', async () => {
  const { session, id } = await openAppWithBowl(4);

  expect(matchupIn(session, id, FIRST).next).toBeUndefined();
  await expect(session.recordDrive(id, FIRST, 0, NO_TOUCHDOWN)).rejects.toThrow(/sides/);
  await expect(session.setFirstDrive(id, FIRST, 'b')).rejects.toThrow(/sides/);
});

test('who drives first can be swapped until the first drive, and new sides keep it', async () => {
  const { session, id, captain, other } = await openAppWithMatchup();

  await session.setFirstDrive(id, FIRST, other);
  expect(matchupIn(session, id, FIRST)).toMatchObject({ captain, next: { side: other } });
  await pickSides(session, id, FIRST);
  expect(matchupIn(session, id, FIRST)).toMatchObject({
    canSwapFirst: true,
    next: { side: other },
  });
  await recordDrives(session, id, FIRST, [false]);

  expect(matchupIn(session, id, FIRST)).toMatchObject({
    canSwapFirst: false,
    next: { side: captain },
  });
  await expect(session.setFirstDrive(id, FIRST, captain)).rejects.toThrow(/first drive/);
});

test.each([
  { captain: [true, true], other: [true, false], winner: 'captain', score: [2, 1] },
  { captain: [false, true], other: [false, false], winner: 'captain', score: [1, 0] },
  { captain: [true, false], other: [true, true], winner: 'other', score: [1, 2] },
  { captain: [false, false], other: [false, true], winner: 'other', score: [0, 1] },
])(
  'after two drives each, $score puts the $winner through',
  async ({ captain: captains, other: others, winner, score: [captainScore, otherScore] }) => {
    const { session, id, captain, other } = await openAppWithMatchup();
    const winningSide = winner === 'captain' ? captain : other;
    const { sides } = matchIn(session, id, FIRST);

    await recordDrives(session, id, FIRST, [captains[0], others[0], captains[1]]);
    // Until it is over, it counts for nobody.
    expect(matchIn(session, id, FIRST).game).toBeUndefined();
    expect(leaderboardIn(session)).toEqual([]);
    await recordDrives(session, id, FIRST, [others[1]]);

    const { game, matchup } = matchIn(session, id, FIRST);
    expect(game).toMatchObject({
      result: winningSide,
      score: { [captain]: captainScore, [other]: otherScore },
      date: session.today(),
    });
    expect(matchup!.next).toBeUndefined();
    expect(matchIn(session, id, FINAL).sides.a).toEqual(sides[winningSide]);
    const losingSide = winningSide === 'a' ? 'b' : 'a';
    // Receivers and defenders aren't listed, since they have no game.
    expect(leaderboardIn(session)).toMatchObject([
      { name: sides[winningSide]!.name, wins: 1, losses: 0, gamesPlayed: 1 },
      { name: sides[losingSide]!.name, wins: 0, losses: 1, gamesPlayed: 1 },
    ]);
  },
);

test.each([
  ['without a touchdown', false],
  ['with a touchdown on every drive', true],
])('a matchup level after two drives each %s goes to overtime', async (_, isTouchdown) => {
  const { session, id, captain } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, Array(3).fill(isTouchdown));
  expect(matchupIn(session, id, FIRST).next!.overtimeRound).toBeUndefined();

  await recordDrives(session, id, FIRST, [isTouchdown]);

  expect(matchIn(session, id, FIRST).game).toBeUndefined();
  expect(matchupIn(session, id, FIRST)).toMatchObject({
    next: { side: captain, order: 4, overtimeRound: 1 },
    winnerIfEnded: undefined,
  });
  await expect(session.endMatchup(id, FIRST)).rejects.toThrow();
  expect(leaderboardIn(session)).toEqual([]);
});

test.each([
  { rounds: 'one round', tries: [[true, false]], winner: 'captain', score: [1, 0] },
  { rounds: 'one round', tries: [[false, true]], winner: 'other', score: [0, 1] },
  {
    rounds: 'a round where both score',
    tries: [[true, true], [false, true]],
    winner: 'other',
    score: [1, 2],
  },
  {
    rounds: 'a round where neither scores',
    tries: [[false, false], [true, false]],
    winner: 'captain',
    score: [1, 0],
  },
  {
    rounds: 'several rounds',
    tries: [[false, false], [true, true], [false, false], [true, false]],
    winner: 'captain',
    score: [2, 1],
  },
])(
  'overtime ends after $rounds, once only the $winner scores',
  async ({ tries, winner, score: [captainScore, otherScore] }) => {
    const { session, id, captain, other } = await openAppWithMatchup();
    const winningSide = winner === 'captain' ? captain : other;
    const { sides } = matchIn(session, id, FIRST);
    await recordDrives(session, id, FIRST, Array(4).fill(false));

    for (const [index, [captainScores, otherScores]] of tries.entries()) {
      const overtimeRound = index + 1;
      const next = () => matchupIn(session, id, FIRST).next;
      expect(next()).toMatchObject({ side: captain, overtimeRound });
      await recordDrives(session, id, FIRST, [captainScores]);
      // Even if the first one scored, the other still has a try.
      expect(next()).toMatchObject({ side: other, overtimeRound });
      expect(matchupIn(session, id, FIRST).winnerIfEnded).toBeUndefined();
      expect(matchIn(session, id, FIRST).game).toBeUndefined();
      expect(leaderboardIn(session)).toEqual([]);
      await recordDrives(session, id, FIRST, [otherScores]);
    }

    const { game, matchup } = matchIn(session, id, FIRST);
    expect(game).toMatchObject({
      result: winningSide,
      score: { [captain]: captainScore, [other]: otherScore },
    });
    expect(matchup!.next).toBeUndefined();
    expect(matchup!.touchdowns).toEqual(game!.score);
    expect(matchIn(session, id, FINAL).sides.a).toEqual(sides[winningSide]);
    const losingSide = winningSide === 'a' ? 'b' : 'a';
    expect(leaderboardIn(session)).toMatchObject([
      { name: sides[winningSide]!.name, wins: 1, losses: 0, gamesPlayed: 1 },
      { name: sides[losingSide]!.name, wins: 0, losses: 1, gamesPlayed: 1 },
    ]);
    await expect(
      session.recordDrive(id, FIRST, matchup!.drives.length, touchdownIn(session, id, FIRST)),
    ).rejects.toThrow();
  },
);

test('overtime tries say who caught them and are marked with their round', async () => {
  const { session, id, receiver } = await openAppWithMatchup();
  const { defense } = matchupIn(session, id, FIRST).sides!;
  const catchBy = (order: number, playerId: string) =>
    session.recordDrive(id, FIRST, order, { isTouchdown: true, caughtBy: playerId });
  await recordDrives(session, id, FIRST, Array(4).fill(false));

  await expect(catchBy(4, defense[0].id)).rejects.toThrow(/offense/);
  await expect(session.recordDrive(id, FIRST, 4, NO_CATCH)).rejects.toThrow(/caught/);
  await catchBy(4, receiver.id);
  await recordDrives(session, id, FIRST, [true, false]);

  const { drives } = matchupIn(session, id, FIRST);
  expect(drives.map(({ overtimeRound }) => overtimeRound)).toEqual([
    undefined,
    undefined,
    undefined,
    undefined,
    1,
    1,
    2,
  ]);
  expect(drives.slice(4)).toMatchObject([
    { isTouchdown: true, caughtBy: receiver },
    { isTouchdown: true, caughtBy: receiver },
    { isTouchdown: false, caughtBy: undefined },
  ]);
});

test('deleting a result won in overtime clears its tries, and restoring brings them back', async () => {
  const { session, id, captain } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [false, false, false, false, true, false]);
  const before = matchIn(session, id, FIRST);

  await session.deleteGame(before.game!.id);
  expect(matchupIn(session, id, FIRST)).toMatchObject({
    drives: [],
    next: { side: captain, order: 0, overtimeRound: undefined },
  });
  await session.restoreGame(before.game!.id);

  expect(matchIn(session, id, FIRST)).toEqual(before);
});

test('overtime tries don’t count if another phone’s drive settles regulation', async () => {
  const database = createInMemoryDatabase();
  const { session, id, captain } = await openAppWithMatchup(database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  await recordDrives(session, id, FIRST, [true, false, false]);

  // Here it is level and goes to overtime, and on the other phone the captain wins.
  phone.loseSignal();
  await friend.recordDrive(id, FIRST, 3, NO_TOUCHDOWN);
  await recordDrives(session, id, FIRST, [true, false, true]);
  expect(matchIn(session, id, FIRST).game?.result).not.toBe(captain);
  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  for (const each of [session, friend]) {
    const { game, matchup } = matchIn(each, id, FIRST);
    expect(game).toMatchObject({ result: captain, score: { [captain]: 1 } });
    expect(matchup!.touchdowns).toEqual(game!.score);
    expect(matchup!.drives).toHaveLength(4);
  }
});

test('a touchdown has to say who on offense caught it', async () => {
  const { session, id, receiver } = await openAppWithMatchup();
  const { defense } = matchupIn(session, id, FIRST).sides!;
  const quarterback = matchIn(session, id, FIRST).sides.a!.players[0];
  const catchBy = (order: number, playerId: string) =>
    session.recordDrive(id, FIRST, order, { isTouchdown: true, caughtBy: playerId });

  for (const playerId of [defense[0].id, quarterback.id, 'stranger']) {
    await expect(catchBy(0, playerId)).rejects.toThrow(/offense/);
  }
  await expect(session.recordDrive(id, FIRST, 0, NO_CATCH)).rejects.toThrow(/caught/);
  expect(matchupIn(session, id, FIRST).drives).toEqual([]);
  await catchBy(0, receiver.id);
  await session.recordDrive(id, FIRST, 1, NO_TOUCHDOWN);

  expect(matchupIn(session, id, FIRST).drives).toMatchObject([
    { isTouchdown: true, caughtBy: receiver },
    { isTouchdown: false, caughtBy: undefined },
  ]);
});

/** Opens a group with a bowl of 5, and a drive in its matchup with two on offense. */
async function openAppWithTwoReceivers() {
  const { session, id } = await openAppWithBowl(5);
  const slot = bracketIn(session, id).rounds[0].findIndex(({ isBye }) => !isBye);
  const position = { round: 0, slot };
  const [first, second] = await pickSides(session, id, position);
  await session.recordDrive(id, position, 0, NO_TOUCHDOWN);
  return { session, id, position, first, second };
}

test('nobody has to catch a touchdown once everyone on offense left during the matchup', async () => {
  const { session, id, position, first, second } = await openAppWithTwoReceivers();
  const { sides } = matchupIn(session, id, position);

  await session.leaveBowl(id, first.id);
  expect(matchupIn(session, id, position).needsCatcher).toBe(true);
  await expect(session.recordDrive(id, position, 1, NO_CATCH)).rejects.toThrow(/caught/);

  await session.leaveBowl(id, second.id);
  expect(matchupIn(session, id, position)).toMatchObject({ needsCatcher: false, sides });
  await session.recordDrive(id, position, 1, NO_CATCH);
  const [, drive] = matchupIn(session, id, position).drives;
  expect(drive).toMatchObject({ isTouchdown: true, caughtBy: undefined });
});

test('a corrected drive can name someone who left, and has to name one only while one stays', async () => {
  const { session, id, position, first, second } = await openAppWithTwoReceivers();
  const { defense } = matchupIn(session, id, position).sides!;
  const correctTo = (caughtBy?: string) =>
    session.changeDrive(id, position, 0, { isTouchdown: true, caughtBy });
  const catcher = () => matchupIn(session, id, position).drives[0].caughtBy;

  await session.leaveBowl(id, first.id);
  await expect(correctTo()).rejects.toThrow(/caught/);
  await correctTo(first.id);
  expect(catcher()).toEqual(first);

  await session.leaveBowl(id, second.id);
  await expect(correctTo(defense[0].id)).rejects.toThrow(/offense/);
  await correctTo(second.id);
  expect(catcher()).toEqual(second);
  await correctTo();
  expect(catcher()).toBeUndefined();
});

test('a matchup can end early once the quarterback with a drive left can’t draw level', async () => {
  const { session, id, captain } = await openAppWithMatchup();
  const winnerNow = () => matchupIn(session, id, FIRST).winnerIfEnded;
  for (const isTouchdown of [true, false]) {
    await recordDrives(session, id, FIRST, [isTouchdown]);
    expect(winnerNow()).toBeUndefined();
    await expect(session.endMatchup(id, FIRST)).rejects.toThrow();
  }
  await recordDrives(session, id, FIRST, [true]);

  // It is only offered, so the last drive can still be played.
  expect(winnerNow()).toBe(captain);
  expect(matchupIn(session, id, FIRST).next).toBeDefined();
  expect(matchIn(session, id, FIRST).game).toBeUndefined();
  await session.endMatchup(id, FIRST);

  const { sides, game } = matchIn(session, id, FIRST);
  expect(game).toMatchObject({ result: captain, score: { [captain]: 2 } });
  expect(matchIn(session, id, FINAL).sides.a).toEqual(sides[captain]);
  expect(matchupIn(session, id, FIRST)).toMatchObject({
    next: undefined,
    winnerIfEnded: undefined,
  });
  await expect(session.endMatchup(id, FIRST)).rejects.toThrow();
  await expect(
    session.recordDrive(id, FIRST, 3, touchdownIn(session, id, FIRST)),
  ).rejects.toThrow();
});

test.each([
  ['one behind', [true, false, false]],
  ['level', [true, true, false]],
  ['ahead', [false, true, false]],
])('a matchup can’t end early while the quarterback with a drive left is %s', async (_, drives) => {
  const { session, id } = await openAppWithMatchup();

  await recordDrives(session, id, FIRST, drives);

  expect(matchupIn(session, id, FIRST).winnerIfEnded).toBeUndefined();
  await expect(session.endMatchup(id, FIRST)).rejects.toThrow();
});

test('a match in a bowl is won only by its drives, and one between teams has none', async () => {
  const { session, id } = await openAppWithMatchup();
  await expect(session.recordMatch(id, FIRST, { winner: 'a' })).rejects.toThrow(/drives/);

  const { session: basic, id: bracketId } = await openAppWithBracket(4);
  await expect(basic.recordDrive(bracketId, FIRST, 0, NO_TOUCHDOWN)).rejects.toThrow();
  await expect(basic.endMatchup(bracketId, FIRST)).rejects.toThrow();
});

test('the order of a bowl locks at the first drive', async () => {
  const { session, id } = await openAppWithMatchup();
  expect(bracketIn(session, id).canReorder).toBe(true);

  await recordDrives(session, id, FIRST, [false]);

  expect(bracketIn(session, id).canReorder).toBe(false);
  await expect(session.redrawBracket(id)).rejects.toThrow();
});

test('a finished bowl is in history with its champion and every result', async () => {
  const { session, id } = await openAppWithBowl(4);
  await playMatchup(session, id, FIRST, 'a');
  await playMatchup(session, id, SECOND, 'b');
  expect(groupIn(session).finishedBrackets).toEqual([]);
  await playMatchup(session, id, FINAL, 'b');

  const [bowl] = groupIn(session).finishedBrackets;
  expect(bowl).toMatchObject({ id, isBowl: true, finishedOn: session.today() });
  expect(bowl.champion).toEqual(bowl.rounds[0][1].sides.b);
  expect(bowl.rounds.flat().map(({ game }) => game?.score)).toEqual([
    { a: 1, b: 0 },
    { a: 0, b: 1 },
    { a: 0, b: 1 },
  ]);
  expect(groupIn(session).games.map(({ bracketMatch }) => bracketMatch?.isBowl)).toEqual([
    true,
    true,
    true,
  ]);
});

test('the matchup being played is the first with a drive but no result', async () => {
  const { session, id } = await openAppWithBowl(4);
  await pickSides(session, id, FIRST);
  await pickSides(session, id, SECOND);
  expect(bracketIn(session, id).playing).toBeUndefined();

  await recordDrives(session, id, SECOND, [true]);
  expect(bracketIn(session, id).playing).toEqual(SECOND);

  // Another one started, which comes before it.
  await recordDrives(session, id, FIRST, [true]);
  expect(bracketIn(session, id).playing).toEqual(FIRST);

  await recordDrives(session, id, FIRST, [false, false, false]);
  expect(matchIn(session, id, FIRST).game).toBeDefined();
  expect(bracketIn(session, id).playing).toEqual(SECOND);
});

test('a matchup that is forfeited after a drive is no longer being played', async () => {
  const { session, id, captain } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true]);
  expect(bracketIn(session, id).playing).toEqual(FIRST);

  await session.leaveBowl(id, quarterbackAt(session, id, FIRST, captain).id);

  expect(bracketIn(session, id).playing).toBeUndefined();
});

test('the next match to play is the one being played, or else the first left', async () => {
  const { session, id } = await openAppWithBowl(4);
  expect(bracketIn(session, id).nextToPlay).toEqual(FIRST);

  await pickSides(session, id, SECOND);
  await recordDrives(session, id, SECOND, [true]);
  expect(bracketIn(session, id).nextToPlay).toEqual(SECOND);

  await recordDrives(session, id, SECOND, [false, false, false]);
  expect(bracketIn(session, id).nextToPlay).toEqual(FIRST);
  await playMatchup(session, id, FIRST, 'a');
  expect(bracketIn(session, id).nextToPlay).toEqual(FINAL);
  await playMatchup(session, id, FINAL, 'a');
  expect(bracketIn(session, id).nextToPlay).toBeUndefined();
});

test('byes and forfeits are never the next match to play', async () => {
  const { session, id } = await openAppWithBowl(5);
  const slot = bracketIn(session, id).rounds[0].findIndex(({ isBye }) => !isBye);
  expect(slot).toBeGreaterThan(0);
  expect(bracketIn(session, id).nextToPlay).toEqual({ round: 0, slot });

  await session.leaveBowl(id, quarterbackAt(session, id, { round: 0, slot }, 'a').id);

  expect(bracketIn(session, id).nextToPlay).toEqual({ round: 1, slot: 0 });
});

test('no match between teams is ever the one being played', async () => {
  const { session, id } = await openAppWithBracket(4);
  expect(bracketIn(session, id).playing).toBeUndefined();

  await session.recordMatch(id, FIRST, { winner: 'a' });

  expect(bracketIn(session, id).playing).toBeUndefined();
});

test('two phones recording the same drive leave one, and the last to arrive wins', async () => {
  const database = createInMemoryDatabase();
  const { session, id, receiver } = await openAppWithMatchup(database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');

  phone.loseSignal();
  await friend.recordDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: receiver.id });
  await session.recordDrive(id, FIRST, 0, NO_TOUCHDOWN);
  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  for (const each of [session, friend]) {
    expect(matchupIn(each, id, FIRST)).toMatchObject({
      drives: [{ isTouchdown: true, caughtBy: { name: receiver.name } }],
      next: { order: 1 },
    });
  }

  // With signal, the second one sees that it was recorded, and can't record the next one
  // by mistake.
  await session.recordDrive(id, FIRST, 1, touchdownIn(session, id, FIRST));
  await expect(
    friend.recordDrive(id, FIRST, 1, touchdownIn(session, id, FIRST)),
  ).rejects.toThrow(/next/);
  expect(matchupIn(friend, id, FIRST).drives).toHaveLength(2);
});

test('a result follows the drives when two phones disagree about the last one', async () => {
  const database = createInMemoryDatabase();
  const { session, id, captain } = await openAppWithMatchup(database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  await recordDrives(session, id, FIRST, [true, false, false]);

  // Here the captain wins, and on the other phone it is level.
  phone.loseSignal();
  await friend.recordDrive(id, FIRST, 3, touchdownIn(session, id, FIRST));
  await session.recordDrive(id, FIRST, 3, NO_TOUCHDOWN);
  expect(matchIn(session, id, FIRST).game?.result).toBe(captain);
  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  for (const each of [session, friend]) {
    expect(matchIn(each, id, FIRST).game).toBeUndefined();
    expect(matchIn(each, id, FINAL).sides.a).toBeUndefined();
    expect(matchupIn(each, id, FIRST).next).toMatchObject({ order: 4, overtimeRound: 1 });
    expect(leaderboardIn(each)).toEqual([]);
  }
});

test('drives can be recorded without signal, and are shared on reconnecting', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect('phone-1');
  const { session, id, captain } = await openAppWithMatchup({ connect: () => phone });
  const friend = await joinOpenGroup(database, session, 'phone-2');
  phone.loseSignal();

  await recordDrives(session, id, FIRST, [true, false, false, false]);
  expect(matchIn(session, id, FIRST).game?.result).toBe(captain);
  expect(matchIn(friend, id, FIRST).game).toBeUndefined();
  phone.regainSignal();
  await until(session, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(matchIn(friend, id, FIRST).game?.result).toBe(captain);
  expect(matchupIn(friend, id, FIRST).drives).toHaveLength(4);
});

test('deleting a matchup’s result clears its drives, and restoring it brings them back', async () => {
  const { session, id, captain } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true, false, true]);
  await session.endMatchup(id, FIRST);
  const before = matchIn(session, id, FIRST);
  const { id: gameId } = before.game!;

  await session.deleteGame(gameId);
  expect(matchupIn(session, id, FIRST)).toMatchObject({
    drives: [],
    canPickSides: true,
    next: { side: captain, order: 0 },
  });
  await session.restoreGame(gameId);

  expect(matchIn(session, id, FIRST)).toEqual(before);
});

test('later matchups that are cleared lose their drives too', async () => {
  const { session, id } = await openAppWithBowl(4);
  for (const position of [FIRST, SECOND, FINAL]) {
    await playMatchup(session, id, position, 'a');
  }
  const { game } = matchIn(session, id, FIRST);
  await session.deleteGame(game!.id, game!.laterMatches);

  // The same two reach the final again.
  await playMatchup(session, id, FIRST, 'a');

  expect(matchupIn(session, id, FINAL).drives).toEqual([]);
});

test('a deleted result isn’t restored over a matchup that is being played again', async () => {
  const { session, id } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true, false, false, false]);
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(gameId);

  await recordDrives(session, id, FIRST, [false]);

  expect(deletedGameAt(session, FIRST).restoreProblem).toBe('matchup-changed');
  await expect(session.restoreGame(gameId)).rejects.toThrow();
  expect(matchupIn(session, id, FIRST).drives).toHaveLength(1);
});

/** Opens a group with a bowl of 4, on a phone whose clock moves on with every change. */
async function openAppWithBowlOverTime() {
  let time = Date.parse('2026-12-25T12:00:00Z');
  const session = openApp(undefined, undefined, undefined, undefined, {
    now: () => new Date((time += 1000)),
  });
  await until(session, 'no-group');
  await session.createGroup({ type: 'bowl', groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  for (const name of ['Alex', 'Kim', 'Pat']) await session.addPlayer(name);
  const id = await session.createBowl({
    name: 'Christmas Bowl',
    playerIds: idsOf(groupIn(session).players),
  });
  const skipDay = () => {
    time += 24 * 60 * 60 * 1000;
  };
  return { session, id, skipDay };
}

test('restoring a result brings back only the drives that went with it', async () => {
  const { session, id } = await openAppWithBowlOverTime();
  await pickSides(session, id, FIRST);
  await recordDrives(session, id, FIRST, [true, false, false, false]);
  await session.deleteGame(matchIn(session, id, FIRST).game!.id);
  // Played again, it ends a drive earlier.
  await recordDrives(session, id, FIRST, [true, false, true]);
  await session.endMatchup(id, FIRST);
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(gameId);

  await session.restoreGame(gameId);

  expect(matchupIn(session, id, FIRST).drives).toHaveLength(3);
});

test('deleting a result lists and clears a later matchup that is underway', async () => {
  const { session, id } = await openAppWithBowl(4);
  await playMatchup(session, id, FIRST, 'a');
  await playMatchup(session, id, SECOND, 'a');
  await pickSides(session, id, FINAL);
  await recordDrives(session, id, FINAL, [true, false]);
  const { game } = matchIn(session, id, FIRST);
  expect(game!.laterMatches).toEqual([FINAL]);

  await expect(session.deleteGame(game!.id)).rejects.toThrow(/cleared/);
  await session.deleteGame(game!.id, game!.laterMatches);
  await playMatchup(session, id, FIRST, 'a');
  // The same two are in the final again, and it starts over.
  expect(matchupIn(session, id, FINAL)).toMatchObject({ drives: [], next: { order: 0 } });

  await session.deleteGame(matchIn(session, id, FIRST).game!.id);
  await session.deleteGame(matchIn(session, id, SECOND).game!.id);
  expect(bracketIn(session, id).canReorder).toBe(true);
});

test('a result isn’t restored while someone who caught a touchdown is on defense', async () => {
  const { session, id, receiver } = await openAppWithMatchup();
  const { sides } = matchupIn(session, id, FIRST);
  await session.recordDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: receiver.id });
  await recordDrives(session, id, FIRST, [false, false, false]);
  const { id: gameId } = matchIn(session, id, FIRST).game!;
  await session.deleteGame(gameId);

  await session.pickOffense(id, FIRST, idsOf(sides!.defense));
  expect(deletedGameAt(session, FIRST).restoreProblem).toBe('matchup-changed');
  await expect(session.restoreGame(gameId)).rejects.toThrow();

  await session.pickOffense(id, FIRST, [receiver.id]);
  await session.restoreGame(gameId);
  expect(matchupIn(session, id, FIRST).drives[0].caughtBy).toEqual(receiver);
});

test('a drive that arrives after its matchup was deleted isn’t part of playing it again', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect('phone-1');
  const { session, id } = await openAppWithMatchup({ connect: () => phone });
  const friend = await joinOpenGroup(database, session, 'phone-2');
  await recordDrives(session, id, FIRST, [true, false, true]);
  // Without knowing of each other, one ends and deletes it, and the other plays on.
  phone.loseSignal();
  await session.endMatchup(id, FIRST);
  await session.deleteGame(matchIn(session, id, FIRST).game!.id);
  await recordDrives(friend, id, FIRST, [true]);
  phone.regainSignal();
  await until(session, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(deletedGameAt(session, FIRST).restoreProblem).toBeUndefined();

  await recordDrives(session, id, FIRST, [false, false, false]);

  expect(matchupIn(session, id, FIRST)).toMatchObject({ next: { order: 3 } });
  expect(matchupIn(session, id, FIRST).drives).toHaveLength(3);
});

/** The player who is the quarterback on one side of a match. */
function quarterbackAt(
  session: ReturnType<typeof openApp>,
  bracketId: string,
  position: { round: number; slot: number },
  side: 'a' | 'b',
) {
  const team = matchIn(session, bracketId, position).sides[side];
  if (!team) throw new Error(`Side ${side} isn’t known yet`);
  return team.players[0];
}

test('when a quarterback leaves before their matchup, the other goes on without a win', async () => {
  const { session, id } = await openAppWithBowl(4);
  const { a, b } = matchIn(session, id, FIRST).sides;

  await session.leaveBowl(id, a!.players[0].id);

  const match = matchIn(session, id, FIRST);
  expect(match).toMatchObject({ forfeitWinner: 'b', game: undefined, matchup: undefined });
  expect(match.sides.a!.hasLeft).toBe(true);
  expect(matchIn(session, id, FINAL).sides.a).toEqual(b);
  expect(b!.hasLeft).toBe(false);
  expect(groupIn(session).games).toEqual([]);
  expect(leaderboardIn(session)).toEqual([]);
  await expect(session.pickOffense(id, FIRST, [])).rejects.toThrow();
});

test('when a quarterback leaves during a matchup, it is forfeited and its drives stay', async () => {
  const { session, id, captain, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true, false, true]);
  const stays = quarterbackAt(session, id, FIRST, other);

  // Though the captain could have ended it as the winner.
  await session.leaveBowl(id, quarterbackAt(session, id, FIRST, captain).id);

  const { forfeitWinner, game, matchup } = matchIn(session, id, FIRST);
  expect({ forfeitWinner, game }).toEqual({ forfeitWinner: other, game: undefined });
  expect(matchup).toMatchObject({
    next: undefined,
    winnerIfEnded: undefined,
    canPickSides: false,
    canSwapFirst: false,
  });
  expect(matchup!.drives).toHaveLength(3);
  expect(quarterbackAt(session, id, FINAL, 'a')).toEqual(stays);
  expect(leaderboardIn(session)).toEqual([]);
  await expect(
    session.recordDrive(id, FIRST, 3, touchdownIn(session, id, FIRST)),
  ).rejects.toThrow(/over/);
  await expect(session.endMatchup(id, FIRST)).rejects.toThrow(/over/);
});

test('someone who left while waiting forfeits to whoever wins the match before', async () => {
  const { session, id } = await openAppWithBowl(4);
  await playMatchup(session, id, FIRST, 'a');
  const before = leaderboardIn(session);
  await session.leaveBowl(id, quarterbackAt(session, id, FINAL, 'a').id);
  // Finished matchups keep their results.
  expect(leaderboardIn(session)).toEqual(before);
  expect(matchIn(session, id, FIRST).game?.result).toBe('a');
  expect(bracketIn(session, id).champion).toBeUndefined();

  await playMatchup(session, id, SECOND, 'b');

  const champion = quarterbackAt(session, id, SECOND, 'b');
  const [bowl] = groupIn(session).finishedBrackets;
  expect(bowl.champion!.players).toEqual([champion]);
  expect(bowl.finishedOn).toBe(session.today());
  expect(leaderboardIn(session).find(({ name }) => name === champion.name)).toMatchObject({
    wins: 1,
    gamesPlayed: 1,
  });
  // It is over, so nobody else can leave it.
  await expect(session.leaveBowl(id, champion.id)).rejects.toThrow(/over/);
});

test('if both quarterbacks of a match left, the bowl still reaches a champion', async () => {
  const { session, id } = await openAppWithBowl(4);
  const [first, second] = [
    quarterbackAt(session, id, FIRST, 'b'),
    quarterbackAt(session, id, FIRST, 'a'),
  ];
  await session.leaveBowl(id, first.id);
  await session.leaveBowl(id, second.id);
  // Whoever left last had already gone on, and now forfeits the final.
  expect(matchIn(session, id, FIRST).forfeitWinner).toBe('a');

  await playMatchup(session, id, SECOND, 'a');

  const { champion } = bracketIn(session, id);
  expect(champion!.players).toEqual([quarterbackAt(session, id, SECOND, 'a')]);
  expect(groupIn(session).games).toHaveLength(1);
});

test('if everyone else leaves, the last one is champion without a game', async () => {
  const { session, id } = await openAppWithBowl(5);
  const [last, ...others] = groupIn(session).players;

  for (const { id: playerId } of others) await session.leaveBowl(id, playerId);

  const [bowl] = groupIn(session).finishedBrackets;
  expect(bowl.champion!.name).toBe(last.name);
  expect(bowl.finishedOn).toBe(session.today());
  expect(leaderboardIn(session)).toEqual([]);
});

test('someone who left can’t be picked in later matchups, and sides with them are picked again', async () => {
  const { session, id } = await openAppWithBowl(6);
  const played = { round: 0, slot: 1 };
  const waiting = { round: 0, slot: 3 };
  await playMatchup(session, id, played, 'a');
  const { sides: playedSides } = matchupIn(session, id, played);
  const { available, captain } = matchupIn(session, id, waiting);
  const first = captain === 'a' ? 'b' : 'a';
  // Knocked out already, so this gives nobody a forfeit.
  const leaver = quarterbackAt(session, id, played, 'b');
  const others = available.filter((player) => player.id !== leaver.id);
  await session.pickOffense(id, waiting, [leaver.id, others[0].id]);
  await session.setFirstDrive(id, waiting, first);

  await session.leaveBowl(id, leaver.id);

  expect(matchupIn(session, id, waiting)).toMatchObject({
    offenseSize: 2,
    hasExtraReceiver: true,
    sides: undefined,
    next: undefined,
  });
  expect(namesOf(matchupIn(session, id, waiting).available)).toEqual(namesOf(others));
  await expect(
    session.pickOffense(id, waiting, [leaver.id, others[0].id]),
  ).rejects.toThrow();
  await pickSides(session, id, waiting);
  expect(matchupIn(session, id, waiting).next!.side).toBe(first);
  expect(matchupIn(session, id, played).sides).toEqual(playedSides);
});

test('a matchup underway keeps its sides when a receiver leaves', async () => {
  const { session, id, receiver } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true]);
  const before = matchupIn(session, id, FIRST);

  await session.leaveBowl(id, receiver.id);

  // Nobody is left on offense to catch a touchdown.
  expect(matchupIn(session, id, FIRST)).toEqual({ ...before, needsCatcher: false });
});

test('a matchup can be played with one other player left, or none', async () => {
  const { session, id } = await openAppWithBowl(4);
  await playMatchup(session, id, FIRST, 'a');
  await playMatchup(session, id, SECOND, 'a');
  const [one, two] = matchupIn(session, id, FINAL).available;

  await session.leaveBowl(id, one.id);
  // Nobody can sit out when there is only one receiver.
  expect(matchupIn(session, id, FINAL)).toMatchObject({
    offenseSize: 1,
    hasExtraReceiver: false,
  });
  await session.leaveBowl(id, two.id);
  await pickSides(session, id, FINAL);
  expect(matchupIn(session, id, FINAL).sides).toEqual({ offense: [], defense: [] });
  const { next } = matchupIn(session, id, FINAL);
  const scored = next!.side === 'b' ? 0 : 1;
  for (const order of [0, 1, 2, 3]) {
    const result = order === scored ? NO_CATCH : NO_TOUCHDOWN;
    await session.recordDrive(id, FINAL, order, result);
  }

  // Correcting one doesn't ask who caught it either.
  await session.changeDrive(id, FINAL, scored + 2, NO_CATCH);
  expect(matchIn(session, id, FINAL).game?.score).toEqual({ a: 0, b: 2 });
  expect(bracketIn(session, id).champion).toEqual(matchIn(session, id, FINAL).sides.b);
});

test('only someone still in a bowl can leave it', async () => {
  const { session, id } = await openAppWithBowl(4);
  const outsider = await session.addPlayer('Latecomer');
  const [player] = bracketIn(session, id).teams[0].players;
  await session.leaveBowl(id, player.id);

  await expect(session.leaveBowl(id, player.id)).rejects.toThrow(/already left/);
  await expect(session.leaveBowl(id, outsider)).rejects.toThrow();
  const { session: basic, id: cup, teams } = await openAppWithBracket(4);
  await expect(basic.leaveBowl(cup, teams[0].playerIds[0])).rejects.toThrow();
});

/** Opens a bowl of 8 where only the first semifinal and the final are left to play. */
async function openAppBeforeSemifinal() {
  const { session, id } = await openAppWithBowl(8);
  const semifinal = { round: 1, slot: 0 };
  const final = { round: 2, slot: 0 };
  await playMatchup(session, id, FIRST, 'a');
  await playMatchup(session, id, SECOND, 'a');
  await playMatchup(session, id, { round: 0, slot: 2 }, 'a');
  await playMatchup(session, id, { round: 0, slot: 3 }, 'a');
  await playMatchup(session, id, { round: 1, slot: 1 }, 'a');
  return { session, id, semifinal, final };
}

test('deleting a result lists and clears what was played after a forfeit', async () => {
  const { session, id, semifinal, final } = await openAppBeforeSemifinal();
  await pickSides(session, id, semifinal);
  await recordDrives(session, id, semifinal, [false]);
  await session.leaveBowl(id, quarterbackAt(session, id, semifinal, 'b').id);
  await pickSides(session, id, final);
  await recordDrives(session, id, final, [false]);
  const underway = matchIn(session, id, FIRST).game!;
  // The forfeited one has a drive that is cleared too.
  expect(underway.laterMatches).toEqual([semifinal, final]);
  await recordDrives(session, id, final, [true, false, false]);
  const { id: gameId, laterMatches } = matchIn(session, id, FIRST).game!;
  expect(laterMatches).toEqual([semifinal, final]);
  await expect(session.deleteGame(gameId, [semifinal])).rejects.toThrow(/cleared/);

  await session.deleteGame(gameId, laterMatches);
  await playMatchup(session, id, FIRST, 'a');

  expect(matchIn(session, id, semifinal)).toMatchObject({ matchup: undefined });
  expect(matchIn(session, id, final).game).toBeUndefined();
  expect(matchupIn(session, id, final).drives).toEqual([]);
});

test('a deleted result isn’t restored once a later match was played after a forfeit', async () => {
  const { session, id, semifinal, final } = await openAppBeforeSemifinal();
  await playMatchup(session, id, semifinal, 'a');
  const { id: gameId } = matchIn(session, id, semifinal).game!;
  await session.deleteGame(gameId);
  await session.leaveBowl(id, quarterbackAt(session, id, semifinal, 'a').id);
  expect(deletedGameAt(session, semifinal).restoreProblem).toBeUndefined();

  // The other one went on, and is already playing the final.
  await pickSides(session, id, final);
  await recordDrives(session, id, final, [false]);

  expect(deletedGameAt(session, semifinal).restoreProblem).toBe('later-match-played');
  await expect(session.restoreGame(gameId)).rejects.toThrow();
});

test('everyone sees who left, also after leaving without signal', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect('phone-1');
  const { session, id } = await openAppWithBowl(4, { connect: () => phone });
  const friend = await joinOpenGroup(database, session, 'phone-2');
  phone.loseSignal();
  await session.leaveBowl(id, quarterbackAt(session, id, FIRST, 'a').id);
  expect(matchIn(friend, id, FIRST).forfeitWinner).toBeUndefined();
  phone.regainSignal();
  await until(session, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  expect(matchIn(friend, id, FIRST).forfeitWinner).toBe('b');
});

test('a result is deleted and restored alone if the same quarterback goes on by forfeit', async () => {
  const { session, id } = await openAppWithBowl(4);
  await playMatchup(session, id, FIRST, 'a');
  await playMatchup(session, id, SECOND, 'a');
  await session.leaveBowl(id, quarterbackAt(session, id, FIRST, 'b').id);
  await pickSides(session, id, FINAL);
  await recordDrives(session, id, FINAL, [true]);
  const before = matchIn(session, id, FINAL);
  const { id: gameId, laterMatches } = matchIn(session, id, FIRST).game!;
  expect(laterMatches).toEqual([]);

  await session.deleteGame(gameId);
  expect(matchIn(session, id, FINAL)).toEqual(before);
  expect(deletedGameAt(session, FIRST).restoreProblem).toBeUndefined();
  await session.restoreGame(gameId);

  expect(matchIn(session, id, FIRST).game?.id).toBe(gameId);
  expect(matchIn(session, id, FINAL)).toEqual(before);
});

test('any drive can be corrected, including who caught it', async () => {
  const { session, id, receiver, captain } = await openAppWithMatchup();
  const { defense } = matchupIn(session, id, FIRST).sides!;
  await recordDrives(session, id, FIRST, [false, false]);

  await session.changeDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: receiver.id });
  expect(matchupIn(session, id, FIRST)).toMatchObject({
    drives: [{ isTouchdown: true, caughtBy: { name: receiver.name } }, { isTouchdown: false }],
    touchdowns: { [captain]: 1 },
    next: { order: 2 },
  });

  await expect(session.changeDrive(id, FIRST, 0, NO_CATCH)).rejects.toThrow(/caught/);
  await expect(
    session.changeDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: defense[0].id }),
  ).rejects.toThrow(/offense/);
  await expect(
    session.changeDrive(id, FIRST, 2, touchdownIn(session, id, FIRST)),
  ).rejects.toThrow(/no drive/);
});

test('correcting a drive can change who won, and the bracket and leaderboard follow', async () => {
  const { session, id, captain, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true, false, false, true]);
  await recordDrives(session, id, FIRST, [true, false]);
  expect(matchIn(session, id, FIRST).game?.result).toBe(captain);

  // The second overtime try was a touchdown, and the first wasn't.
  await session.changeDrive(id, FIRST, 5, touchdownIn(session, id, FIRST));
  await session.changeDrive(id, FIRST, 4, NO_TOUCHDOWN);

  const { game, sides, matchup } = matchIn(session, id, FIRST);
  expect(game).toMatchObject({ result: other, score: { [captain]: 1, [other]: 2 } });
  expect(matchup!.drives).toHaveLength(6);
  expect(matchIn(session, id, FINAL).sides.a).toEqual(sides[other]);
  expect(groupIn(session).games).toHaveLength(1);
  expect(leaderboardIn(session)[0]).toMatchObject({
    name: sides[other]!.players[0].name,
    wins: 1,
  });
});

test('a correction that makes a matchup level reopens it for overtime', async () => {
  const { session, id, captain, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true, false, false, false]);

  await session.changeDrive(id, FIRST, 0, NO_TOUCHDOWN);

  expect(matchIn(session, id, FIRST)).toMatchObject({
    game: undefined,
    matchup: { next: { side: captain, order: 4, overtimeRound: 1 } },
  });
  expect(matchIn(session, id, FINAL).sides.a).toBeUndefined();
  expect(leaderboardIn(session)).toEqual([]);
  // The old result can't come back over it.
  expect(deletedGameAt(session, FIRST).restoreProblem).toBe('matchup-changed');

  await recordDrives(session, id, FIRST, [false, true]);
  expect(matchIn(session, id, FIRST).game).toMatchObject({ result: other });
  expect(groupIn(session).deletedGames).toEqual([]);
});

test('a matchup that was ended early goes on if a correction lets the other draw level', async () => {
  const { session, id, receiver, captain, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true, false, true]);
  await session.endMatchup(id, FIRST);

  // Only who caught it changes, so it stays over.
  await session.changeDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: receiver.id });
  expect(matchIn(session, id, FIRST).game).toMatchObject({ result: captain });

  await session.changeDrive(id, FIRST, 1, touchdownIn(session, id, FIRST));
  expect(matchIn(session, id, FIRST)).toMatchObject({
    game: undefined,
    matchup: { next: { side: other, order: 3 } },
  });
});

test('correcting regulation so that it settles the matchup removes overtime once agreed', async () => {
  const { session, id, captain, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [false, false, false, false, true]);
  const before = matchIn(session, id, FIRST);
  const agreed = session.checkDriveChange(id, FIRST, 1, touchdownIn(session, id, FIRST));
  expect(agreed).toEqual({ advancing: other, removedTries: 1, matchesToClear: [] });

  await expect(
    session.changeDrive(id, FIRST, 1, touchdownIn(session, id, FIRST)),
  ).rejects.toThrow(/removed/);
  expect(matchIn(session, id, FIRST)).toEqual(before);
  // Another try that was recorded meanwhile wasn't agreed to.
  await recordDrives(session, id, FIRST, [false]);
  expect(matchIn(session, id, FIRST).game?.result).toBe(captain);
  await expect(
    session.changeDrive(id, FIRST, 1, touchdownIn(session, id, FIRST), agreed),
  ).rejects.toThrow(/removed/);

  await session.changeDrive(
    id,
    FIRST,
    1,
    touchdownIn(session, id, FIRST),
    session.checkDriveChange(id, FIRST, 1, touchdownIn(session, id, FIRST)),
  );
  expect(matchIn(session, id, FIRST)).toMatchObject({
    game: { result: other, score: { [captain]: 0, [other]: 1 } },
    matchup: { next: undefined },
  });
  expect(matchupIn(session, id, FIRST).drives).toHaveLength(4);

  // Level again, overtime starts over.
  await session.changeDrive(id, FIRST, 1, NO_TOUCHDOWN);
  expect(matchupIn(session, id, FIRST)).toMatchObject({ next: { order: 4 } });
});

test('a correction that settles an open matchup records its result', async () => {
  const { session, id, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [false, false, false, false]);

  await session.changeDrive(id, FIRST, 3, touchdownIn(session, id, FIRST));

  expect(matchIn(session, id, FIRST).game).toMatchObject({
    result: other,
    date: session.today(),
  });
  expect(groupIn(session).games).toHaveLength(1);
});

test('correcting a drive clears later matchups only if who advanced changes, once agreed', async () => {
  const { session, id } = await openAppWithBowl(4);
  for (const position of [FIRST, SECOND, FINAL]) {
    await playMatchup(session, id, position, 'a');
  }
  const final = matchIn(session, id, FINAL);
  const scored = matchupIn(session, id, FIRST).drives.findIndex((drive) => drive.isTouchdown);

  // One more touchdown for the winner changes the score, but nothing later.
  expect(session.checkDriveChange(id, FIRST, scored + 2, touchdownIn(session, id, FIRST))).toEqual({
    advancing: 'a',
    removedTries: 0,
    matchesToClear: [],
  });
  await session.changeDrive(id, FIRST, scored + 2, touchdownIn(session, id, FIRST));
  expect(matchIn(session, id, FIRST).game?.score).toEqual({ a: 2, b: 0 });
  expect(matchIn(session, id, FINAL)).toEqual(final);
  await session.changeDrive(id, FIRST, scored + 2, NO_TOUCHDOWN);

  const before = groupIn(session);
  const agreed = session.checkDriveChange(id, FIRST, scored, NO_TOUCHDOWN);
  expect(agreed).toEqual({ advancing: undefined, removedTries: 0, matchesToClear: [FINAL] });
  await expect(session.changeDrive(id, FIRST, scored, NO_TOUCHDOWN)).rejects.toThrow(/cleared/);
  expect(groupIn(session)).toEqual(before);

  await session.changeDrive(id, FIRST, scored, NO_TOUCHDOWN, agreed);
  expect(groupIn(session).games.map(({ bracketMatch }) => bracketMatch)).toMatchObject([SECOND]);
  await recordDrives(session, id, FIRST, [scored === 0, scored === 1]);
  // The same two are in the final again, and it starts over.
  expect(matchupIn(session, id, FINAL)).toMatchObject({ drives: [], next: { order: 0 } });
});

test('a correction can settle a matchup that was forfeited, and clears what followed', async () => {
  const { session, id, captain, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [false, false, false, false]);
  await session.leaveBowl(id, quarterbackAt(session, id, FIRST, captain).id);
  await playMatchup(session, id, SECOND, 'a');
  await pickSides(session, id, FINAL);
  await recordDrives(session, id, FINAL, [true]);

  // Who stayed won after all, so they still go on.
  expect(session.checkDriveChange(id, FIRST, 1, touchdownIn(session, id, FIRST))).toMatchObject({
    advancing: other,
    matchesToClear: [],
  });
  const agreed = session.checkDriveChange(id, FIRST, 0, touchdownIn(session, id, FIRST));
  expect(agreed).toMatchObject({ advancing: captain, matchesToClear: [FINAL] });
  await session.changeDrive(id, FIRST, 0, touchdownIn(session, id, FIRST), agreed);

  expect(matchIn(session, id, FIRST)).toMatchObject({
    game: { result: captain },
    forfeitWinner: undefined,
  });
  expect(matchIn(session, id, FINAL)).toMatchObject({ forfeitWinner: 'b' });
});

test('a drive corrected without signal is refused if its matchup was deleted meanwhile', async () => {
  const database = createInMemoryDatabase();
  const { session, id, captain } = await openAppWithMatchup(database);
  await recordDrives(session, id, FIRST, [true, false, false, false]);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');

  phone.loseSignal();
  await friend.changeDrive(id, FIRST, 2, touchdownIn(session, id, FIRST));
  expect(matchIn(friend, id, FIRST).game?.score).toMatchObject({ [captain]: 2 });
  await session.deleteGame(matchIn(session, id, FIRST).game!.id);
  phone.regainSignal();

  await until(friend, 'group', ({ wasChangeRefused }) => wasChangeRefused);
  expect(matchupIn(friend, id, FIRST).drives).toEqual([]);
});

test('a result that was corrected away isn’t restored once its drives are cleared', async () => {
  const { session, id } = await openAppWithBowlOverTime();
  for (const position of [FIRST, SECOND, FINAL]) {
    await playMatchup(session, id, position, 'a');
  }
  const correct = (position: typeof FIRST, isTouchdown: boolean) => {
    const order = matchupIn(session, id, position).drives.findIndex(({ side }) => side === 'a');
    const result = isTouchdown ? touchdownIn(session, id, position) : NO_TOUCHDOWN;
    const agreed = session.checkDriveChange(id, position, order, result);
    return session.changeDrive(id, position, order, result, agreed);
  };
  await correct(FINAL, false);
  // Clears the drives of the final, and then the same two are in it again.
  await correct(FIRST, false);
  await correct(FIRST, true);
  expect(matchupIn(session, id, FINAL).drives).toEqual([]);

  const old = deletedGameAt(session, FINAL);
  expect(old.restoreProblem).toBe('matchup-changed');
  await expect(session.restoreGame(old.id)).rejects.toThrow();
});

test('a result that a correction brings about is dated when the matchup was played', async () => {
  const { session, id, skipDay } = await openAppWithBowlOverTime();
  await playMatchup(session, id, FIRST, 'a');
  const { drives } = matchupIn(session, id, FIRST);
  const scored = drives.findIndex(({ isTouchdown }) => isTouchdown);

  skipDay();
  await session.changeDrive(id, FIRST, scored, NO_TOUCHDOWN);
  await session.changeDrive(id, FIRST, scored, touchdownIn(session, id, FIRST));

  expect(session.today()).toBe('2026-12-26');
  expect(matchIn(session, id, FIRST).game).toMatchObject({ result: 'a', date: '2026-12-25' });
});

test('a touchdown counts for the quarterback and for whoever caught it', async () => {
  const { session, id, receiver, captain, other } = await openAppWithMatchup();
  const { defense } = matchupIn(session, id, FIRST).sides!;
  await session.recordDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: receiver.id });
  await session.recordDrive(id, FIRST, 1, { isTouchdown: true, caughtBy: receiver.id });
  await session.recordDrive(id, FIRST, 2, touchdownIn(session, id, FIRST));
  await session.recordDrive(id, FIRST, 3, NO_TOUCHDOWN);

  const totalsAt = (side: 'a' | 'b') =>
    session.touchdownTotals(quarterbackAt(session, id, FIRST, side).id);
  expect(totalsAt(captain)).toEqual({ asQuarterback: 2, caught: 0 });
  expect(totalsAt(other)).toEqual({ asQuarterback: 1, caught: 0 });
  expect(session.touchdownTotals(receiver.id)).toEqual({ asQuarterback: 0, caught: 3 });
  expect(session.touchdownTotals(defense[0].id)).toEqual({ asQuarterback: 0, caught: 0 });
});

test('a touchdown stored without a catch still counts, and a correction has to name one', async () => {
  const database = createInMemoryDatabase();
  const { session, id, receiver, captain } = await openAppWithMatchup(database);
  // A phone with an older copy of the app, which didn't ask for a catch.
  const storage = database.connect('phone-2');
  const older: Storage = {
    ...storage,
    write: (records) =>
      storage.write(
        records.map((record) =>
          record.kind === 'drive' ? { ...record, caughtBy: null } : record,
        ),
      ),
  };
  const friend = await joinOpenGroup({ connect: () => older }, session, 'phone-2');
  await recordDrives(friend, id, FIRST, [true]);

  const [drive] = matchupIn(session, id, FIRST).drives;
  expect(drive).toMatchObject({ isTouchdown: true, caughtBy: undefined });
  expect(matchupIn(session, id, FIRST).touchdowns).toMatchObject({ [captain]: 1 });
  const quarterback = quarterbackAt(session, id, FIRST, captain).id;
  expect(session.touchdownTotals(quarterback)).toEqual({ asQuarterback: 1, caught: 0 });
  expect(session.touchdownTotals(receiver.id)).toEqual({ asQuarterback: 0, caught: 0 });

  await expect(session.changeDrive(id, FIRST, 0, NO_CATCH)).rejects.toThrow(/caught/);
  await session.changeDrive(id, FIRST, 0, touchdownIn(session, id, FIRST));
  expect(session.touchdownTotals(quarterback)).toEqual({ asQuarterback: 1, caught: 0 });
  expect(session.touchdownTotals(receiver.id)).toEqual({ asQuarterback: 0, caught: 1 });
});

test('overtime touchdowns count in the totals, but not tries after the matchup was decided', async () => {
  const database = createInMemoryDatabase();
  const { session, id, receiver, captain, other } = await openAppWithMatchup(database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  const first = quarterbackAt(session, id, FIRST, captain).id;
  const second = quarterbackAt(session, id, FIRST, other).id;
  await recordDrives(session, id, FIRST, [false, false, false]);

  // Here it goes to overtime, and on the other phone it is decided without it.
  phone.loseSignal();
  await friend.recordDrive(id, FIRST, 3, touchdownIn(session, id, FIRST));
  await recordDrives(session, id, FIRST, [false]);
  await session.recordDrive(id, FIRST, 4, { isTouchdown: true, caughtBy: receiver.id });
  await recordDrives(session, id, FIRST, [false]);
  expect(session.touchdownTotals(first)).toEqual({ asQuarterback: 1, caught: 0 });
  expect(session.touchdownTotals(receiver.id)).toEqual({ asQuarterback: 0, caught: 1 });
  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  for (const each of [session, friend]) {
    expect(each.touchdownTotals(first)).toEqual({ asQuarterback: 0, caught: 0 });
    expect(each.touchdownTotals(second)).toEqual({ asQuarterback: 1, caught: 0 });
    // Only the one on the other phone, not the overtime try.
    expect(each.touchdownTotals(receiver.id)).toEqual({ asQuarterback: 0, caught: 1 });
  }
});

test('touchdown totals add up every bowl, without deleted matchups and bowls', async () => {
  const { session, id, receiver, captain } = await openAppWithMatchup();
  const caught = () => session.touchdownTotals(receiver.id).caught;
  await session.recordDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: receiver.id });
  await recordDrives(session, id, FIRST, [false, false, false]);
  const another = await session.createBowl({
    name: 'Another Bowl',
    playerIds: idsOf(groupIn(session).players),
  });
  const position = [FIRST, SECOND].find((each) =>
    matchupIn(session, another, each).available.some((player) => player.id === receiver.id),
  )!;
  await session.pickOffense(another, position, [receiver.id]);
  await session.recordDrive(another, position, 0, { isTouchdown: true, caughtBy: receiver.id });
  expect(caught()).toBe(2);

  const quarterback = quarterbackAt(session, id, FIRST, captain).id;
  const before = session.touchdownTotals(quarterback).asQuarterback;
  const gameId = matchIn(session, id, FIRST).game!.id;
  await session.deleteGame(gameId);
  expect(caught()).toBe(1);
  expect(session.touchdownTotals(quarterback).asQuarterback).toBe(before - 1);
  await session.restoreGame(gameId);
  expect(caught()).toBe(2);

  await session.deleteBracket(another);
  expect(caught()).toBe(1);
  await session.restoreBracket(another);
  expect(caught()).toBe(2);
});

test('touchdowns from before a matchup was forfeited still count', async () => {
  const { session, id, receiver, captain } = await openAppWithMatchup();
  const quarterback = quarterbackAt(session, id, FIRST, captain).id;
  await session.recordDrive(id, FIRST, 0, { isTouchdown: true, caughtBy: receiver.id });

  await session.leaveBowl(id, quarterback);

  expect(session.touchdownTotals(quarterback)).toEqual({ asQuarterback: 1, caught: 0 });
  expect(session.touchdownTotals(receiver.id)).toEqual({ asQuarterback: 0, caught: 1 });
});

test('touchdowns don’t count once another phone’s drive puts someone else in the matchup', async () => {
  const database = createInMemoryDatabase();
  const { session, id, captain, other } = await openAppWithMatchup(database);
  const phone = database.connect('phone-2');
  const friend = await joinOpenGroup({ connect: () => phone }, session, 'phone-2');
  await playMatchup(session, id, SECOND, 'a');
  await recordDrives(session, id, FIRST, [true, true, false]);
  const finalist = quarterbackAt(session, id, FIRST, other).id;

  // Here the other quarterback wins, and on the other phone it is level.
  phone.loseSignal();
  await friend.recordDrive(id, FIRST, 3, NO_TOUCHDOWN);
  await recordDrives(friend, id, FIRST, [true, false]);
  await recordDrives(session, id, FIRST, [true]);
  await pickSides(session, id, FINAL);
  await recordDrives(session, id, FINAL, [true, true]);
  expect(session.touchdownTotals(finalist)).toEqual({ asQuarterback: 3, caught: 0 });
  phone.regainSignal();
  await until(friend, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);

  for (const each of [session, friend]) {
    expect(matchIn(each, id, FIRST).game?.result).toBe(captain);
    expect(matchupIn(each, id, FINAL).drives).toEqual([]);
    expect(each.touchdownTotals(finalist)).toEqual({ asQuarterback: 1, caught: 0 });
  }
});

/** Starts a bowl with everyone, which one of them wins because all the others leave. */
async function winBowl(session: ReturnType<typeof openApp>, winner: string) {
  const { players } = groupIn(session);
  const id = await session.createBowl({ name: `${winner}’s Bowl`, playerIds: idsOf(players) });
  for (const { id: playerId, name } of players) {
    if (name !== winner) await session.leaveBowl(id, playerId);
  }
  return id;
}

/** Each leader's rank, name and count. */
const listLeaders = (leaders: CountRow[]) =>
  leaders.map(({ rank, player, count }) => [rank, player.name, count]);

test('bowls won count forfeited finals, equal ones share a rank, and nobody without one is listed', async () => {
  const { session } = await openAppWithBowlOverTime();
  for (const winner of ['Pat', 'Kim', 'Alex', 'Kim', 'Alex']) await winBowl(session, winner);

  // The bowl that is still open has no champion, and Sam never won one.
  expect(listLeaders(session.bowlLeadersFor('all').bowlsWon)).toEqual([
    [1, 'Alex', 2],
    [1, 'Kim', 2],
    [3, 'Pat', 1],
  ]);
});

test('touchdowns are listed as thrown and as caught, and equal players share a rank', async () => {
  const { session, id, receiver, captain, other } = await openAppWithMatchup();
  await recordDrives(session, id, FIRST, [true, true, false, false]);
  const quarterbacks = [captain, other].map(
    (side) => quarterbackAt(session, id, FIRST, side).name,
  );

  const { thrown, caught } = session.bowlLeadersFor('all');

  expect(listLeaders(thrown)).toEqual(quarterbacks.sort().map((name) => [1, name, 1]));
  expect(listLeaders(caught)).toEqual([[1, receiver.name, 2]]);
});

test('in a period, a bowl counts by when it finished and a touchdown by when it was recorded', async () => {
  const { session, id, skipDay } = await openAppWithBowlOverTime();
  const skipDays = (count: number) => {
    for (let day = 0; day < count; day++) skipDay();
  };
  // On December 25, 26 and 27.
  for (const position of [FIRST, SECOND, FINAL]) {
    await playMatchup(session, id, position, 'a');
    skipDay();
  }
  const champion = bracketIn(session, id).champion!.name;
  const weekly = () => {
    const { bowlsWon, thrown, caught } = session.bowlLeadersFor('week');
    const add = (rows: CountRow[]) => rows.reduce((sum, { count }) => sum + count, 0);
    return { bowlsWon: listLeaders(bowlsWon), thrown: add(thrown), caught: add(caught) };
  };

  // From December 27, so only the final counts, and with it the whole bowl.
  skipDays(6);
  expect(session.today()).toBe('2027-01-03');
  expect(weekly()).toEqual({ bowlsWon: [[1, champion, 1]], thrown: 1, caught: 1 });

  // Correcting an old touchdown doesn't make it a new one.
  const { drives } = matchupIn(session, id, FIRST);
  const order = drives.findIndex(({ isTouchdown }) => isTouchdown);
  await session.changeDrive(id, FIRST, order, touchdownIn(session, id, FIRST));
  expect(weekly()).toMatchObject({ thrown: 1, caught: 1 });

  skipDay();
  expect(weekly()).toEqual({ bowlsWon: [], thrown: 0, caught: 0 });
  expect(listLeaders(session.bowlLeadersFor('month').bowlsWon)).toEqual([[1, champion, 1]]);
});

test('ending a matchup on a later day doesn’t change when its touchdowns were recorded', async () => {
  const { session, id, skipDay } = await openAppWithBowlOverTime();
  await pickSides(session, id, FIRST);
  await recordDrives(session, id, FIRST, [true, false, true]);
  for (let day = 0; day < 8; day++) skipDay();

  await session.endMatchup(id, FIRST);

  expect(session.bowlLeadersFor('week')).toEqual({ bowlsWon: [], thrown: [], caught: [] });
  expect(session.bowlLeadersFor('all').thrown).toMatchObject([{ count: 2 }]);
});

test('deleting, restoring or correcting a bowl changes every view of its leaders', async () => {
  const { session, id } = await openAppWithBowlOverTime();
  for (const position of [FIRST, SECOND, FINAL]) await playMatchup(session, id, position, 'a');
  const views = () => {
    const { bowlsWon, thrown, caught } = session.bowlLeadersFor('all');
    return { wins: leaderboardIn(session), bowlsWon, thrown, caught };
  };
  const before = views();
  const [champion, runnerUp] = [
    quarterbackAt(session, id, FINAL, 'a').name,
    quarterbackAt(session, id, FINAL, 'b').name,
  ];
  expect(listLeaders(before.bowlsWon)).toEqual([[1, champion, 1]]);

  await session.deleteBracket(id);
  expect(views()).toEqual({ wins: [], bowlsWon: [], thrown: [], caught: [] });
  await session.restoreBracket(id);
  expect(views()).toEqual(before);

  // The final's touchdown was the other quarterback's, so that one is the champion.
  const { drives } = matchupIn(session, id, FINAL);
  const scored = drives.findIndex(({ isTouchdown }) => isTouchdown);
  const missed = drives.findIndex(({ side }) => side === 'b');
  await session.changeDrive(id, FINAL, missed, touchdownIn(session, id, FINAL), {
    removedTries: 0,
    matchesToClear: [],
  });
  await session.changeDrive(id, FINAL, scored, NO_TOUCHDOWN);
  const after = views();
  expect(listLeaders(after.bowlsWon)).toEqual([[1, runnerUp, 1]]);
  expect(listLeaders(after.thrown)).toEqual([[1, runnerUp, 2], [2, champion, 1]]);
  expect(after.wins[0]).toMatchObject({ name: runnerUp, wins: 2 });
});

const SAM = { email: 'sam@example.com', password: 'long enough' };
const ALEX = { email: 'alex@example.com', password: 'also long enough' };

/** Opens the app in a browser where nobody has signed in. */
function openNewBrowser(
  database: Database,
  phone = database.connect(),
  inviteLink?: string,
) {
  return openApp({ connect: () => phone }, undefined, undefined, inviteLink);
}

/** Opens the app in a new browser and creates an account, without confirming its email. */
async function createSamsAccount(database: Database, phone = database.connect()) {
  const session = openNewBrowser(database, phone);
  await until(session, 'signed-out');
  expect(await session.createAccount(SAM.email, SAM.password)).toBeUndefined();
  await until(session, 'unconfirmed');
  return session;
}

/** Opens the app in a new browser with Sam's account and group. */
async function createSamsGroup(database: Database, phone = database.connect()) {
  const session = await createSamsAccount(database, phone);
  database.confirmEmail(SAM.email);
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await untilOpen(session, 'Sunday Football');
  return session;
}

test('a new account can create a group once its email is confirmed', async () => {
  const database = createInMemoryDatabase();
  const session = openNewBrowser(database);
  await until(session, 'signed-out');

  await session.createAccount(' sam@example.com ', SAM.password);
  expect(await until(session, 'unconfirmed')).toEqual({
    status: 'unconfirmed',
    email: 'sam@example.com',
    isEmailUnsent: false,
  });
  expect(database.confirmationEmails).toEqual(['sam@example.com']);

  database.confirmEmail('sam@example.com');
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await untilOpen(session, 'Sunday Football');
});

test('an account opens the same groups in another browser', async () => {
  const database = createInMemoryDatabase();
  const first = await createSamsAccount(database);
  database.confirmEmail(SAM.email);
  await until(first, 'no-group');
  await first.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  const { group } = await untilOpen(first, 'Sunday Football');

  const second = openNewBrowser(database);
  await until(second, 'signed-out');
  expect(await second.signIn(` ${SAM.email} `, SAM.password)).toBeUndefined();

  expect((await until(second, 'group')).group).toEqual(group);
});

test('signing in with an unconfirmed account asks to confirm the email again', async () => {
  const database = createInMemoryDatabase();
  await createSamsAccount(database);

  const second = openNewBrowser(database);
  await until(second, 'signed-out');
  await second.signIn(SAM.email, SAM.password);

  expect(await until(second, 'unconfirmed')).toMatchObject({ email: SAM.email });
});

test('the confirmation email can be sent again', async () => {
  const database = createInMemoryDatabase();
  const session = await createSamsAccount(database);

  expect(await session.sendConfirmation()).toBeUndefined();

  expect(database.confirmationEmails).toEqual([SAM.email, SAM.email]);
});

test('a new account is told when its confirmation email could not be sent', async () => {
  const phone = createInMemoryDatabase().connect();
  let isFailing = true;
  const session = openApp({
    connect: () => ({
      ...phone,
      sendConfirmation: () =>
        isFailing ? Promise.reject(new Error('Not sent')) : phone.sendConfirmation(),
    }),
  });
  await until(session, 'signed-out');

  await session.createAccount(SAM.email, SAM.password);
  await until(session, 'unconfirmed', ({ isEmailUnsent }) => isEmailUnsent);

  isFailing = false;
  await session.sendConfirmation();
  await until(session, 'unconfirmed', ({ isEmailUnsent }) => !isEmailUnsent);
});

test('using a different email discards the unconfirmed account', async () => {
  const database = createInMemoryDatabase();
  const session = await createSamsAccount(database);

  expect(await session.discardAccount()).toBeUndefined();

  await until(session, 'signed-out');
  expect(await session.signIn(SAM.email, SAM.password)).toBe('wrong-email-or-password');
  expect(await session.createAccount(SAM.email, SAM.password)).toBeUndefined();
});

test('a forgotten password is replaced from an emailed link, and an open invite stays', async () => {
  const database = createInMemoryDatabase();
  const link = await inviteLinkFrom(await openAppWithGroup(database));
  await createSamsAccount(database);
  database.confirmEmail(SAM.email);
  const session = openNewBrowser(database, undefined, link);
  await until(session, 'signed-out');

  expect(await session.sendPasswordReset(` ${SAM.email} `)).toBeUndefined();
  expect(database.passwordResetEmails).toEqual([SAM.email]);
  expect(await until(session, 'signed-out')).toMatchObject({ isOpeningInvite: true });

  database.resetPassword(SAM.email, 'a new password');
  expect(await session.signIn(SAM.email, SAM.password)).toBe('wrong-email-or-password');
  expect(await session.signIn(SAM.email, 'a new password')).toBeUndefined();
  expect(await until(session, 'invited')).toMatchObject({ groupName: 'Sunday Football' });
});

test('what went wrong with an account is told apart', async () => {
  const database = createInMemoryDatabase();
  await createSamsAccount(database);
  const phone = database.connect();
  const session = openNewBrowser(database, phone);
  await until(session, 'signed-out');

  expect(await session.signIn(SAM.email, 'not the password')).toBe('wrong-email-or-password');
  expect(await session.signIn('alex@example.com', SAM.password)).toBe(
    'wrong-email-or-password',
  );
  expect(await session.createAccount(SAM.email, SAM.password)).toBe('email-in-use');
  phone.loseSignal();
  expect(await session.signIn(SAM.email, SAM.password)).toBe('no-connection');
  expect(await session.createAccount('alex@example.com', SAM.password)).toBe('no-connection');
  expect(await session.sendPasswordReset(SAM.email)).toBe('no-connection');

  expect(session.getState().status).toBe('signed-out');
});

test('an account needs a password of at least 8 characters', async () => {
  const session = openNewBrowser(createInMemoryDatabase());
  await until(session, 'signed-out');

  await expect(session.createAccount(SAM.email, '1234567')).rejects.toThrow();
  expect(session.getState().status).toBe('signed-out');

  expect(await session.createAccount(SAM.email, '12345678')).toBeUndefined();
});

test('once signed in, the app opens and records without signal', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect();
  const session = openNewBrowser(database, phone);
  await until(session, 'signed-out');
  await session.createAccount(SAM.email, SAM.password);
  database.confirmEmail(SAM.email);
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await until(session, 'group');
  phone.loseSignal();

  const reopened = openNewBrowser(database, phone);
  await until(reopened, 'group');
  await reopened.addPlayer('Alex');

  expect(namesOf(groupIn(reopened).players)).toEqual(['Alex', 'Sam']);
});

test('an invite stays open while a newcomer creates an account, also after a reload', async () => {
  const database = createInMemoryDatabase();
  const link = await inviteLinkFrom(await openAppWithGroup(database));
  const phone = database.connect();
  const session = openNewBrowser(database, phone, link);
  expect(await until(session, 'signed-out')).toMatchObject({ isOpeningInvite: true });
  await session.createAccount(SAM.email, SAM.password);
  await until(session, 'unconfirmed');

  const reloaded = openNewBrowser(database, phone, link);
  await until(reloaded, 'unconfirmed');
  database.confirmEmail(SAM.email);

  for (const each of [session, reloaded]) {
    expect(await until(each, 'invited')).toMatchObject({ groupName: 'Sunday Football' });
  }
  await reloaded.join('Alex');
  const { group } = await untilOpen(reloaded, 'Sunday Football');
  expect(namesOf(group.players)).toEqual(['Alex', 'Sam']);
});

test('an invite stays open while using a different email', async () => {
  const database = createInMemoryDatabase();
  const link = await inviteLinkFrom(await openAppWithGroup(database));
  const session = openNewBrowser(database, undefined, link);
  await until(session, 'signed-out');
  await session.createAccount('typo@example.com', SAM.password);
  await until(session, 'unconfirmed');

  await session.discardAccount();

  expect(await until(session, 'signed-out')).toMatchObject({ isOpeningInvite: true });
});

test('a member who signs in from an invite goes straight to its group', async () => {
  const database = createInMemoryDatabase();
  const first = await createSamsAccount(database);
  database.confirmEmail(SAM.email);
  await until(first, 'no-group');
  await first.createGroup({ type: 'basic', groupName: 'Sunday Football', playerName: 'Sam' });
  await untilOpen(first, 'Sunday Football');
  const link = await inviteLinkFrom(first);
  await first.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Sam' });
  await untilOpen(first, 'Basketball');

  const second = openNewBrowser(database, undefined, link);
  await until(second, 'signed-out');
  const shown: string[] = [];
  second.subscribe(() => shown.push(second.getState().status));
  await second.signIn(SAM.email, SAM.password);

  const { group } = await untilOpen(second, 'Sunday Football');
  expect(namesOf(group.players)).toEqual(['Sam']);
  expect(shown).not.toContain('invited');
});

test('an invite that no longer works says so after signing in', async () => {
  const database = createInMemoryDatabase();
  const creator = await openAppWithGroup(database);
  const link = await inviteLinkFrom(creator);
  await creator.resetInvite();
  await createSamsAccount(database);
  database.confirmEmail(SAM.email);

  const session = openNewBrowser(database, undefined, link);
  await until(session, 'signed-out');
  await session.signIn(SAM.email, SAM.password);

  await until(session, 'invite-refused');
  session.dismissInvite();
  await until(session, 'no-group');
});

test('an invite can be left before signing in', async () => {
  const database = createInMemoryDatabase();
  const link = await inviteLinkFrom(await openAppWithGroup(database));
  await createSamsAccount(database);
  database.confirmEmail(SAM.email);
  const session = openNewBrowser(database, undefined, link);
  await until(session, 'signed-out');

  session.dismissInvite();

  expect(session.getState()).toEqual({ status: 'signed-out', isOpeningInvite: false });
  await session.signIn(SAM.email, SAM.password);
  await until(session, 'no-group');
});

test('after signing out, someone else signs in and sees only their own groups', async () => {
  const database = createInMemoryDatabase();
  const session = await createSamsGroup(database);
  expect(groupStateOf(session).email).toBe(SAM.email);

  await session.signOut();
  expect(await until(session, 'signed-out')).toEqual({
    status: 'signed-out',
    isOpeningInvite: false,
  });

  await session.createAccount('alex@example.com', 'another password');
  database.confirmEmail('alex@example.com');
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Alex' });
  const { groups, email } = await untilOpen(session, 'Basketball');
  expect(namesOf(groups)).toEqual(['Basketball']);
  expect(email).toBe('alex@example.com');
});

test('changes unshared when signing out are shared once the same person signs in again', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect();
  const session = await createSamsGroup(database, phone);
  const friend = await joinOpenGroup(database, session, 'phone-2');
  phone.loseSignal();
  await session.addPlayer('Jo');
  expect(groupStateOf(session).hasUnsharedChanges).toBe(true);

  await session.signOut();
  await until(session, 'signed-out');
  phone.regainSignal();

  // Someone else who signs in here doesn't send them, or hear of them.
  await session.createAccount('pat@example.com', 'another password');
  database.confirmEmail('pat@example.com');
  await until(session, 'no-group');
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Pat' });
  expect((await untilOpen(session, 'Basketball')).hasUnsharedChanges).toBe(false);
  expect(namesOf(groupIn(friend).players)).toEqual(['Alex', 'Sam']);
  await session.signOut();
  await until(session, 'signed-out');

  await session.signIn(SAM.email, SAM.password);
  await until(session, 'group', ({ hasUnsharedChanges }) => !hasUnsharedChanges);
  expect(namesOf(groupIn(friend).players)).toEqual(['Alex', 'Jo', 'Sam']);
});

test('changing the password needs the current one, and keeps the person signed in', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect();
  const session = await createSamsGroup(database, phone);

  expect(await session.changePassword('not the password', 'a new password')).toBe(
    'wrong-password',
  );
  await expect(session.changePassword(SAM.password, '1234567')).rejects.toThrow();
  phone.loseSignal();
  expect(await session.changePassword(SAM.password, 'a new password')).toBe('no-connection');
  phone.regainSignal();
  expect(await session.changePassword(SAM.password, 'a new password')).toBeUndefined();
  expect(session.getState().status).toBe('group');

  await session.signOut();
  await until(session, 'signed-out');
  expect(await session.signIn(SAM.email, SAM.password)).toBe('wrong-email-or-password');
  expect(await session.signIn(SAM.email, 'a new password')).toBeUndefined();
  await untilOpen(session, 'Sunday Football');
});

/** Sam's group, which Alex, who has an account, joined on `phone`. */
async function createGroupWithAlex(database: Database, phone = database.connect()) {
  const creator = await openAppWithGroup(database);
  const session = openNewBrowser(database, phone, await inviteLinkFrom(creator));
  await until(session, 'signed-out');
  await session.createAccount(ALEX.email, ALEX.password);
  database.confirmEmail(ALEX.email);
  await until(session, 'invited');
  await session.join('Alex');
  await untilOpen(session, 'Sunday Football');
  return { creator, session };
}

test('a member deletes their account, and their friends keep every game', async () => {
  const database = createInMemoryDatabase();
  const { creator, session } = await createGroupWithAlex(database);
  const [alex, sam] = ['Alex', 'Sam'].map((name) => playerNamed(creator, name));
  await creator.recordGame({
    date: '2026-12-25',
    sides: { a: [alex.id], b: [sam.id] },
    outcome: 'a',
  });
  expect(await session.deleteAccount(ALEX.password)).toBeUndefined();

  await until(session, 'signed-out');
  const after = groupIn(creator);
  expect(namesOf(after.players)).toEqual(['Sam']);
  expect(namesOf(after.hiddenPlayers)).toEqual(['Alex']);
  expect(after.games).toMatchObject([
    { sides: { a: [{ name: 'Alex' }], b: [{ name: 'Sam' }] }, result: 'a' },
  ]);
  expect(after.leaderboard).toMatchObject([
    { player: { name: 'Alex' }, wins: 1, losses: 0 },
    { player: { name: 'Sam' }, wins: 0, losses: 1 },
  ]);

  // The email can be used again, and the name claimed.
  session.openInviteLink(after.inviteLink!);
  expect(await session.createAccount(ALEX.email, 'another password')).toBeUndefined();
  database.confirmEmail(ALEX.email);
  const { players } = await until(session, 'invited');
  expect(players).toEqual([{ id: alex.id, name: 'Alex' }]);
  expect(await session.joinAs(alex.id)).toBe(true);
  await untilOpen(session, 'Sunday Football');
});

test('deleting an account needs the password, a connection and all changes shared', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect();
  const { creator, session } = await createGroupWithAlex(database, phone);

  expect(await session.deleteAccount('not the password')).toBe('wrong-password');
  phone.loseSignal();
  expect(await session.deleteAccount(ALEX.password)).toBe('no-connection');
  await session.addPlayer('Jo');
  expect(await session.deleteAccount(ALEX.password)).toBe('unshared-changes');
  phone.regainSignal();

  expect(groupStateOf(session).email).toBe(ALEX.email);
  expect(namesOf(groupIn(creator).players)).toEqual(['Alex', 'Jo', 'Sam']);
});

/** Alex is in Sam's group, and created Basketball, with Pat and Jo in it, and Chess, alone. */
async function createGroupsOfAlex(database: Database, phone = database.connect()) {
  const { creator, session } = await createGroupWithAlex(database, phone);
  await session.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Alex' });
  await untilOpen(session, 'Basketball');
  const link = await inviteLinkFrom(session);
  const [pat, jo] = [openLink(database, 'pat', link), openLink(database, 'jo', link)];
  for (const [friend, name] of [[pat, 'Pat'], [jo, 'Jo']] as const) {
    await until(friend, 'invited');
    await friend.join(name);
    await untilOpen(friend, 'Basketball');
  }
  await session.addPlayer('Has no account');
  await session.createGroup({ type: 'basic', groupName: 'Chess', playerName: 'Alex' });
  await untilOpen(session, 'Chess');
  const [basketball, chess] = await session.loadCreatedGroups();
  return { creator, session, pat, jo, basketball, chess };
}

test('someone sees the groups they created, with the members who could take each over', async () => {
  const database = createInMemoryDatabase();
  const { session, pat, jo, basketball, chess } = await createGroupsOfAlex(database);

  expect(basketball).toEqual({
    id: groupIn(pat).id,
    name: 'Basketball',
    others: [
      { id: playerNamed(jo, 'Jo').id, name: 'Jo' },
      { id: playerNamed(pat, 'Pat').id, name: 'Pat' },
    ],
  });
  expect(chess).toEqual({ id: groupIn(session).id, name: 'Chess', others: [] });

  // A group that was deleted doesn't count.
  await session.deleteGroup();
  expect(namesOf(await session.loadCreatedGroups())).toEqual(['Basketball']);
});

test('a creator deletes their account, and passes on each group or deletes it', async () => {
  const database = createInMemoryDatabase();
  const { creator, session, pat, jo, basketball, chess } = await createGroupsOfAlex(database);
  await session.createGroup({ type: 'basic', groupName: 'Tennis', playerName: 'Alex' });
  await untilOpen(session, 'Tennis');
  const friend = openLink(database, 'phone-4', await inviteLinkFrom(session));
  await until(friend, 'invited');
  await friend.join('Kim');
  await untilOpen(friend, 'Tennis');
  const tennis = groupIn(friend);

  const problem = await session.deleteAccount(ALEX.password, {
    [basketball.id]: playerNamed(pat, 'Pat').id,
    [chess.id]: null,
    [tennis.id]: playerNamed(friend, 'Kim').id,
  });

  expect(problem).toBeUndefined();
  await until(session, 'signed-out');
  expect(namesOf(groupIn(creator).hiddenPlayers)).toEqual(['Alex']);
  expect(playerNamed(friend, 'Kim').isCreator).toBe(true);
  expect(namesOf(groupIn(pat).hiddenPlayers)).toEqual(['Alex']);
  expect(playerNamed(jo, 'Pat').isCreator).toBe(true);
  expect(groupIn(jo).canDelete).toBe(false);

  // The new creator can do what the old one could.
  await pat.removeAccess(playerNamed(pat, 'Jo').id);
  await until(jo, 'no-group');
  await pat.deleteGroup();
  await until(pat, 'no-group');
});

test('nothing changes until every group that someone created is settled', async () => {
  const database = createInMemoryDatabase();
  const { creator, session, pat, jo, basketball, chess } = await createGroupsOfAlex(database);
  const [patId, joId] = [playerNamed(pat, 'Pat').id, playerNamed(jo, 'Jo').id];
  const noAccountId = playerNamed(pat, 'Has no account').id;
  const alexId = playerNamed(pat, 'Alex').id;

  for (const settled of [
    {},
    { [basketball.id]: patId },
    { [chess.id]: null },
    // It has other members, who weren't warned of this.
    { [basketball.id]: null, [chess.id]: null },
    { [basketball.id]: noAccountId, [chess.id]: null },
    { [basketball.id]: alexId, [chess.id]: null },
    { [basketball.id]: patId, [chess.id]: patId },
  ]) {
    expect(await session.deleteAccount(ALEX.password, settled)).toBe('unsettled-groups');
  }

  // Whoever was picked may have left meanwhile.
  await untilOpen(session, 'Chess');
  session.openGroup(basketball.id);
  await untilOpen(session, 'Basketball');
  await session.removeAccess(joId);
  expect(
    await session.deleteAccount(ALEX.password, { [basketball.id]: joId, [chess.id]: null }),
  ).toBe('unsettled-groups');

  expect(namesOf(groupStateOf(session).groups)).toEqual([
    'Basketball',
    'Chess',
    'Sunday Football',
  ]);
  expect(namesOf(groupIn(creator).players)).toEqual(['Alex', 'Sam']);
  expect(playerNamed(pat, 'Alex').isCreator).toBe(true);
});

/** A phone that never hears that its first change was accepted, so it is sent again. */
function withLostAnswers(phone: InMemoryPhone): InMemoryPhone {
  return {
    ...phone,
    async updateNow(updates) {
      await phone.updateNow(updates);
      // The second time, the person isn't in the group any more.
      throw Object.assign(new Error('Refused'), { code: 'permission-denied' });
    },
  };
}

test('leaving groups to delete an account goes on when the answer to it was lost', async () => {
  const database = createInMemoryDatabase();
  const { creator, session, pat, basketball, chess } = await createGroupsOfAlex(
    database,
    withLostAnswers(database.connect()),
  );
  const settled = { [basketball.id]: playerNamed(pat, 'Pat').id, [chess.id]: null };

  expect(await session.deleteAccount(ALEX.password, settled)).toBeUndefined();

  await until(session, 'signed-out');
  expect(namesOf(groupIn(creator).hiddenPlayers)).toEqual(['Alex']);
  expect(playerNamed(pat, 'Pat').isCreator).toBe(true);
  expect(await session.signIn(ALEX.email, ALEX.password)).toBe('wrong-email-or-password');
});

test('a group whose deletion was accepted is deleted, even if the answer was lost', async () => {
  const database = createInMemoryDatabase();
  const session = await openAppWithGroup({
    ...database,
    connect: (userId?: string) => withLostAnswers(database.connect(userId!)),
  } as Database);

  await session.deleteGroup();

  await until(session, 'no-group');
});

test('an account stays when leaving a group is refused', async () => {
  const database = createInMemoryDatabase();
  const phone = database.connect();
  const { session, pat, basketball, chess } = await createGroupsOfAlex(database, {
    ...phone,
    async updateNow() {
      throw Object.assign(new Error('Refused'), { code: 'permission-denied' });
    },
  });
  const settled = { [basketball.id]: playerNamed(pat, 'Pat').id, [chess.id]: null };

  await expect(session.deleteAccount(ALEX.password, settled)).rejects.toThrow('Refused');

  expect(namesOf(groupIn(pat).players)).toContain('Alex');
  await session.signOut();
  expect(await session.signIn(ALEX.email, ALEX.password)).toBeUndefined();
});

test.each([1, 2, 3])(
  'a creator’s deletion that stopped after %i groups is finished by repeating it',
  async (works) => {
    const database = createInMemoryDatabase();
    const phone = database.connect();
    let calls = 0;
    let isBroken = false;
    const failing: InMemoryPhone = {
      ...phone,
      async updateNow(updates) {
        if (isBroken && calls++ === works) throw new Error('The connection was lost');
        await phone.updateNow(updates);
      },
      async deleteAccount() {
        if (isBroken) throw new Error('The connection was lost');
        await phone.deleteAccount();
      },
    };
    const { creator, session, pat, basketball, chess } = await createGroupsOfAlex(
      database,
      failing,
    );
    const settled = { [basketball.id]: playerNamed(pat, 'Pat').id, [chess.id]: null };

    isBroken = true;
    await expect(session.deleteAccount(ALEX.password, settled)).rejects.toThrow();
    isBroken = false;
    expect(await session.deleteAccount(ALEX.password, settled)).toBeUndefined();

    await until(session, 'signed-out');
    expect(namesOf(groupIn(creator).hiddenPlayers)).toEqual(['Alex']);
    expect(namesOf(groupIn(pat).hiddenPlayers)).toEqual(['Alex']);
    expect(playerNamed(pat, 'Pat').isCreator).toBe(true);
    expect(await session.signIn(ALEX.email, ALEX.password)).toBe('wrong-email-or-password');
  },
);

test.each([
  ['between two groups', 'updateNow', 1, 'group'],
  ['before the account itself', 'deleteAccount', 0, 'no-group'],
] as const)('a deletion that stopped %s is finished by repeating it', async (_, step, works, left) => {
  const database = createInMemoryDatabase();
  const phone = database.connect();
  let calls = 0;
  let isBroken = true;
  /** Loses the connection at one step, after it worked a number of times. */
  const failing = {
    ...phone,
    [step]: async (updates: never) => {
      if (isBroken && calls++ === works) throw new Error('The connection was lost');
      await phone[step](updates);
    },
  };
  const { creator, session } = await createGroupWithAlex(database, failing);
  const other = openApp(database, 'phone-3');
  await until(other, 'no-group');
  await other.createGroup({ type: 'basic', groupName: 'Basketball', playerName: 'Pat' });
  await untilOpen(other, 'Basketball');
  session.openInviteLink(await inviteLinkFrom(other));
  await until(session, 'invited');
  await session.join('Alex');
  await untilOpen(session, 'Basketball');

  await expect(session.deleteAccount(ALEX.password)).rejects.toThrow();
  // The account pages stay open meanwhile, so they need to know whose account it is.
  expect(await until(session, left)).toMatchObject({ email: ALEX.email });

  isBroken = false;
  expect(await session.deleteAccount(ALEX.password)).toBeUndefined();
  await until(session, 'signed-out');
  for (const each of [creator, other]) {
    expect(namesOf(groupIn(each).hiddenPlayers)).toEqual(['Alex']);
  }
  expect(await session.signIn(ALEX.email, ALEX.password)).toBe('wrong-email-or-password');
});

test('a group is loaded at once, without waiting for its own record first', async () => {
  const database = createInMemoryDatabase();
  await createSamsGroup(database);
  const phone = database.connect();
  const session = openNewBrowser(database, { ...phone, watchGroupRecord: () => () => {} });
  await until(session, 'signed-out');

  await session.signIn(SAM.email, SAM.password);

  await untilOpen(session, 'Sunday Football');
});
