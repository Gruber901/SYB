# 02: Bowl leaders

**What to build:** Leaders in a Steve Young Bowl group ranks people by bowls won, by wins and by touchdowns.

**Blocked by:** 01 (Choose a type)

**Status:** resolved

**Spec:** `.scratch/group-types/spec.md`

- [x] Leaders has three views, Bowls won, Wins and Touchdowns, and opens on Bowls won
- [x] Wins has matchup wins and losses as quarterback, in today's order
- [x] Touchdowns has two lists, Thrown and Caught
- [x] Players equal on bowls won or touchdowns share a rank, and those with none aren't listed
- [x] All time, 1W, 1M and 1Y apply to every view: a bowl by the date it finished, a touchdown by the date it was recorded
- [x] A champion whose final was forfeited has won the bowl
- [x] Deleting, restoring or correcting a bowl changes all three views, and none is stored
- [x] A player's page has bowls won, matchup record and touchdowns
- [x] Tests cover shared ranks, periods, a forfeited final and a deleted bowl

## Comments

- 2026-12-28: Built, but not published: ticket 04 does that. Tried in a browser at phone size against the emulators: each view empty and filled, a champion whose final was forfeited, a period, and a player's page.
- A corrected drive keeps the date it was first recorded, also when it becomes a touchdown.
- Ending a matchup early on a later day used to date its last drive again. It now writes the missed drive again instead, so that touchdowns keep their date.
- The period and the view stay when coming back from a player. Opening the tab again starts on Bowls won.
