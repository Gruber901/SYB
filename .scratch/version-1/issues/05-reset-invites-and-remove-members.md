# 05: Reset invites and remove members

**What to build:** Any member can reset the invite so old links stop working, without affecting people already in. The creator can remove a member's access. Removing someone also resets the invite, so they can't rejoin with the current link. This last rule was agreed when the tickets were approved and is not in the spec.

**Blocked by:** 04 (Join by invite link or QR code)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 18, 19, 20

- [ ] Any member can reset the invite; the old link and QR code are then refused
- [ ] Existing members keep access after a reset
- [ ] Only the creator can remove a member's access; the removed member can no longer read or change the group
- [ ] Removing a member resets the invite in the same change, and the creator is told a new link is needed
- [ ] Removing a member's access keeps their player and record
- [ ] Emulator tests cover the old code, a removed member trying to read, write and rejoin with the old link, and other members being refused creator-only actions

## Comments

**2026-12-25: from ticket 03**

- The group session watches every group a person belongs to, and an error on any one puts the whole app in the failed state. Someone removed from one group must not lose their other groups.

**2026-12-25: from ticket 04**

- The access rules have no update rule for invites or members yet. Resetting needs one for the invite's `code`. A removed member still has a member record, so letting them rejoin with a new link needs an update rule there too.
- Changing the code already ends the access of guests, who have opened the link but not joined. An emulator test covers this by changing the code as the owner; it can use the real reset instead.
