# 08: Delete an account

**What to build:** Someone who isn't the creator of any group can delete their account from the account page. Their friends keep every game.

**Blocked by:** 05 (Account page), 06 (Claim only free names)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] It warns that this can't be undone, and asks for the password
- [x] It needs a connection, and all changes shared
- [x] In every group, their membership ends, and their player is hidden and free to claim
- [x] Games and the leaderboard stay as they are
- [x] The Firebase account is deleted last, and trying again after stopping halfway finishes the job
- [x] Afterwards the sign-in page shows, and that email can be used for a new account
- [x] The creator of a group is told that they can't delete their account yet
- [x] The access rules let a member end their own membership, unless they are the group's creator
- [x] Tests cover an ordinary member, a creator being refused, and repeating a deletion that stopped halfway

## Comments

- 2026-12-28: Built, but not published: ticket 10 does that. Tried in a browser against the emulators: a wrong password, a creator being refused, and a member deleting their account.
- The account page now also opens from “Create a group”. Otherwise someone with no groups left, as after a deletion that stopped halfway, couldn’t get to it.
- The invite isn’t reset when someone leaves, since only the creator’s removal is meant to keep them out.
- A membership in a deleted group stays, because the access rules let nobody change a deleted group.
