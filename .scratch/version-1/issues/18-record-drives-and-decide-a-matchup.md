# 18: Record drives and decide a matchup

**What to build:** A recorder taps each drive as a touchdown or not, and who caught it. The app shows whose drive is next and declares the winner after two drives each. A matchup left level stays open until overtime is added in ticket 19.

**Blocked by:** 17 (Start a bowl and pick sides)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 81, 82, 83, 84, 85, 87, 88, 90, 91, 98

- [x] The captain drives first unless swapped before the first drive, and drives alternate with two each
- [x] The app always shows whose drive is next
- [x] A drive is recorded as a touchdown or no touchdown; a touchdown records who caught it, or "No catch"
- [x] Only that matchup's offense can be chosen as the catcher
- [x] A defensive touchdown is recorded as "No touchdown"
- [x] Ending early is offered only when the quarterback with a drive left can't draw level
- [x] The winner advances, and the matchup gives the two quarterbacks a win and a loss on the leaderboard; receivers and defenders get no win, loss or game played
- [x] Matchups in progress don't count on the leaderboard
- [x] Finished bowls appear in History with their champion and every result
- [x] Two phones recording the same drive update one record
- [x] Group session tests cover drive order, swapping, the regulation winner, early finish, leaderboard effect and two sessions recording the same drive

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against local emulators: swapping who goes first, catches, an early finish, a level matchup, and deleting a result and playing it again. A bowl was played to a champion only in the tests. Nothing has been tried on a real phone.
- Publish it together with ticket 19. Until then a level matchup can't be finished, and its winner can no longer be tapped.
- The access rules changed, so publishing must include them. `npm run deploy` does.
- A drive can't be corrected until ticket 21. Until then, a mistake can only be fixed once the matchup has a result, by deleting the result and recording its drives again.
- Ending early is offered only when the quarterback with a drive left is too far behind, as the spec says. So if the second quarterback is ahead before their last drive, that drive is still recorded.
- The result is a game saved together with the last drive, with touchdowns as its score. If two phones without signal recorded the last drive differently, the result follows the drives.
- Drives are deleted and restored with their result. Deleting a result also clears a later matchup that is underway, after listing it.
- Closes the gap in ticket 17: the access rules refuse new sides, or a swap, once there is a drive. They also refuse a drive if the one before it is missing, and a catch by someone who isn't on offense.
- The order of a bowl now locks at the first drive rather than the first result. The spec says so.
- The access rules allow 4 drives for each matchup, so ticket 19 must raise that for overtime.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app together with ticket 19, with the new access rules. The published build was checked to be the one built here, and its first page opens, but no bowl was played there. Nothing has been tried on a real phone.
