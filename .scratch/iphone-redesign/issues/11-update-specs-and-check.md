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
