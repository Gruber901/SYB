# 02: Create a group on the live site

**What to build:** Someone opens the web address on a phone, creates a group with a name, and still sees it after reloading. No login or install. This is the first path through every part: screen, group session, storage, access rules and publishing.

**Blocked by:** 01 (Set up Firebase and Java)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 1

- [x] A group can be created with a name on the published site and is still there after a reload
- [x] The person is signed in anonymously without seeing a sign-in step, and becomes the group's creator and a member linked to a player
- [x] Screens act only through the group session, and none talks to Firebase directly
- [x] Storage has a Firebase version and an in-memory version behind the same interface
- [x] Randomness, the current date and ID creation are passed in to the group session
- [x] Records have a unique ID, created and updated times, who last changed them, and a deleted marker
- [x] A group session test covers creating a group using in-memory storage
- [x] An emulator test shows that a non-member is refused access to the group's data
- [x] How to run the app, run both kinds of test and publish is written down in the repository

## Comments

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app. Creating a group there and reloading was checked in a desktop browser at phone size, not on a real phone.
- That check left a test group on the live database, "Publish check" with player "Tester". It can be deleted in the Firebase console.
- Creating a group asks for the person's own name too, because the creator must be linked to a player.
- The access rules allow only creating a group and reading your own. Later tickets open up each new action.
- Without signal, the app keeps waiting and says so after 8 seconds. Working offline is ticket 08.
