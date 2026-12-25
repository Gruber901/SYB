# 15: Correct a bracket result

**What to build:** A recorder can fix an earlier result. If that changes who advanced, the app first lists the later matches that will be cleared. Unrelated matches keep their results.

**Blocked by:** 14 (Play a bracket to a champion)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 67, 68, 69

- [ ] An earlier result can be changed
- [ ] A change that doesn't alter who advances leaves all later matches alone
- [ ] A change that alters who advances lists the affected later matches before anything changes; cancelling changes nothing
- [ ] Confirming clears only the listed matches, as one batch with the correction, and they stop counting on the leaderboard
- [ ] The same warning applies when a bracket game is edited from History
- [ ] Group session tests cover edits that do and don't change who advances, cancelling, and unrelated matches staying
