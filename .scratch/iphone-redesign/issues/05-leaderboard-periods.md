# 05: Leaderboard periods

**What to build:** The leaderboard covers All time, 1W, 1M or 1Y, worked out by the group session.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 35 to 41; "Leaderboard periods"

- [x] The group session takes the chosen period, and gives back the rows and the first date covered. The pair of dates is gone from its interface
- [x] The choices, the dates covered in words, and a message when a period has no games
- [x] The choice is kept when coming back from a player and after changing tabs
- [x] Wins are the largest number, your row is highlighted by more than color, and a row opens its player
- [x] Screen readers hear "Past week", "Past month" and "Past year"
- [x] Group session tests cover everything under "Periods" in "Testing Decisions"

## Comments

**2026-12-27: built, not published**

- Checked with group session tests, and in a desktop browser at 390 × 844, 375 × 667 and 667 × 375 against local emulators: all four periods with games on the first day of each, the day before it, today and tomorrow, empty periods, three-digit numbers, long names, and coming back from a player and from another tab. The names for screen readers were read from the page, not heard in one. Nothing has been tried on a real phone.
- `leaderboardFor(period)` replaces `leaderboardBetween(range)`. `period` is `all`, `week`, `month` or `year`, and `from` is missing for `all`.
- The player page still shows the record and rank for all time, whichever period is chosen.
- Decided, since the spec didn't say: the dates read "Sun, Dec 20, 2026 to today", and "All games and starting totals" for all time. The choices stay at the bottom, above the tabs. Your row is cyan and says "(you)". Losses, ties, win percentage and games played are now 15 points, so that wins stand out and fit.
- The leaderboard and starting totals parts of the version 1 spec are updated. "Starting totals" now says they count only in "All time".
- If the leaderboard is left open past midnight, it shows the new day from the next tap or change, not at midnight itself.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
