# 16: Delete and restore brackets

**What to build:** A test bracket can be deleted so that it doesn't affect the leaderboard, after being told how many games go with it. It can be restored with those games. Deleting or restoring one bracket game is also safe.

**Blocked by:** 15 (Correct a bracket result)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 71, 99

- [ ] Deleting a bracket warns how many games go with it, then deletes them together
- [ ] Recently deleted lists brackets as well as games; restoring a bracket restores the games deleted with it, but not games deleted earlier
- [ ] Deleting a single bracket game reopens its match, with the same warning as a correction when later matches would be cleared
- [ ] A deleted bracket game can be restored only if its match is still unplayed and has the same two sides; otherwise the reason is shown
- [ ] The leaderboard follows each delete and restore
- [ ] Group session tests cover each rule above
