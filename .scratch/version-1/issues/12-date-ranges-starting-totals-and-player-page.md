# 12: Date ranges, starting totals and player page

**What to build:** The leaderboard can be filtered to a season or a weekend. Results from the old note can be entered as starting totals. Tapping a player opens a page with their record. Touchdown totals are added to that page in ticket 22.

**Blocked by:** 11 (All-time leaderboard)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 50, 51, 52, 54

- [x] The leaderboard can show all time or a date range, and ranges include both end dates
- [x] Players with no games in the chosen period are not listed
- [x] Any member can enter a player's starting wins, losses and ties
- [x] Starting totals count only in "All time", including in win percentage and games played; a player with only starting totals is listed there
- [x] A player page shows that player's record and opens from the leaderboard
- [x] Group session tests cover date range edges, starting totals in and out of "All time", and hidden players

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators. Nothing has been tried on a real phone.
- The player page is the screen that already opened from the player list, with the all-time record and rank added. It shows the all-time record even when opened from a date range.
- A date range starts as January 1 to today.
- A player with starting totals can't be deleted until they are set back to 0, so that a record isn't lost. The access rules check this too.
- The access rules changed, so they must be published together with the site. `npm run deploy` does both.
- Starting totals can have four digits, but the leaderboard's columns are only wide enough for three.
- Known gap: if a player was deleted at the moment someone put them in a game, their leaderboard row opens nothing.
- For ticket 17: what ticket 11 calls `countedGames` is now `listCountedGames` in `src/session/groupSession.ts`. Every leaderboard, including date ranges, uses it.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app. Starting totals, a player's record and a date range were checked there in a desktop browser, and the test group was deleted. Nothing has been tried on a real phone.

**2026-12-25: date fields that fit an iPhone, built, not published**

- On the owner's iPhone, "From" and "To" overlapped and ran off the screen, because iPhones add a date field's own border and padding to its width. They are now on a box around the field. The date on the game screen uses the same field, so it changes too.
- Checked in a desktop browser at 402 and 375 points wide, also with the browser made to add padding and border to the width.

**2026-12-25: date fields that fit an iPhone, published**

- Live at https://sybowl-650fe.web.app. The live script is identical to the local build and the page opens. The new date fields have not been seen on a real iPhone yet.

**2026-12-25: resolved**

- Resolved by the owner, who confirmed that the date fields fit on their iPhone. Starting totals and the player page weren't reported from a real phone, so ticket 23 should cover them.
