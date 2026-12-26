# 15: Correct a bracket result

**What to build:** A recorder can fix an earlier result. If that changes who advanced, the app first lists the later matches that will be cleared. Unrelated matches keep their results.

**Blocked by:** 14 (Play a bracket to a champion)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 67, 68, 69

- [x] An earlier result can be changed
- [x] A change that doesn't alter who advances leaves all later matches alone
- [x] A change that alters who advances lists the affected later matches before anything changes; cancelling changes nothing
- [x] Confirming clears only the listed matches, as one batch with the correction, and they stop counting on the leaderboard
- [x] The same warning applies when a bracket game is edited from History
- [x] Group session tests cover edits that do and don't change who advances, cancelling, and unrelated matches staying

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators: correcting a semifinal from History, cancelling, then confirming. Nothing has been tried on a real phone.
- The access rules didn't change, so only the site needs publishing.
- Cancelling is only on the screen, so the group session tests cover it as a refusal: without the listed matches being agreed to, nothing changes.
- If a correction made without signal would clear a match that was meanwhile played again by other teams, the database refuses the whole correction, and the phone says so.
- For ticket 16: `laterMatches` on a game lists what deleting it would clear. Deleting such a game is still refused (`deleteGame` in `src/session/groupSession.ts`). Cleared matches are in Recently deleted, and restoring one still doesn't check its teams, so it can count on the leaderboard but not in the bracket.
- Known gap: if a later match is recorded on another phone while a correction is made without signal, that match drops out of the bracket when they sync. It still counts on the leaderboard until it is played again or deleted.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app. The published build was checked to contain the new warning, but no result was corrected there. Nothing has been tried on a real phone.
