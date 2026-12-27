# 11: Update the version 1 spec and check the whole app

**What to build:** The version 1 spec agrees with the app, and the app is checked by hand from end to end.

**Blocked by:** 03 (Play and who showed up), 04 (Record a game), 05 (Leaderboard periods), 06 (Drives), 07 (Bracket rounds), 08 (Full bracket), 09 (History), 10 (Remaining pages)

**Status:** ready-for-agent

**Spec:** `.scratch/iphone-redesign/spec.md`, "Changes to the version 1 spec" and "Checked by hand"

- [ ] Every change the spec lists for `docs/specs/version-1.md` is made, and ticket 23 there waits for this work and has the new target sizes
- [ ] Everything under "Checked by hand" that a desktop browser can show is checked, and problems found are fixed
- [ ] Files, styles and components nothing uses any more are removed
- [ ] All tests pass, including the emulator tests, unchanged
