# 14: Play a bracket to a champion

**What to build:** Tapping the winner of a match advances them until there is a champion. Each match is a normal game that counts on the leaderboard. A bracket can be left and finished another day, and finished ones are kept in History. Bowls are added to that history in ticket 18.

**Blocked by:** 11 (All-time leaderboard), 13 (Set up a team bracket)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 62, 63, 64, 65, 66, 70, 98

- [ ] Tapping a winner records a game and advances the team
- [ ] A score can be added; a level score asks who won, and that team gets the win, so someone always advances
- [ ] Order, teams and players lock at the first result
- [ ] Bracket progress is calculated from games and never stored; a game counts for progress only if its sides are the teams that earlier results put in that match
- [ ] Match games count on the leaderboard; a bye gives no win and no game played
- [ ] A bracket can be left and continued later
- [ ] Finished brackets appear in History with their champion and every result
- [ ] Two phones recording the same match update one game
- [ ] Group session tests cover every size from 3 to 16 through to a champion, level scores, byes and two sessions recording the same match
