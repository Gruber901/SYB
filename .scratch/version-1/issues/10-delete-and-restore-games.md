# 10: Delete and restore games

**What to build:** A wrong game can be deleted so that it stops counting, and an accidental delete can be undone from Recently deleted. Deleted brackets are added to that list in ticket 16.

**Blocked by:** 07 (Record and edit a game)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 43, 44, 99

- [x] A game can be deleted and leaves History
- [x] Recently deleted lists deleted games, and any member can restore one
- [x] A restored game returns to History with its date, sides and result unchanged
- [x] A player whose only games are deleted still can't be deleted outright, so a restore never points to a missing player
- [x] Group session tests cover deleting and restoring

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators. Nothing has been tried on a real phone.
- "Delete game" is at the end of the Edit game page, and asks once more before deleting. "Recently deleted" is a button in History, shown only when there is something in it. It also says who deleted each game.
- Deleting and restoring work without signal. If two phones delete the same game, neither is told that something went wrong.
- An edit made without signal is refused if the game was deleted before the edit arrived, and that person is told. Restoring the game brings it back without that edit.
- If another phone deletes a game while it is being edited, the edit closes and History is shown, without saying why.
- The access rules changed, so publishing must include them. `npm run deploy` does.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app, with the new access rules. Deleting a game, restoring it and reloading were checked there from one sign-in, and the test group was deleted. Opening without signal wasn't checked: the service worker is unchanged and is served, but the browser used couldn't register it.

**2026-12-25: swipe to delete and slimmer screens, built, not published**

- Asked for by the owner. Swiping a game left in History uncovers "Delete", which deletes it without asking again. "Delete game" on the Edit game page still asks.
- Buttons, fields, rows and text are smaller on every screen. Tap targets are now at least 48 points tall instead of 56, and the spec says so.
- Checked in a desktop browser at phone size, sliding the row by scrolling. A finger swipe on a real phone hasn't been tried.

**2026-12-25: swipe to delete and slimmer screens published**

- Live at https://sybowl-650fe.web.app. Uncovering "Delete" and deleting a game were checked there in a desktop browser at phone size, and the test group was deleted. A finger swipe on a real phone still hasn't been tried.

**2026-12-25: round delete button, built, not published**

- The owner swiped a game open on an iPhone, and asked for a red circle with a white trash can and a gap before it, in place of the red "Delete" block. Checked in a desktop browser at phone size.

**2026-12-25: round delete button published**

- Live at https://sybowl-650fe.web.app. Only that the site serves the new build was checked there; the button itself was tried locally.

**2026-12-25: resolved**

- Resolved by the owner, who confirmed that the swipe and the round delete button look right on their iPhone. Restoring a game, two phones at once and working without signal weren't reported from a real phone, so ticket 23 should cover them.
