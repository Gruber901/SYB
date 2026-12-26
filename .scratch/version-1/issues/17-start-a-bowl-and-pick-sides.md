# 17: Start a bowl and pick sides

**What to build:** An organizer starts a Steve Young Bowl with everyone who showed up entered as a quarterback. For each matchup, a captain is chosen at random and their offense is tapped in. Everyone else present goes to defense.

**Blocked by:** 14 (Play a bracket to a champion)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 72, 73, 74, 75, 76, 77, 78, 79, 80, 86

- [x] Steve Young Bowl can be chosen when starting a bracket and takes 4 to 16 players, each entered as a quarterback
- [x] It uses the same draw, byes and advancement as team brackets
- [x] The captain is chosen at random from the matchup's two quarterbacks
- [x] The recorder taps in the offense from everyone present except the two quarterbacks, and the rest go to defense automatically
- [x] Players already knocked out as quarterbacks can still be picked
- [x] Offense and defense sizes are equal, or offense has one more when the number left is odd; in that case a reminder says a receiver sits out each play
- [x] The same offense and defense stay in place for both quarterbacks for the whole matchup
- [x] Group session tests cover 4 to 16 players, odd and even counts, side assignment and knocked-out players

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against local emulators: a 5-player bowl played to a champion, and a swap after sides were picked. Nothing has been tried on a real phone.
- The access rules changed, so publishing must include them. `npm run deploy` does.
- Until ticket 18 adds drives, a matchup's winner is tapped as in a team bracket, once its sides are picked. Ticket 18 should replace that, and the "Who won?" on the match page.
- "Everyone present" is everyone entered in the bowl. Someone who arrives later can't be picked.
- The captain is drawn for every two quarterbacks when the bowl starts, and kept with it. So all phones show the same one, and swapping places can't change who it is.
- Sides are kept in a `matchup` record of their own, not in the game, which exists only once there is a result. Its ID follows from the bowl and the two quarterbacks, so the sides survive a swap or a restored result. The spec's data list says so now.
- Known gap, as in tickets 14 to 16: what is changed without signal isn't checked again on syncing. Sides changed on a phone that doesn't know of the result yet replace the ones that played. Ticket 18 should consider this, since a catcher must be on the offense.
- The emulator tests sometimes fail when the computer is busy, in a different test each time. The version before this ticket does too.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app, with the new access rules. The published build was checked to be the one built here, and its first page opens, but no bowl was started there. Nothing has been tried on a real phone.
