# 08: Work through weak signal

**What to build:** After joining once with a connection, a member can keep recording with no signal, see that changes haven't been shared yet, and have them sent on reconnecting. The site can be added to the home screen and opens without signal after a first visit.

**Blocked by:** 04 (Join by invite link or QR code), 07 (Record and edit a game)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 22, 23, 24, 102

- [x] Recording and editing a game work without a connection
- [x] A visible notice shows when changes on this phone haven't been shared, and clears once they have
- [x] Changes made offline reach other phones after reconnecting, without being entered again
- [x] Changes that belong together are written as one batch, not a transaction, so they work offline
- [x] When two people change the same thing, the last change to reach the database wins
- [ ] The site can be added to the home screen on iPhone and Android, and opens without signal after a first visit
- [x] Joining for the first time without a connection gives a clear message
- [x] An emulator test covers offline changes arriving after reconnecting

## Comments

**2026-12-25: from ticket 03**

- Screens wait for a save to reach the database before moving on, so without signal they stay on "Saving…" (`src/screens/useSaving.ts`).
- Without signal, switching to a group that isn't loaded stays on "Loading…" with no way back.
- A deleted player or group disappears before the database accepts it. If it is refused, it comes back with no message.

**2026-12-25: from ticket 04**

- A player deleted without signal may be claimed by someone joining before the delete is shared. That person's member record then points at a deleted player, and they can't choose another. The access rules can't search for linked phones, so this needs its own answer.

**2026-12-25: built, not published**

- Checked with both kinds of test, and in headless Edge at phone size against the local emulators, with the signal cut and the browser restarted. The app opened, a game was recorded, the notice and the game survived another restart, and the game was sent once signal returned.
- Still to do by hand: add it to the home screen on an iPhone and an Android phone, then open it in airplane mode. No real phone has been tried.
- Recording, editing, and changing players and teams finish once this phone shows the change. Joining, invites and removing access still wait for the database.
- Creating a group, and deleting a player or a group, fail without signal and are never sent later. This answers the comment from ticket 04 about a deleted player being claimed, and the one from ticket 03 about deletes that come back.
- On a connection that accepts but never answers, a cold start takes about 11 seconds. Firebase checks who is signed in first; the service worker cuts that off after 8 seconds instead of 30.
- An iPhone keeps the home screen app's data apart from Safari's, and links open in Safari. So "Create a group" now also has a field to paste an invite link.
- Known gap: if the app was closed before a change was sent, and the database then refuses it, the change is undone without a message. Firestore doesn't report those.
- The home screen icon is a simple bracket drawn for this ticket. The browser tab still has Expo's.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app. Checked there from one sign-in in headless Edge: the app opened with no network, a game recorded that way was sent after reopening with a connection, and the test group was deleted. Two phones at once were checked only by the automated tests.

**2026-12-25: resolved**

- Resolved by the owner after it was published. They couldn't test with two phones, and no details of a home screen check were recorded, so that item stays unticked and ticket 23 should cover both.
