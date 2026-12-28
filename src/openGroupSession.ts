import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

import { createGroupSession, type GroupSession } from './session/groupSession';
import { connectToEmulators } from './storage/emulators';
import { createFirebaseStorage } from './storage/firebaseStorage';
import { createBrowserLastGroup } from './storage/lastGroup';
import { createBrowserSavedKeys } from './storage/savedKeys';

// These values identify the project and are sent to every visitor. They are not
// secrets: the access rules in firestore.rules are what protect the data.
const firebaseConfig = {
  projectId: 'sybowl-650fe',
  appId: '1:339970899711:web:22a230a2fbd44425ae56ca',
  apiKey: 'AIzaSyBLo9kvqbGCOp4gqgFEtv5MNmJYqG-Dd38',
  authDomain: 'sybowl-650fe.firebaseapp.com',
};

/** Connects the group session to Firebase and the device's clock and randomness. */
export function openGroupSession(): GroupSession {
  const app = initializeApp(firebaseConfig);
  // `getAuth` would also load Google's sign-in script on phones before opening, and
  // wait for it on a weak signal. Anonymous sign-in doesn't use it.
  const auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  });
  // Keeps the groups and any unshared changes on the phone, so that the app opens
  // without signal and closing it loses nothing.
  const firestore = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (process.env.EXPO_PUBLIC_USE_EMULATORS === 'true') {
    connectToEmulators(auth, firestore);
  }
  return createGroupSession({
    storage: createFirebaseStorage(auth, firestore, createBrowserSavedKeys()),
    lastGroup: createBrowserLastGroup(),
    now: () => new Date(),
    createId: () => crypto.randomUUID(),
    random: Math.random,
    siteUrl: window.location.origin,
  });
}
