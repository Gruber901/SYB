# Braket

A phone-first website for tracking casual games between friends. What it does and why is in [docs/specs/version-1.md](docs/specs/version-1.md).

Each group has one type, chosen when it is created: Basic for team games and brackets, Steve Young Bowl, or Mario Kart. They are described in [.scratch/group-types/spec.md](.scratch/group-types/spec.md).

Live site: https://sybowl-650fe.web.app

## Set up

You need Node 22 or newer, JDK 25 or newer (for the Firebase emulators) and the Firebase tool:

```
npm install -g firebase-tools
npm install
```

## Run the app

In one terminal, start the local database and sign-in service:

```
npm run emulators
```

In another, start the app, then open http://localhost:8081:

```
npm run web
```

Accounts are local too, so create one first:

1. Tap "Create an account". Any made-up email works, such as `sam@example.com`, with a password of at least 8 characters.
2. No email is sent. The first terminal prints "To verify the email address sam@example.com, follow this link:" and a link. Open it on the same computer.
3. "Check your email" moves on by itself within a few seconds.

For a second person, do the same in a private window or another browser. "Forgot password" also prints its link in the first terminal. Replace `NEW_PASSWORD_HERE` at the end of that link with the new password before opening it.

This uses only the local emulators, so nothing reaches the live site. Local data, accounts included, is lost when the emulators stop.

## Test

| Command | What it checks |
|---|---|
| `npm test` | The group session, with in-memory storage |
| `npm run test:emulator` | Firebase storage and the access rules, against the emulators. It starts and stops them itself, so stop `npm run emulators` first. |
| `npm run typecheck` | Types |

## Publish

Sign in once with `firebase login`, using an account that can access the `sybowl-650fe` project. Then:

```
npm run deploy
```

This builds the site into `dist/` and publishes it with the access rules and database indexes. Run the tests first; the command doesn't.

If `firestore.indexes.json` changed, publish it several minutes ahead with `firebase deploy --only firestore:indexes`. Until Firebase finishes building a new index, the live app can't use it and shows "Your group couldn't be opened".

## How it fits together

- `src/screens/`: what people see. Screens act only through the group session.
- `src/session/`: the group session, the single entry point for screens. Storage, the last group used, the current date, ID creation, randomness and the site's address are passed in.
- `src/rules/`: pure logic, such as splitting teams, that the group session uses.
- `src/storage/`: the storage interface, with a Firebase version and an in-memory version for tests. `lastGroup.ts` remembers the last group used, in the browser only.
- `src/openGroupSession.ts`: connects the real app to Firebase, which keeps a copy of the data on the phone.
- `public/`: copied into the site as it is. `service-worker.js` keeps a copy of the site on the phone, so that it opens without signal. It is left out of `npm run web`, so check it in a build. `index.html` replaces Expo's page.
- `firestore.rules`: who can read and write.
