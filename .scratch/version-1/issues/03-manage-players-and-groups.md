# 03: Manage players and groups

**What to build:** A member can keep the player list tidy and belong to several groups. Players can be added by name, renamed, hidden and restored. Groups can be renamed and switched between, and the creator can delete one.

**Blocked by:** 02 (Create a group on the live site)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 2, 3, 4, 5, 6, 7, 8, 9, 10, 11

- [x] Players can be added by name without having a phone linked
- [x] Renaming a player keeps the same player and everything linked to them
- [x] Hidden players leave the attendance and active lists but are kept, and can be restored
- [x] A player with no games can be deleted outright; the rule that refuses deletion for a player with games is in the group session, ready for games to be added
- [x] A person can belong to several groups and switch between them, and the app reopens the last one used
- [x] Any member can rename the group; only the creator can delete it, after a warning
- [x] Group session tests cover these actions, and an emulator test shows that group deletion is refused to other members

## Comments

**2026-12-25: published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators.
- Added rule: a player with a phone linked can't be deleted, only hidden, because their member record would point at nobody. Like the rule for games, it is checked in the group session and not by the access rules.
- Games that were deleted still stop a player being deleted, because they can be restored.
- Deleting marks the record as deleted and is final. Members can still read a deleted group's data, but nobody can change it.
- The last group used is remembered on each device. If it is gone, the most recently joined group opens.
- Game records so far hold only the group and the player IDs on each side. Ticket 07 adds the rest, and the access rules that let games be written.
- Live at https://sybowl-650fe.web.app. Adding, renaming, hiding, restoring and deleting a player were checked there in a desktop browser, on the "Publish check" group from ticket 02, which has no `hidden` field on its player. The group actions were not checked on the live site, and nothing has been tried on a real phone.
