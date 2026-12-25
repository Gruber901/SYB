# 11: All-time leaderboard

**What to build:** Everyone sees wins, losses, ties, win percentage and games played for each player, in a fair order. The table is always calculated from the recorded games, so it follows every edit, delete and restore.

**Blocked by:** 10 (Delete and restore games)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 8, 45, 46, 47, 48, 49, 53

- [x] Win percentage is (wins + half of ties) ÷ games played
- [x] Order is by wins, then win percentage; players equal on both share a rank and the next rank is skipped, as in 1, 1, 3
- [x] Only finished games that aren't deleted count
- [x] Players with no games are not listed; hidden players with games are
- [x] Totals are never stored separately from games
- [x] The table updates live when a game is recorded, edited, deleted or restored
- [x] Group session tests cover each rule above

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators. The table cells were tidied and rows given more padding after that browser check. Nothing has been tried on a real phone.
- "Leaderboard" is a button on the group's page, above "Teams" and "New game". The spec's tabs don't exist yet.
- Players who share a rank are listed by name. Win percentage is shown to one decimal, so two very close records can look equal but have different ranks.
- Every saved game is finished for now. Ticket 17 adds the state, and must then leave unfinished and forfeited games out of `countedGames` in `src/session/groupSession.ts`.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app. Recording a game and seeing it on the leaderboard were checked there in a desktop browser at phone size, and the test group was deleted. Nothing has been tried on a real phone.

**2026-12-25: columns that fit an iPhone, built, not published**

- On the owner's iPhone the "Games" heading broke onto two lines and "Win %" was crowded, because its font is wider than the desktop browser's. The headings are now "Win%" and "GP", read aloud as "Win percentage" and "Games played", and the columns are spaced evenly.
- Checked in a desktop browser at 402 and 375 points wide, with text stretched to the widths in the owner's screenshot. Three-digit totals fit on one line.

**2026-12-25: columns that fit an iPhone published**

- Live at https://sybowl-650fe.web.app. The new columns were checked there in a desktop browser at the width of the owner's iPhone, and the test group was deleted. They haven't been seen on a real phone yet.

**2026-12-25: resolved**

- Resolved by the owner, who confirmed that the new columns look right on their iPhone. Two phones updating each other's leaderboard wasn't reported from real phones, so ticket 23 should cover it.
