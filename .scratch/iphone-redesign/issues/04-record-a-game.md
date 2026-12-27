# 04: Record a game

**What to build:** Recording a game starts with "Who won?" and takes two taps when nothing else needs entering.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 23 to 34; "Recording a game" and "Names used in the app"

- [x] The winner is chosen by tapping a team's color block, or "Tie"
- [x] Teams are Team 1 and Team 2, or the numbers and colors of the two that played
- [x] The score is optional, and an entered score sets the winner
- [x] Date and players are one line each that opens
- [x] What is missing takes the place of the main button until the game can be saved
- [x] "Save game" is followed by "Game saved", from Play and from History
- [x] From History no players are filled in and the list for picking them is open
- [x] Editing a saved game looks the same
- [x] Choosing the two teams that played, out of three or more, matches the rest

## Comments

**2026-12-27: built, not published**

- Checked against local emulators in a desktop browser at 390 x 844 and 375 x 667, and one page sideways. Tried: recording from Play with 2 and 3 teams and choosing between 6, recording from History with an earlier date, a tie, scores (one side only, level, cleared again), and editing and deleting a game. In a team bracket: a level score, correcting who won with a later result to clear, and changing only the date. Nothing has been tried on a real phone.
- Seven players on two teams, one with a name on two lines, fit at 375 x 667 without scrolling.
- Not tried: what shows when saving fails, and a match's result being recorded or deleted on another phone while its page is open.
- No tests were added, since only screens changed. The access rules didn't change.
- Decided, since the spec didn't say: the page's title is "Who won?" for a new game, a saved one and a match. An edited game without changes shows "Nothing has changed yet" in place of the button. While the list of players is open, the teams show how many players they have instead of names, so that the list doesn't move as it is tapped.
- A match in a team bracket has the same page without team colors and without "Tie". Its button says "Save game" too. "Game saved" shows after correcting one from History, but not in the bracket, which shows the result itself.
- With more than four teams, two that played can have the same color, such as 2 and 6. Their numbers tell them apart.
- For ticket 06: `Foldout` is one line that opens, for earlier drives. `DateFoldout` is the date on such a line. `MatchupScreen` still uses `DateField`.
- For ticket 09: the button on History still says "New game". The spec's name is "Record game". "✓ Game saved" shows at the top of History after recording or editing.
- `TeamChoice` is a whole team to tap, with a chosen state. It is separate from `TeamBlock`, whose rows are taller because players are tapped there.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
