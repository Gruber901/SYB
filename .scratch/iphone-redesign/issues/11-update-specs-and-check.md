# 11: Update the version 1 spec and check the whole app

**What to build:** The version 1 spec agrees with the app, and the app is checked by hand from end to end.

**Blocked by:** 03 (Play and who showed up), 04 (Record a game), 05 (Leaderboard periods), 06 (Drives), 07 (Bracket rounds), 08 (Full bracket), 09 (History), 10 (Remaining pages)

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, "Changes to the version 1 spec" and "Checked by hand"

- [x] Every change the spec lists for `docs/specs/version-1.md` is made, and ticket 23 there waits for this work and has the new target sizes
- [x] Everything under "Checked by hand" that a desktop browser can show is checked, and problems found are fixed
- [x] Files, styles and components nothing uses any more are removed
- [ ] All tests pass, including the emulator tests, unchanged

## Comments

**2026-12-27: built, not published**

- The app was run from end to end in a separate headless Edge with emulated touch, against local emulators, not in the built-in browser. It gave separate phones, real swipes and a lost connection. Most pages were measured at 390 x 844, 375 x 667, 844 x 390 and 667 x 375 for target sizes, text size, typeface and anything past the edge. Nothing has been tried on a real phone or with a screen reader.
- Tried on screen:
  - Teams of 2, 3 and 6, and recording a game from Play and from History, with an earlier date and a score.
  - A bowl of 8 from its first drive to its champion, with an early finish and overtime. Then a corrected drive that cleared the final and reopened a semifinal.
  - A bowl of 9 that someone left, and a team bracket of 6 with byes, in both views. Someone who left at the same time on a phone without signal was refused, and the app said so.
  - A match recorded, and then deleted, on another phone while its page was open.
  - Inviting: copying the link, a share menu that works, is cancelled or fails (the menu itself was imitated), joining as someone new and as an existing player, removing access, and the old link refused afterwards.
  - A second group: creating it failed without signal and worked with it. So did deleting it. Deleting a player without signal failed too, and each failure was shown.
  - Swiping a game in History by touch: it opens, closes when something else is touched, and deletes. The game was restored.
- Full brackets of 3, 4, 11 and 16 teams were not repeated. Ticket 08 checked them, and that page hasn't changed since.
- A production build using the emulators opened with the server stopped and no connection, in Archivo. A game recorded then was still there after opening it again, and was sent once connected.
- Fixed: when choosing who caught it, names were split within a word from about nine letters, such as "Bartholom-ew". Now a button is as wide as the longest word in its name.
- "Not shared yet" staying after a reload (ticket 05) didn't happen again in about 35 reloads: right after a change, after losing the connection, with two tabs, and after a crash. With a second tab of the app frozen, it showed for 2 to 4 seconds and then went away, because that tab still held Firestore's lock. It was true for that long. The cause in ticket 05 is still unknown.
- Nothing unused was found among the screens, styles and colors, so nothing was removed.
- The last box is open only for "unchanged": all 308 tests and 39 emulator tests pass, but ticket 06 changed one emulator test, for the reason given there.
- Version 1's spec was also missing the rule for touchdowns without a catch, which is now there.
- Left as they are:
  - After the last matchup of a round, Back shows that round again, and the next one has to be tapped.
  - At 390 wide, a finished full bracket opens on the champion, with the names of the final cut off until it is swiped.
  - The gaps that tickets 01 to 10 list.

**2026-12-27: findings of the code review fixed, not published**

- Checked in the built-in browser against the local emulators at 375 x 667, 390 x 844 and 844 x 390. All 312 tests and 39 emulator tests pass. Nothing has been tried on a real phone.
- Changed for whoever uses the app:
  - Once everyone on offense has left during a matchup, a touchdown is saved without asking who caught it. Correcting an earlier drive still offers everyone who was on offense, but an answer isn't needed. While one of them is left, it is needed as before. Both specs say so.
  - "Game saved" shows on a bracket too, in both views, after saving from a match's page. It goes away on doing anything else: moving a player, reshuffling, deleting a game, switching headings, rounds or views, tapping a winner, or leaving the page.
  - If another phone deletes the drive being corrected, a later drive with the same number no longer opens for correction. Tried with a second tab as the other phone.
  - Every chosen option has a "✓", except the compact ones: the rounds, and the teams beside each name in "Players". It hangs beside the label without taking room, so nothing moves. In the text of a very long word it reaches the edge of the button.
  - "Last changed by ..." on a bowl's matchup is now as small and grey as on the other pages.
- After the code cleanup, 58 states of the pages it touched, all but joining, were measured before and after at all three sizes: text, places, sizes and colors. Only that line, what is below it, and the invisible width of "6 here" differ. Saving, renaming, joining and finishing a bracket were tried again. The notice about changes not shared yet wasn't seen again, though its styles are the same.
- `TeamBlock` and `TeamChoice` share only their border. Their titles differ in size and spacing, and so does "No players", so sharing those would have changed how they look.
- Noticed and left:
  - On a new bracket, tapping "Teams" while it is already chosen opens the bowl, and the other way around.
  - If a matchup is deleted on another phone after someone on its offense left, its open page shows only the score. Back leads to "Pick sides".

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
