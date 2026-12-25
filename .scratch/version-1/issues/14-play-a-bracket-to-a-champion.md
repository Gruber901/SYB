# 14: Play a bracket to a champion

**What to build:** Tapping the winner of a match advances them until there is a champion. Each match is a normal game that counts on the leaderboard. A bracket can be left and finished another day, and finished ones are kept in History. Bowls are added to that history in ticket 18.

**Blocked by:** 11 (All-time leaderboard), 13 (Set up a team bracket)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 62, 63, 64, 65, 66, 70, 98

- [x] Tapping a winner records a game and advances the team
- [x] A score can be added; a level score asks who won, and that team gets the win, so someone always advances
- [x] Order, teams and players lock at the first result
- [x] Bracket progress is calculated from games and never stored; a game counts for progress only if its sides are the teams that earlier results put in that match
- [x] Match games count on the leaderboard; a bye gives no win and no game played
- [x] A bracket can be left and continued later
- [x] Finished brackets appear in History with their champion and every result
- [x] Two phones recording the same match update one game
- [x] Group session tests cover every size from 3 to 16 through to a champion, level scores, byes and two sessions recording the same match

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators. Nothing has been tried on a real phone.
- Tapping a team records that it won. "Add a score" and "Change result" open the match, with its score, winner and date. Swapping teams and "Redraw" are now behind "Change order", which goes away at the first result.
- History lists finished brackets above the games. Tapping a match's game there opens the match.
- The access rules changed, so they must be published together with the site. `npm run deploy` does both.
- For ticket 15: a result can already be corrected or deleted until the next match is played from it. After that, changing who won, or deleting the game, is refused (`isSettled` in `src/session/groupSession.ts`). Replace that refusal with the warning and the clearing of later matches. The score and date can always be corrected.
- For ticket 16: `restoreGame` doesn't yet check that a match still has the same two teams. If a result is deleted, the order changed and the game restored, it counts on the leaderboard but not in the bracket. Deleting it again fixes that.
- Known gap: the order lock is checked on the phone, not by the access rules. If someone changes the order without signal while another phone records results, the new order wins on reconnecting. Results between teams that no longer meet stop counting in the bracket, but still count on the leaderboard until those matches are played again or the games are deleted.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app, with the access rules. Playing a 3-team bracket to a champion, with a level final, then reloading and checking History and the leaderboard, was done there in a desktop browser, and the test group was deleted. Nothing has been tried on a real phone.

**2026-12-25: the winner's players are named, not published**

- The owner tried a bracket on a phone and asked that History say who is on the winning team. It and the Brackets list now show the players instead of "Team 2".

**2026-12-25: the winner's players are published**

- Live at https://sybowl-650fe.web.app. The published build was checked to contain the new wording.

**2026-12-25: resolved**

- Resolved by the owner, who played a bracket to a champion on an iPhone. Working without signal and two phones recording the same match weren't reported as tried, so ticket 23 should cover them.
