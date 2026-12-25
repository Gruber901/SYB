import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

import { createGroupSession, type GroupSession } from './session/groupSession';
import { connectToEmulators } from './storage/emulators';
import { createFirebaseStorage } from './storage/firebaseStorage';
import { createBrowserLastGroup } from './storage/lastGroup';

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
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  if (process.env.EXPO_PUBLIC_USE_EMULATORS === 'true') {
    connectToEmulators(auth, firestore);
  }
  return createGroupSession({
    storage: createFirebaseStorage(auth, firestore),
    lastGroup: createBrowserLastGroup(),
    now: () => new Date(),
    createId: () => crypto.randomUUID(),
    random: Math.random,
    siteUrl: window.location.origin,
  });
}
