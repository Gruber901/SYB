# 21: Correct a drive

**What to build:** A recorder can fix a drive in any matchup, and the score and winner are worked out again. If that changes who advanced, the same warning as in a team bracket appears first.

**Blocked by:** 15 (Correct a bracket result), 19 (Overtime)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 95, 96

- [ ] Any recorded drive or overtime try can be changed, including who caught a touchdown
- [ ] The score, winner, bracket and leaderboard follow the correction
- [ ] If correcting a regulation drive settles the matchup, its overtime tries are removed after a warning
- [ ] If a correction makes the matchup level, it reopens for overtime
- [ ] If who advanced changes or becomes undecided, affected later matchups are listed first and cleared only on confirmation; cancelling changes nothing
- [ ] Group session tests cover corrections that settle, reopen and flip a matchup, and ones that change nothing later
