# 20: Handle a player leaving a bowl

**What to build:** When someone has to go, they are taken out of later matchups and the bowl continues. If they were still in as a quarterback, their opponent advances without a win or loss being recorded.

**Blocked by:** 18 (Record drives and decide a matchup)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 93, 94

- [ ] A player can be marked as having left the bowl
- [ ] They can no longer be picked for offense or defense in later matchups; finished matchups keep their results
- [ ] If they are still in as a quarterback, their opponent advances by forfeit, including when the opponent isn't known yet
- [ ] A forfeit gives no win, loss or game played
- [ ] If both quarterbacks in a match have left, the bowl can still reach a champion
- [ ] Group session tests cover leaving before and during a matchup, a future opponent, both leaving, and the leaderboard
