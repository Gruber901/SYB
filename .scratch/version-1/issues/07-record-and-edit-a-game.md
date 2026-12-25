# 07: Record and edit a game

**What to build:** A recorder picks the players on two sides, taps the winner or "Tie", and saves in seconds. Scores are optional. Any part of a saved game can be changed later, and past games are listed in History.

**Blocked by:** 03 (Manage players and groups)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 25, 38, 39, 40, 41, 42, 97

- [ ] A game can be recorded by picking players directly, with no player on both sides
- [ ] It can be saved with a winner or tie and no score
- [ ] Entering scores sets the winner or tie, so the two can't disagree
- [ ] The date defaults to today, can be changed, and is stored as a calendar date that reads the same on every phone
- [ ] Every part of a saved game can be edited
- [ ] The game shows who last changed it
- [ ] History lists past games newest first
- [ ] A player with games can no longer be deleted outright, only hidden, and their games stay in History
- [ ] Group session tests cover recording, editing, scores setting the result, and two sessions working on the same storage
