# 11: All-time leaderboard

**What to build:** Everyone sees wins, losses, ties, win percentage and games played for each player, in a fair order. The table is always calculated from the recorded games, so it follows every edit, delete and restore.

**Blocked by:** 10 (Delete and restore games)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 8, 45, 46, 47, 48, 49, 53

- [ ] Win percentage is (wins + half of ties) ÷ games played
- [ ] Order is by wins, then win percentage; players equal on both share a rank and the next rank is skipped, as in 1, 1, 3
- [ ] Only finished games that aren't deleted count
- [ ] Players with no games are not listed; hidden players with games are
- [ ] Totals are never stored separately from games
- [ ] The table updates live when a game is recorded, edited, deleted or restored
- [ ] Group session tests cover each rule above
