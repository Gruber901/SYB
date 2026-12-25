# 04: Join by invite link or QR code

**What to build:** A member shares a link or shows a QR code. A friend opens it, types only their name, and is in the group. Changes on either phone then appear on the other without refreshing.

**Blocked by:** 03 (Manage players and groups)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 12, 13, 14, 15, 16, 17, 21, 26

- [ ] The invite can be shared as a link and shown as a QR code
- [ ] A new friend joins by typing only their name, and a player is created for them
- [ ] If the name is already listed, ignoring capital letters and surrounding spaces, the app asks "Is this you?"; "yes" links the existing player
- [ ] Answering "no" asks for a different name
- [ ] Someone with a new phone can open the invite and choose their name to get back in
- [ ] Joining requires the current invite code, checked by the access rules
- [ ] Emulator tests cover joining with a correct and a wrong code, refusal of non-members, and a change on one connection appearing on another
