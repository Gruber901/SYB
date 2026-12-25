# 07: Record and edit a game

**What to build:** A recorder picks the players on two sides, taps the winner or "Tie", and saves in seconds. Scores are optional. Any part of a saved game can be changed later, and past games are listed in History.

**Blocked by:** 03 (Manage players and groups)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 25, 38, 39, 40, 41, 42, 97

- [x] A game can be recorded by picking players directly, with no player on both sides
- [x] It can be saved with a winner or tie and no score
- [x] Entering scores sets the winner or tie, so the two can't disagree
- [x] The date defaults to today, can be changed, and is stored as a calendar date that reads the same on every phone
- [x] Every part of a saved game can be edited
- [x] The game shows who last changed it
- [x] History lists past games newest first
- [x] A player with games can no longer be deleted outright, only hidden, and their games stay in History
- [x] Group session tests cover recording, editing, scores setting the result, and two sessions working on the same storage

## Comments

**2026-12-25: published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators. Nothing has been tried on a real phone.
- Sides and result are always saved together, so two people correcting the same mistake can't combine into a result nobody entered. The date is saved separately.
- A hidden player isn't offered for a new game. Restore them first to enter an older game they played in. Players already in a game stay in it when it is edited.
- Dates in the future are accepted.
- The access rules check a game's date format, sides, result and score, but not that everyone listed is a player. The group session checks that.
- Games have no in-progress, finished or forfeit state yet. Every saved game is finished. Ticket 17 needs to add the state, and read games without one as finished.
- "Invite friends" on the group's screen is now "Invite", to fit beside "History". "Teams" and "New game" are the main buttons.
- Live at https://sybowl-650fe.web.app. Recording a game, adding a score and changing the date, and reloading were checked there from one sign-in, and the test group was deleted. Two phones at once were checked only by the automated tests.

**2026-12-25: resolved**

- Resolved by the owner after it was published. No result from a real phone was recorded, so ticket 23 should cover it.
