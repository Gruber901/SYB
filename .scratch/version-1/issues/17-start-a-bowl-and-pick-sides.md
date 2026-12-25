# 17: Start a bowl and pick sides

**What to build:** An organizer starts a Steve Young Bowl with everyone who showed up entered as a quarterback. For each matchup, a captain is chosen at random and their offense is tapped in. Everyone else present goes to defense.

**Blocked by:** 14 (Play a bracket to a champion)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 72, 73, 74, 75, 76, 77, 78, 79, 80, 86

- [ ] Steve Young Bowl can be chosen when starting a bracket and takes 4 to 16 players, each entered as a quarterback
- [ ] It uses the same draw, byes and advancement as team brackets
- [ ] The captain is chosen at random from the matchup's two quarterbacks
- [ ] The recorder taps in the offense from everyone present except the two quarterbacks, and the rest go to defense automatically
- [ ] Players already knocked out as quarterbacks can still be picked
- [ ] Offense and defense sizes are equal, or offense has one more when the number left is odd; in that case a reminder says a receiver sits out each play
- [ ] The same offense and defense stay in place for both quarterbacks for the whole matchup
- [ ] Group session tests cover 4 to 16 players, odd and even counts, side assignment and knocked-out players
