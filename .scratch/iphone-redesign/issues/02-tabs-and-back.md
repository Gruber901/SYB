# 02: Tabs and Back

**What to build:** Four tabs reach every part of the app, the app opens on Play, and Back is at the top left everywhere. This sets up the navigation and the shared page layout that later tickets fill in.

**Blocked by:** 01 (Look and iPhone fit)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 1 to 10, 71 to 74; "Screens and navigation"

- [x] Tabs for Play, Leaderboard, Brackets and History, with the current one marked by more than color, shown and hidden on the pages the spec lists
- [x] Tapping a tab opens its first page, even from deeper in the same tab
- [x] The app opens on Play: current teams, or who showed up when there are none, using the existing screens
- [x] The group page is no longer home. It opens from the group's name on Play, with "Invite friends" as its main button, switching groups, and renaming or deleting the group kept apart
- [x] A shared page layout puts Back at the top left, naming the page it opens, and at most one main button at the bottom. Every screen uses it, and the old Back buttons are gone
- [x] Every page can be left with Back, including pages reached from two places

## Comments

**2026-12-27: built, not published**

- Checked against local emulators in a desktop browser at 390 x 844: most pages were opened and left with Back, from both places where there are two (a player, a bracket and a match). Positions, target sizes and anything past the edge were measured on 16 pages at 375 x 667 and 667 x 375. A second browser profile joined by invite. Nothing has been tried on a real phone.
- Not opened: loading, problem and refused invite pages, which only changed to the shared layout, and a drive being corrected.
- No tests were added, since only screens changed. The access rules didn't change.
- Decided, since the spec didn't say: tabs are also hidden on a player's page and Recently deleted, which the spec's list of pages with tabs leaves out. A bracket opened from History keeps the History tab marked, and Back returns there.
- Back uses the page's own title, so from the group's pages it says the group's name. Long names are cut off with "…" on screen and are complete for screen readers.
- Renaming and deleting the group are on their own page, "Group settings", at the end of the group page. "Switch group" and "Add player" are above "Invite friends".
- While recording a game, what is missing now takes the place of the main button. Other pages still show it above a faded button.
- In a matchup, "Save drive" is now last, below the choice of who goes first.
- Known gap: if another phone makes teams while someone is choosing who showed up on Play, the page changes to those teams and the choices are lost. Before, they were kept.
- Known gap: sideways, Teams, a matchup and a new bracket are taller than the screen, so the whole page scrolls to reach the main button, and Back scrolls away with it.
- For ticket 03: "Reshuffle" has a row to itself since Back left, so fewer players fit on Play until it is redesigned.
- For ticket 06: while correcting a drive, "Cancel" is still under the save button, which isn't in the shared main button's place.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
