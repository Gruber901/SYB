# 03: Manage players and groups

**What to build:** A member can keep the player list tidy and belong to several groups. Players can be added by name, renamed, hidden and restored. Groups can be renamed and switched between, and the creator can delete one.

**Blocked by:** 02 (Create a group on the live site)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 2, 3, 4, 5, 6, 7, 8, 9, 10, 11

- [ ] Players can be added by name without having a phone linked
- [ ] Renaming a player keeps the same player and everything linked to them
- [ ] Hidden players leave the attendance and active lists but are kept, and can be restored
- [ ] A player with no games can be deleted outright; the rule that refuses deletion for a player with games is in the group session, ready for games to be added
- [ ] A person can belong to several groups and switch between them, and the app reopens the last one used
- [ ] Any member can rename the group; only the creator can delete it, after a warning
- [ ] Group session tests cover these actions, and an emulator test shows that group deletion is refused to other members
