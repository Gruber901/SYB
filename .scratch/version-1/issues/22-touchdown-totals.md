# 22: Touchdown totals

**What to build:** The player page shows long-term totals for touchdowns as quarterback and touchdowns caught, across all bowls.

**Blocked by:** 12 (Date ranges, starting totals and player page), 19 (Overtime)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 54, 92

- [x] The player page shows touchdowns as quarterback and touchdowns caught
- [x] Touchdowns marked "No catch" count for the quarterback and nobody else
- [x] Overtime touchdowns count
- [x] Totals are calculated from drives, and drives in deleted matchups don't count
- [x] Group session tests cover regulation, overtime, "No catch" and deleted matchups

## Comments

**2026-12-25: from ticket 19**

- Count drives through `listDrives` in `groupSession.ts`, not the raw records. Phones that disagreed without signal can leave drives that aren't deleted but don't count.

**2026-12-26: from ticket 20**

- A matchup forfeited after its first drive keeps its drives, but has no game. The spec doesn't say whether their touchdowns count.

**2026-12-26: built, not published**

- Checked with group session tests, and in a desktop browser at phone size against local emulators: a caught touchdown and one with no catch, on each player's page. Nothing has been tried on a real phone.
- The access rules didn't change.
- Decided, since the spec didn't say: touchdowns count as soon as they are recorded, and still do if the matchup is then forfeited. The spec now says so.
- The totals are shown for everyone, as 0 for someone without any.
- If phones that disagreed without signal change who reaches a later matchup, touchdowns from the old one don't count, since nobody can see or correct its drives. If it already had a result, that game still counts on the leaderboard until it is deleted.

**2026-12-26: published**

- Live at https://sybowl-650fe.web.app. The published files were checked to be the ones built here, and the first page opens, but no player page was opened there. Nothing has been tried on a real phone.
