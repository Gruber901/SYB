# 18: Record drives and decide a matchup

**What to build:** A recorder taps each drive as a touchdown or not, and who caught it. The app shows whose drive is next and declares the winner after two drives each. A matchup left level stays open until overtime is added in ticket 19.

**Blocked by:** 17 (Start a bowl and pick sides)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 81, 82, 83, 84, 85, 87, 88, 90, 91, 98

- [ ] The captain drives first unless swapped before the first drive, and drives alternate with two each
- [ ] The app always shows whose drive is next
- [ ] A drive is recorded as a touchdown or no touchdown; a touchdown records who caught it, or "No catch"
- [ ] Only that matchup's offense can be chosen as the catcher
- [ ] A defensive touchdown is recorded as "No touchdown"
- [ ] Ending early is offered only when the quarterback with a drive left can't draw level
- [ ] The winner advances, and the matchup gives the two quarterbacks a win and a loss on the leaderboard; receivers and defenders get no win, loss or game played
- [ ] Matchups in progress don't count on the leaderboard
- [ ] Finished bowls appear in History with their champion and every result
- [ ] Two phones recording the same drive update one record
- [ ] Group session tests cover drive order, swapping, the regulation winner, early finish, leaderboard effect and two sessions recording the same drive
