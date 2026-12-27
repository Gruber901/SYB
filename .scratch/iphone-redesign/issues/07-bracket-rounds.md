# 07: Bracket rounds

**What to build:** A bracket shows the matchup being played at the top of its round, with its next step as the main button.

**Blocked by:** 02 (Tabs and Back)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 42 to 46, 59; "Brackets"

- [x] "Playing now" is the first matchup with a drive but no result, at the top of its round and highlighted by more than color. Team brackets never have one
- [x] Its next step is a button, such as "Record drive 3"
- [x] Rounds are switched by name
- [x] Finished matches take less room
- [x] Matches read "Chris VS Ben", and "against" is gone from brackets everywhere
- [x] "Change order", "Someone has to leave" and "Delete bracket" are under "More"
- [x] The Brackets list matches the rest

## Comments

**2026-12-27: built, not published**

- "Playing now" is checked with group session tests: the first of two started, a result, a forfeit after a drive, and a team bracket.
- The rest was checked in a desktop browser against local emulators, at 390 × 844: a bowl of 7 with a bye, overtime, a forfeit and a long name, and a team bracket of 9 played to its champion. The team bracket was also checked at 375 × 667, and the bowl at 844 × 390. Nothing has been tried on a real phone, and no bowl was played to its end on screen.
- Decided, since the spec didn't say:
  - The main button for the next step shows only in the round being played, so that it is always clear which matchup it is for. Other matchups have their next step as a plain button on their card. In overtime it says "Record overtime try".
  - A finished match is one line that opens it, in place of "Change result" and "See drives". It leaves out who was on each team, which the match's page shows. A match forfeited before its first drive has nothing to open. Byes are one line too.
  - "More" is at the end of the page and opens in place.
  - The list of brackets says "Bowl, 7 players", since "Steve Young Bowl" didn't fit on a line.
- For ticket 08: `bracket.playing` is the position of the matchup being played, and is missing when there is none. The bracket's name is in a row of its own in `BracketScreen.tsx` (`styles.header`), where the button goes beside it. The rounds are chosen with `<Choice isCompact>`, and four of them just fit at 375.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
