# 05: Reset invites and remove members

**What to build:** Any member can reset the invite so old links stop working, without affecting people already in. The creator can remove a member's access. Removing someone also resets the invite, so they can't rejoin with the current link. This last rule was agreed when the tickets were approved and is not in the spec.

**Blocked by:** 04 (Join by invite link or QR code)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 18, 19, 20

- [x] Any member can reset the invite; the old link and QR code are then refused
- [x] Existing members keep access after a reset
- [x] Only the creator can remove a member's access; the removed member can no longer read or change the group
- [x] Removing a member resets the invite in the same change, and the creator is told a new link is needed
- [x] Removing a member's access keeps their player and record
- [x] Emulator tests cover the old code, a removed member trying to read, write and rejoin with the old link, and other members being refused creator-only actions

## Comments

**2026-12-25: from ticket 03**

- The group session watches every group a person belongs to, and an error on any one puts the whole app in the failed state. Someone removed from one group must not lose their other groups.

**2026-12-25: from ticket 04**

- The access rules have no update rule for invites or members yet. Resetting needs one for the invite's `code`. A removed member still has a member record, so letting them rejoin with a new link needs an update rule there too.
- Changing the code already ends the access of guests, who have opened the link but not joined. An emulator test covers this by changing the code as the owner; it can use the real reset instead.

**2026-12-25: published**

- Access is removed per player: every phone linked to that player loses it. If a stranger joined under a friend's name, the friend also needs the new link to get back in.
- The creator can also remove other phones that joined under the creator's own name, but never the phone that created the group.
- The access rules refuse a removal unless the invite's code changes in the same save.
- Known gap: if a player is deleted at the moment someone joins as them, that phone keeps access and the app has no button to remove it, because only listed players have a screen.
- Checked in a desktop browser at phone size against the local emulators.
- Live at https://sybowl-650fe.web.app. A reset, the old link being refused, and a removal were checked there between two sign-ins, 7 times out of 7. The test groups were deleted.
- Found while checking, and also in ticket 04's code: when a group's first invite is made, the phone that made it sometimes stays on "Preparing the invite…" until the page is reloaded. The invite is saved, but the phone's watch never confirms it (`watchInvite` waits for `hasPendingWrites` to clear). It happened in 2 of 16 scripted tries whose results were recorded, and once in the browser. A reset waits for the same confirmation, but didn't fail in 8 tries.

**2026-12-25: first invite link fixed and published**

- The phone that saves an invite code now treats it as accepted once the save succeeds, as well as when the watch confirms it. On the live database the first link got stuck in 3 of 40 tries before, and in 0 of 80 after.
- The emulator never showed the fault (0 of 320 tries with the old code), so no automated test covers it.
- Firebase limits new anonymous sign-ins per network. Repeated live checks from new sign-ins reached that limit, so reuse one sign-in for them.
