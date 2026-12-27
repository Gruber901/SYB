# 10: Remaining pages

**What to build:** The pages not in the mockups match the rest.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 71 to 75; "Not in the mockups" under "Further Notes"

- [x] The group page, adding a player, switching groups, invite, join, refused invite, creating a group, loading and problem pages
- [x] The player page and starting totals
- [x] New team bracket, new bowl, picking sides and leaving a bowl
- [x] Each has one main button, sized targets and named controls
- [x] What each page does is unchanged

## Comments

**2026-12-27: built, not published**

- Checked against local emulators in a desktop browser at 390 x 844, with every group, player and new bracket page measured at 375 x 667 and 667 x 375 for target sizes, names and anything past the edge. Adding, renaming, hiding, restoring and deleting a player, starting totals, renaming the group, resetting the invite, a team bracket, a bowl, picking sides and leaving a bowl were tried from start to finish. A second browser profile was refused the old invite, then joined with the new one as an existing player, at 375 x 667 only. Nothing has been tried on a real phone or with a screen reader.
- The loading and problem pages were shown with made-up states, not by really losing the connection.
- Not tried: sharing the link, removing access, deleting the group, creating a second group, joining as someone new, "Preparing the invite…" and "Try again" on the invite page, and what shows when a change fails.
- No tests were added, since only screens changed.
- Decided, since the spec didn't say:
  - Wherever the main button was faded because something is missing, the page says what, such as "Name the bowl to start it". It is still faded for the moment that something is being saved.
  - On the player page and Group settings, "Change the name to save it" is there until the name changes, since saving the name is their only main action.
  - "Save" for starting totals is now "Save totals".
  - Players to tap for a team, for sides and for who has to leave are large buttons in two columns, as on "Who showed up?".
  - The player page shows wins, losses, ties and touchdowns as large numbers.
  - The loading and problem pages have titles: "Loading…" and "The app can’t open yet".
- While someone is being taken out of a bowl, the warning stands in for the main button, and its red button is 48 points tall, as in every warning.
- Known gap: long names without a space to break at are split within a word in the two columns.
- Known gap: at 667 x 375, the warning for leaving a bowl is taller than the screen, so the whole page scrolls to reach "Cancel".
- For other tickets: `PlayerChoices` is the two columns of players to tap, and `AttendanceList` uses it too.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
