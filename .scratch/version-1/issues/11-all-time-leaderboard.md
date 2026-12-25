# 11: All-time leaderboard

**What to build:** Everyone sees wins, losses, ties, win percentage and games played for each player, in a fair order. The table is always calculated from the recorded games, so it follows every edit, delete and restore.

**Blocked by:** 10 (Delete and restore games)

**Status:** ready-for-human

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
