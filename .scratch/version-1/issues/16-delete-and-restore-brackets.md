# 16: Delete and restore brackets

**What to build:** A test bracket can be deleted so that it doesn't affect the leaderboard, after being told how many games go with it. It can be restored with those games. Deleting or restoring one bracket game is also safe.

**Blocked by:** 15 (Correct a bracket result)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 71, 99

- [x] Deleting a bracket warns how many games go with it, then deletes them together
- [x] Recently deleted lists brackets as well as games; restoring a bracket restores the games deleted with it, but not games deleted earlier
- [x] Deleting a single bracket game reopens its match, with the same warning as a correction when later matches would be cleared
- [x] A deleted bracket game can be restored only if its match is still unplayed and has the same two sides; otherwise the reason is shown
- [x] The leaderboard follows each delete and restore
- [x] Group session tests cover each rule above

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against local emulators: deleting a result with a later match, deleting the bracket, and restoring the bracket and then both games. Nothing has been tried on a real phone.
- The access rules changed, so publishing must include them. `npm run deploy` does.
- "Delete bracket" is at the end of the bracket's page. Its games aren't changed: they count only while their bracket isn't deleted. So they come back with it, games deleted earlier don't, and a match recorded without signal goes with a bracket that was deleted meanwhile.
- A game in History that later matches depend on can't be swiped away. It is deleted from its own page, which lists those matches.
- A match has one game, so playing it again replaces the deleted one. That one then leaves Recently deleted, rather than staying there with a reason.
- If two teams in the same match swap places after its game is deleted, the game can't be restored until they swap back.
- Known gap, as in ticket 15: what is changed without signal isn't checked again on syncing. A game restored on one phone while another changes an earlier result, or a later match recorded while the earlier one is deleted, can count on the leaderboard but not in the bracket until it is deleted or played again.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app, with the new access rules. The published build was checked to be the one built here, but no bracket was deleted or restored there. Nothing has been tried on a real phone.
