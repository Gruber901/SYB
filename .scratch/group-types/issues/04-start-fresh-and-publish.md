# 04: Start fresh and publish

**What to build:** The three types are live, the old groups are gone, and the documents describe the app as it now is.

**Blocked by:** 02 (Bowl leaders), 03 (Mario Kart), `.scratch/accounts` 10 (Update the specs and publish the rest)

**Status:** ready-for-human

**Spec:** `.scratch/group-types/spec.md`

- [x] The specs and README describe the types
- [x] All tests pass, and all three types were tried on a phone-sized screen against the emulators
- [x] The owner confirmed, right before it, that every existing group is permanently deleted
- [x] Every group and everything in it is deleted from the live database, together with publishing. Accounts stay
- [ ] Someone whose last group is gone gets “Create a group”
- [ ] The owner has created a group of each type on an iPhone

## Comments

- 2026-12-28: From a clean copy of `a1e6996`, types pass, 364 of 364 session tests pass and 58 of 58 emulator tests pass, and the site builds. The types were tried in a browser while building tickets 01 to 03.
- Not published at first. The new app can't show a group without a type, so publishing and deleting the old groups have to happen together, after the owner's go-ahead.
- Everything in a group is stored under `groups`, so `firebase firestore:delete groups --recursive` covers all of it. Accounts are stored separately.
- 2026-12-28: The owner confirmed the deletion. The build of `a1e6996` was published, and every group was deleted right after. The live database is empty, and the 12 live files and the live access rules match the build. The live site opens on the sign-in page.
- Still open: the owner's checks on an iPhone, including a phone that still has an old group saved.
