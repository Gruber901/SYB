# 08: Full bracket

**What to build:** A bracket can be seen whole, laid out like March Madness.

**Blocked by:** 07 (Bracket rounds)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 47 to 58; "Brackets"

- [x] A button beside the bracket's name switches between rounds and the full bracket, for team brackets and bowls
- [x] Rounds are columns, each match sits midway between the two that feed it, joined by lines
- [x] Winners are green, losers red with a line through, the champion on gold after the final, and the matchup being played on yellow
- [x] Scores, byes, forfeits ("Left") and "Winner of ..." are shown as the spec says
- [x] Long names are shortened on screen and complete for screen readers
- [x] It opens at the round being played, scrolls sideways, and scrolls down with more than eight teams
- [x] Sideways, the tabs are hidden and Back stays
- [x] Tapping a match opens it, and Back returns to the full bracket
- [x] Checked with 3, 4, 8, 11 and 16 teams, with byes, a forfeit, long names and a champion

## Comments

**2026-12-27: built, not published**

- Checked in a desktop browser against local emulators, at 390 × 844, 375 × 667 and 844 × 390. Team brackets of 3, 4, 8, 11 and 16, where 4 and 16 had a champion, and bowls of 4, 8 and 11 with byes, forfeits, a matchup being played, a long name and a champion who won by forfeit. Every match was measured to be midway between the two that feed it. The other way sideways, 667 × 375, wasn't tried. Nothing has been tried on a real phone or with a screen reader, and swiping was not tried by touch.
- No tests were added, since only screens changed.
- Decided, since the spec didn't say:
  - Each match has its name above it, so that "Winner of Quarterfinal 2" can be found. The one being played says "Playing now" there instead.
  - It opens at the matchup being played, or else the first match left to play, or else the champion. Coming back from a match shows that match again.
  - A matchup without sides yet opens "Pick sides" when tapped. Byes, matches still waiting for a team, and matches forfeited before their first drive can't be tapped.
  - "Record drive 3" is only in the rounds. Here, tapping the yellow matchup leads to it.
  - Someone who leaves before their next opponent is known is already red, crossed out and "Left" in that next match.
  - The tabs are hidden only when the window is wider than it is tall and under 500 tall, so they stay on a computer.
- Known gap: the names of the rounds scroll away with the page when there are more than eight teams.
- For other tickets: `<Page isWide>` uses the whole width, and `shared.titleRow` with `shared.besideButton` puts a button beside a title. In `GroupScreen.tsx`, the bracket's place has `start` (a match) in place of `startRound`, and `isFull`.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
