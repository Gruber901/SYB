# 03: Play and who showed up

**What to build:** Play shows today's teams as large blocks of color, and "Who showed up?" is a grid of large buttons.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 11 to 22; "Play"

- [x] Two teams fill the width side by side; three or more go in rows of two and scroll, with the buttons in view
- [x] Both teams of a usual turnout (eight players) fit at 390 x 844 and 375 x 667 without scrolling
- [x] Your own name is marked by more than color
- [x] With two teams, a tap moves a player; with three or more, a tap on a player and then a team does
- [x] "Reshuffle", "Who's here" and the main button "Record game"; "Start over" is gone
- [x] "Who showed up?" is a grid with the current players chosen, "Clear all", adding someone new, and the number of teams
- [x] A single line opens the latest bracket without a champion

## Comments

**2026-12-27: built, not published**

- Checked against local emulators in a desktop browser, with 2, 3 and 6 teams. Eight players on two teams fit at 390 x 844 and 375 x 667 without scrolling, with an unfinished bowl's line showing. Moving players, "Reshuffle", changing to another number of teams from "Who's here", "Clear all", adding players, and opening a bowl and going back were tried. A new bowl was started with the new grid. Nothing has been tried on a real phone.
- Two browser profiles in one group checked the gap from ticket 02. Teams made on the other phone no longer discard choices on "Who showed up?". A line says that there are teams now, that tapping Play shows them, and that making teams replaces them. If nothing was chosen, the teams show at once, as before.
- Not tried: what shows when a change to the teams fails.
- No tests were added, since only screens changed. The access rules didn't change.
- Decided, since the spec didn't say: the bracket line also shows on "Who showed up?" when it is Play's first page, since a bowl doesn't need teams. "Clear all" is in the new bowl's list too. What is missing takes the place of "Make teams" and "Record game".
- With three or more teams, once a player is tapped, the whole of every other team is one button. To choose another player from one of those, tap the first player again.
- Known gap: at 375 x 667, the "Not shared yet" notice and a bracket's line together leave too little room for eight players, and the teams scroll.
- Known gap: sideways, the page is still taller than the screen, so the whole page scrolls to reach "Record game".
- For ticket 04: `TeamBlock` takes a team's `number` and `players`. With `onPress`, the whole block is one button with a near-black outline. Without `onPress` or `playerButtons`, it is only shown. It has no chosen state yet: add one for the winner, with a word or mark besides color. Put blocks in a `<View style={shared.grid}>`, which has two equal columns.
- For ticket 04: Play's button says "Record game", but the page it opens still says "New game", and the line after saving is unchanged.
- For ticket 10: `AttendanceList` is now a grid of `Choice` buttons with a count and "Clear all". `TeamCount` is used only on "Who showed up?".

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
