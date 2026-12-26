# 21: Correct a drive

**What to build:** A recorder can fix a drive in any matchup, and the score and winner are worked out again. If that changes who advanced, the same warning as in a team bracket appears first.

**Blocked by:** 15 (Correct a bracket result), 19 (Overtime)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 95, 96

- [x] Any recorded drive or overtime try can be changed, including who caught a touchdown
- [x] The score, winner, bracket and leaderboard follow the correction
- [x] If correcting a regulation drive settles the matchup, its overtime tries are removed after a warning
- [x] If a correction makes the matchup level, it reopens for overtime
- [x] If who advanced changes or becomes undecided, affected later matchups are listed first and cleared only on confirmation; cancelling changes nothing
- [x] Group session tests cover corrections that settle, reopen and flip a matchup, and ones that change nothing later

## Comments

**2026-12-26: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against local emulators: a correction that reopens a semifinal and clears the final, cancelling, and one that settles regulation and removes an overtime try. Nothing has been tried on a real phone.
- The access rules changed, so publishing must include them. `npm run deploy` does.
- Drives are corrected by tapping them in the matchup.
- Correcting an overtime try can also settle an earlier round. The tries after it are then removed, with the same warning.
- A matchup that was ended early reopens if a correction lets the other quarterback draw level.
- When a matchup reopens, its old result moves to Recently deleted, but can't be restored. Once it is decided again, the new result replaces it. If a correction decides it, the result is dated when its last drive was recorded, so a date that was entered by hand is lost.
- Drives of a forfeited matchup can be corrected too. If that settles it, the result counts instead of the forfeit.
- A correction made without signal is refused if the matchup's result was deleted meanwhile, and the phone says so.
- Known gap: if two phones correct different drives of a matchup, one without signal, the drives can end up deciding it without a result. The matchup then offers "End matchup", and nobody goes on until someone taps it.

**2026-12-26: published**

- Live at https://sybowl-650fe.web.app, with the new access rules. The published files were checked to be the ones built here, and the first page opens, but no drive was corrected there. Nothing has been tried on a real phone.
