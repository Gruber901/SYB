# 04: Join by invite link or QR code

**What to build:** A member shares a link or shows a QR code. A friend opens it, types only their name, and is in the group. Changes on either phone then appear on the other without refreshing.

**Blocked by:** 03 (Manage players and groups)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 12, 13, 14, 15, 16, 17, 21, 26

- [x] The invite can be shared as a link and shown as a QR code
- [x] A new friend joins by typing only their name, and a player is created for them
- [x] If the name is already listed, ignoring capital letters and surrounding spaces, the app asks "Is this you?"; "yes" links the existing player
- [x] Answering "no" asks for a different name
- [x] Someone with a new phone can open the invite and choose their name to get back in
- [x] Joining requires the current invite code, checked by the access rules
- [x] Emulator tests cover joining with a correct and a wrong code, refusal of non-members, and a change on one connection appearing on another

## Comments

**2026-12-25: published**

- A link looks like `/join/<group>/<code>`. The code is made the first time any member opens "Invite friends", so groups from before this ticket work too.
- Opening a link saves a "guest" record holding the code. While that code is the current one, the access rules let the guest read the group's name and players, and join. Changing the code ends that access. "Guest" is a new term: neither it nor its record is in the spec's terms or data list.
- Hidden players can be chosen when joining, and stay hidden until a member restores them.
- A creator who gets back in on a new phone is an ordinary member there and can't delete the group, because the creator is recorded by phone.
- Two friends who submit the same new name at the same moment are both added, without the question.
- Checked in a desktop browser at phone size against the local emulators. The phone's share menu, copying the link and scanning the QR code still need a real phone.
- Live at https://sybowl-650fe.web.app. Making an invite for the "Publish check" group from ticket 02, refusing a wrong code, and joining as "Tester 2" were checked there in a desktop browser; the new player appeared on the other connection without refreshing.

**2026-12-25: a second phone couldn't open an invite**

- A real phone that scanned the QR code at 10:20 showed "Your group couldn't be opened". At 10:23 a new sign-in from the development computer's network was refused with `TOO_MANY_ATTEMPTS_TRY_LATER`. Firebase allows 100 new accounts an hour from each IP address, and the scripted live checks had used them up. The phone's own error wasn't seen, so this cause assumes it was on the same network.
- Phones that have signed in before aren't affected. The invite and the access rules weren't at fault.
- The app now has its own message for this limit, which says to use mobile data or wait an hour. Published, and seen in a browser at phone size while the limit was in force.
- Still to check: join from a second phone, on mobile data or once the limit clears.
- Don't run scripted live checks that make new sign-ins. Firebase's console can schedule a temporary increase to the limit.
