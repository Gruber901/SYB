# 06: Drives

**What to build:** A matchup asks how the drive ended and then who caught it, and every touchdown has a receiver.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-agent

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 60 to 66; "Drives"

- [ ] The group session refuses a touchdown without a catch when anyone is on offense, both when recording and when correcting, and accepts one when nobody is
- [ ] "No catch" is gone as a choice. With nobody on offense the question isn't asked
- [ ] The score and whose drive it is are at the top, then who is on offense and defense
- [ ] "Who caught it?" appears under the touchdown choice, and choices already on screen don't move
- [ ] Earlier drives are on one line that opens, and each can be corrected
- [ ] Touchdowns stored without a catch still show as "Touchdown, no catch" and still count
- [ ] The access rules are unchanged
- [ ] Group session tests cover "Drives" and "Earlier drives" in "Testing Decisions"
