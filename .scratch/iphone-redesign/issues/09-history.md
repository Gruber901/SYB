# 09: History

**What to build:** Past games are grouped by day, with finished brackets under their own heading.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 67 to 70

- [x] Games are grouped by day, newest first
- [x] Games and finished brackets are separate headings to switch between
- [x] "Record game" is the main button
- [x] "Recently deleted" is at the end, and its page matches the rest

## Comments

**2026-12-27: built, not published**

- Checked against local emulators in a desktop browser at 390 x 844, 375 x 667 and 667 x 375: games entered out of order on four days, a tie, scores, long names, bracket matches, a finished bracket, both headings while empty, opening a game and a bracket and coming back, deleting games and a bracket, and restoring them. Nothing went past the edge. Nothing has been tried on a real phone.
- Deleting was checked by pressing the delete button from a script, not by swiping. The swipe itself didn't change.
- No tests were added, since only screens changed. The access rules didn't change.
- Not opened since merging ticket 04, which changed the message on History to "✓ Game saved". The tests and typecheck pass on the merge.
- Decided, since the spec didn't say: History opens on Games. Coming back from a finished bracket shows finished brackets again, and tapping the History tab starts at Games.
- "Recently deleted" is after the last row under both headings, so it scrolls with the list. It is still left out when nothing is deleted.
- In Recently deleted, "Restore" is now beside each item. Games keep their date there, since they are in the order they were deleted.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
