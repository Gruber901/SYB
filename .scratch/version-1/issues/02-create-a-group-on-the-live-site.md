# 02: Create a group on the live site

**What to build:** Someone opens the web address on a phone, creates a group with a name, and still sees it after reloading. No login or install. This is the first path through every part: screen, group session, storage, access rules and publishing.

**Blocked by:** 01 (Set up Firebase and Java)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 1

- [ ] A group can be created with a name on the published site and is still there after a reload
- [ ] The person is signed in anonymously without seeing a sign-in step, and becomes the group's creator and a member linked to a player
- [ ] Screens act only through the group session, and none talks to Firebase directly
- [ ] Storage has a Firebase version and an in-memory version behind the same interface
- [ ] Randomness, the current date and ID creation are passed in to the group session
- [ ] Records have a unique ID, created and updated times, who last changed them, and a deleted marker
- [ ] A group session test covers creating a group using in-memory storage
- [ ] An emulator test shows that a non-member is refused access to the group's data
- [ ] How to run the app, run both kinds of test and publish is written down in the repository
