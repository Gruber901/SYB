# 06: Claim only free names

**What to build:** Someone joining a group can become an existing player only if nobody else has that name. The database enforces it too, so that a name can't be taken over.

**Blocked by:** None (can start immediately)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] Each player record says which member it belongs to, or that it is free, and is saved together with the member record
- [x] Creating a group and joining as a new player claim that player
- [x] "Choose your name" lists only free names
- [x] Typing a taken name asks for a different one, and typing a free one still asks "Is this you?"
- [x] If two people claim a name at once, the second is told that it was just taken
- [x] Removing a member's access frees the name
- [x] The access rules let someone claim only for themselves, only while joining, and only a free name
- [x] Emulator tests cover two people claiming one name, and a refused takeover

## Comments

- Don't publish this alone. Existing groups lack the new field, and aren't carried over. Ticket 07 publishes it.
- 2026-12-28: Built. Tried in a browser against the emulators: typing a taken name, the list of free names, a name taken while “Is this you?” was open, and joining as a free one.
- The access rules now also refuse to delete a player who is a member. Before, only the app checked it.
- Two people who type the same new name at the same moment both join, as two players with one name. The access rules can’t search for names. A member can rename one of them.
- If a member deletes a player while someone is being asked “Is this you?”, that person is told that someone else joined as them, which isn’t so. Rare, and any name then works.
