# 22: Touchdown totals

**What to build:** The player page shows long-term totals for touchdowns as quarterback and touchdowns caught, across all bowls.

**Blocked by:** 12 (Date ranges, starting totals and player page), 19 (Overtime)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 54, 92

- [ ] The player page shows touchdowns as quarterback and touchdowns caught
- [ ] Touchdowns marked "No catch" count for the quarterback and nobody else
- [ ] Overtime touchdowns count
- [ ] Totals are calculated from drives, and drives in deleted matchups don't count
- [ ] Group session tests cover regulation, overtime, "No catch" and deleted matchups

## Comments

**2026-12-25: from ticket 19**

- Count drives through `listDrives` in `groupSession.ts`, not the raw records. Phones that disagreed without signal can leave drives that aren't deleted but don't count.

**2026-12-26: from ticket 20**

- A matchup forfeited after its first drive keeps its drives, but has no game. The spec doesn't say whether their touchdowns count.
