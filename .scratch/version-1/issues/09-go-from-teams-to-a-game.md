# 09: Go from teams to a game

**What to build:** From the current teams, a recorder starts a new game with both sides filled in. With 3 or more teams they pick which two played. Teams stay afterwards, so a rematch takes very few taps.

**Blocked by:** 06 (Team maker), 07 (Record and edit a game)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 35, 36, 37

- [ ] With two teams, a new game opens with both sides filled in
- [ ] With 3 or more teams, the recorder picks which two played, and the others get no result
- [ ] Current teams are unchanged after the game is saved, and another game can be started from them straight away
- [ ] Reshuffling later doesn't change the sides of games already recorded
- [ ] Group session tests cover two teams, 3 or more teams, and a rematch
