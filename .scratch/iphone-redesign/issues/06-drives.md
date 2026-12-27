# 06: Drives

**What to build:** A matchup asks how the drive ended and then who caught it, and every touchdown has a receiver.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 60 to 66; "Drives"

- [x] The group session refuses a touchdown without a catch when anyone is on offense, both when recording and when correcting, and accepts one when nobody is
- [x] "No catch" is gone as a choice. With nobody on offense the question isn't asked
- [x] The score and whose drive it is are at the top, then who is on offense and defense
- [x] "Who caught it?" appears under the touchdown choice, and choices already on screen don't move
- [x] Earlier drives are on one line that opens, and each can be corrected
- [x] Touchdowns stored without a catch still show as "Touchdown, no catch" and still count
- [x] The access rules are unchanged
- [x] Group session tests cover "Drives" and "Earlier drives" in "Testing Decisions"

## Comments

**2026-12-27: built, not published**

- Checked against local emulators in a desktop browser. At 390 x 844 and 375 x 667: a matchup from the first drive into overtime, correcting who caught a drive and how one ended, Cancel, and a correction that removes an overtime try. Positions were measured before and after tapping "Touchdown", and nothing already on screen moved. At 667 x 375: 16 players with a touchdown chosen, and a final where everyone but the quarterbacks had left. Nothing has been tried on a real phone.
- "Touchdown, no catch" was checked by clearing the catch of a drive in the emulator. It shows, and correcting it asks who caught it.
- The access rules didn't change, and the emulator tests pass. One of them corrected a drive to a touchdown without a catch, which the app now refuses, so it names a catch instead.
- Decided, since the spec didn't say: whoever has the drive is on yellow in the score. The list of drives starts open once the matchup is over, and stays open after a correction, so that the change can be seen. "Finn first" and earlier drives are above the questions, so that nothing below moves when the catchers appear.
- While correcting, the date and "Delete result" are hidden, and "Cancel" is above the save button, which is now in the main button's place.
- Back and the main button now stay in view sideways, which closes ticket 02's gap for matchups.
- Known gap: on a 375 x 667 phone with 16 players, some catchers have to be scrolled to.
- For ticket 07: `MatchupSides` didn't change.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
