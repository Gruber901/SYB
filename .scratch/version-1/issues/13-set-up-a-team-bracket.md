# 13: Set up a team bracket

**What to build:** An organizer creates a single elimination bracket for 3 to 16 teams, from the current teams or built by hand. The order is drawn at random and byes are given automatically.

**Blocked by:** 06 (Team maker)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 55, 56, 57, 58, 59, 60, 61

- [x] A named bracket can be created with 3 to 16 teams, and other counts are refused with a reason
- [x] Teams can come from the team maker or be built by hand, and a team can have one player
- [x] A player can't be on two teams in the same bracket
- [x] The order is random and can be redrawn or rearranged before the first result
- [x] The bracket is sized to the next power of two; byes equal that size minus the number of teams and go to the top positions
- [x] Positions are arranged so that the top two can only meet in the final
- [x] The bracket shows one round at a time with large match cards
- [x] Group session tests cover every size from 3 to 16, and bye count and placement

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators. Nothing has been tried on a real phone.
- "Brackets" is on the group's screen, beside "Leaderboard".
- Tapping two teams in the first round swaps them. "Redraw" draws the whole order again.
- Teams are named "Team 1" and so on, with their players beneath. Names can't be typed in.
- After a bracket is created, its order can change but not its teams or players. If someone drops out, make a new bracket. The old one stays listed until ticket 16 adds deleting.
- A player in a bracket can be hidden but not deleted.
- The access rules check who may change a bracket and that it keeps its number of teams from 3 to 16. That nobody is on two teams, and that a change only reorders them, is checked in the group session.
- The access rules changed, so they must be published together with the site. `npm run deploy` does both.
- For ticket 14: nothing locks the order yet, since there are no results. `redrawBracket` and `swapBracketTeams` in `src/session/groupSession.ts` need that check.
- For ticket 17: a bracket is saved without a type, so a missing type must mean a team bracket. The access rules list the fields a bracket may have.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app, with the access rules. Building five one-player teams, creating a bracket, swapping two teams and reloading were checked there in a desktop browser, and the test group was deleted. Nothing has been tried on a real phone.

**2026-12-25: resolved**

- Resolved by the owner, who tried it after it was published and said it seemed to work. Which parts were tried wasn't recorded, so ticket 23 should cover brackets too.
