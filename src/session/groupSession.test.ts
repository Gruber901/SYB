import { expect, test } from 'vitest';

import { createInMemoryDatabase } from '../storage/inMemoryStorage';
import { createGroupSession, type SessionState } from './groupSession';

function openApp(database = createInMemoryDatabase(), userId = 'phone-1') {
  let nextId = 1;
  const session = createGroupSession({
    storage: database.connect(userId),
    now: () => new Date('2026-12-25T12:00:00Z'),
    createId: () => `${userId}-id-${nextId++}`,
    random: () => 0,
  });
  session.start();
  return session;
}

function until(
  session: ReturnType<typeof openApp>,
  status: SessionState['status'],
): Promise<SessionState> {
  return new Promise((resolve, reject) => {
    const check = () => {
      if (session.getState().status === 'failed') reject(new Error('The session failed'));
      if (session.getState().status !== status) return;
      unsubscribe();
      resolve(session.getState());
    };
    const unsubscribe = session.subscribe(check);
    queueMicrotask(check);
  });
}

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
        { id: expect.any(String), name: 'Sam', isYou: true, isCreator: true },
      ],
    },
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
