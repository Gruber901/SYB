# 09: Go from teams to a game

**What to build:** From the current teams, a recorder starts a new game with both sides filled in. With 3 or more teams they pick which two played. Teams stay afterwards, so a rematch takes very few taps.

**Blocked by:** 06 (Team maker), 07 (Record and edit a game)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 35, 36, 37

- [x] With two teams, a new game opens with both sides filled in
- [x] With 3 or more teams, the recorder picks which two played, and the others get no result
- [x] Current teams are unchanged after the game is saved, and another game can be started from them straight away
- [x] Reshuffling later doesn't change the sides of games already recorded
- [x] Group session tests cover two teams, 3 or more teams, and a rematch

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators. Nothing has been tried on a real phone.
- "New game" is now the main button on the Teams page, and "Reshuffle" is a plain one. The buttons take up about half of a small phone's screen there.
- With 3 or more teams, "Which teams played?" opens first. The first team tapped is side A, and tapping the second opens the game. Teams left without players aren't offered, so if only two have players the game opens straight away.
- Saving a game started from the teams goes back to the Teams page, which says it was saved, instead of to History. A rematch without a score is then "New game", the winner and "Save".
- The group session tests cover which teams can play, and that games and teams don't affect each other. How the screens fill in the sides was checked only by hand.
- If another phone reshuffles between the two taps, the first team stays picked by its number, with its new players shown.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app. Picking two of three teams, a game between two teams, and reloading were checked there from one sign-in, and the test group was deleted. Opening without signal wasn't checked: the service worker is unchanged and is served, but the browser used couldn't register it.

**2026-12-25: resolved**

- Resolved by the owner after it was published. No result from a real phone was recorded, so ticket 23 should cover it.
