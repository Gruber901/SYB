# 12: Date ranges, starting totals and player page

**What to build:** The leaderboard can be filtered to a season or a weekend. Results from the old note can be entered as starting totals. Tapping a player opens a page with their record. Touchdown totals are added to that page in ticket 22.

**Blocked by:** 11 (All-time leaderboard)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 50, 51, 52, 54

- [ ] The leaderboard can show all time or a date range, and ranges include both end dates
- [ ] Players with no games in the chosen period are not listed
- [ ] Any member can enter a player's starting wins, losses and ties
- [ ] Starting totals count only in "All time", including in win percentage and games played; a player with only starting totals is listed there
- [ ] A player page shows that player's record and opens from the leaderboard
- [ ] Group session tests cover date range edges, starting totals in and out of "All time", and hidden players
