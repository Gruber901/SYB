# 09: Delete a creator’s account

**What to build:** Someone who created groups can delete their account too, once each of those groups has a new creator.

**Blocked by:** 08 (Delete an account)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] For each group they created, they pick a new creator from its other members
- [x] The new creator can remove members and delete the group
- [x] A group with no other members is deleted, and the warning names it
- [x] Nothing changes until every group is settled and the deletion is confirmed
- [x] The access rules let only the creator pass a group on, and only to a current member
- [x] Tests cover passing on several groups, being the only member, and repeating a deletion that stopped halfway

## Comments

- 2026-12-28: Built, but not published: ticket 10 does that. Tried in a browser against the emulators: picking a new creator, a wrong password, and repeating a deletion that stopped halfway.
- Passing a group on and leaving it are one change, so a group never lacks a creator who is a member.
- If the members changed since the page loaded, nothing is deleted, and the page asks again.
- Known gap: someone who joins a group in the moment its only member is deleting it loses it too. The access rules can't check that a group has no other members.
