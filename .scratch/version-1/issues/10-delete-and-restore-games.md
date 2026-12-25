# 10: Delete and restore games

**What to build:** A wrong game can be deleted so that it stops counting, and an accidental delete can be undone from Recently deleted. Deleted brackets are added to that list in ticket 16.

**Blocked by:** 07 (Record and edit a game)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 43, 44, 99

- [ ] A game can be deleted and leaves History
- [ ] Recently deleted lists deleted games, and any member can restore one
- [ ] A restored game returns to History with its date, sides and result unchanged
- [ ] A player whose only games are deleted still can't be deleted outright, so a restore never points to a missing player
- [ ] Group session tests cover deleting and restoring
