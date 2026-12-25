import { deleteApp, type FirebaseApp, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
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
import { afterAll, expect, test } from 'vitest';

import { createGroupSession, type SessionState } from '../../src/session/groupSession';
import { connectToEmulators } from '../../src/storage/emulators';
import { createFirebaseStorage } from '../../src/storage/firebaseStorage';
import type { GroupData, Storage } from '../../src/storage/storage';

const apps: FirebaseApp[] = [];
const stops: (() => void)[] = [];

afterAll(async () => {
  stops.splice(0).forEach((stop) => stop());
  await Promise.all(apps.splice(0).map((app) => deleteApp(app)));
});

function connectPhone() {
  const app = initializeApp(
    { projectId: 'sybowl-650fe', apiKey: 'emulator' },
    crypto.randomUUID(),
  );
  apps.push(app);
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  connectToEmulators(auth, firestore);
  return { storage: createFirebaseStorage(auth, firestore), firestore };
}

function openSession(storage: Storage) {
  const session = createGroupSession({
    storage,
    now: () => new Date('2026-12-25T12:00:00Z'),
    createId: () => crypto.randomUUID(),
    random: () => 0,
  });
  stops.push(session.start());
  return session;
}

function until<S extends 'no-group' | 'group'>(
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

async function createGroup(storage: Storage) {
  const session = openSession(storage);
  await until(session, 'no-group');
  await session.createGroup({ groupName: 'Sunday Football', playerName: 'Sam' });
  return (await until(session, 'group')).group;
}

function readGroup(storage: Storage, groupId: string) {
  return new Promise<GroupData>((resolve, reject) => {
    stops.push(storage.watchGroup(groupId, resolve, reject));
  });
}

test.concurrent('a created group is saved and opens again', async () => {
  const { storage } = connectPhone();
  const created = await createGroup(storage);

  const reopened = await until(openSession(storage), 'group');

  expect(reopened.group).toEqual(created);
  expect(reopened.group).toMatchObject({
    name: 'Sunday Football',
    players: [{ name: 'Sam', isYou: true, isCreator: true }],
  });
});

test.concurrent('without signal, the app waits rather than showing no group', async () => {
  const { storage, firestore } = connectPhone();
  await storage.signIn();
  await disableNetwork(firestore);

  const session = openSession(storage);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  expect(session.getState().status).toBe('loading');

  await enableNetwork(firestore);
  await until(session, 'no-group');
});

test.concurrent('someone outside the group cannot read it', async () => {
  const creator = connectPhone();
  const { id } = await createGroup(creator.storage);
  const creatorId = await creator.storage.signIn();
  const { storage, firestore } = connectPhone();
  await storage.signIn();
  const refused = { code: 'permission-denied' };
  const group = doc(firestore, 'groups', id);

  await expect(readGroup(storage, id)).rejects.toMatchObject(refused);
  await expect(getDoc(group)).rejects.toMatchObject(refused);
  await expect(getDocs(collection(group, 'players'))).rejects.toMatchObject(refused);
  await expect(getDocs(collection(group, 'members'))).rejects.toMatchObject(refused);
  await expect(
    getDocs(query(collectionGroup(firestore, 'members'), where('id', '==', creatorId))),
  ).rejects.toMatchObject(refused);
});

test.concurrent('someone outside the group cannot add themselves or change it', async () => {
  const { storage: creator } = connectPhone();
  const { id: groupId } = await createGroup(creator);
  const data = await readGroup(creator, groupId);
  const { storage: outsider } = connectPhone();
  const outsiderId = await outsider.signIn();
  const fields = {
    createdAt: 1,
    updatedAt: 1,
    updatedBy: outsiderId,
    deleted: false,
  };
  const refused = { code: 'permission-denied' };

  await expect(
    outsider.write([
      { ...fields, kind: 'player', id: 'p', groupId, name: 'Outsider' },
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
});
