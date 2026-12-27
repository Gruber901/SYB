# 02: Carry the sign-in to the home screen

**What to build:** The "Add to home screen" page and the key, so that the icon opens as the same person.

**Blocked by:** 01 (Test the icon's address on an iPhone), and the owner turning on Email/Password sign-in in the Firebase console

**Status:** ready-for-agent

**Spec:** `.scratch/home-screen/spec.md`

- [ ] The Group page opens "Add to home screen", which shows the steps for the phone in use
- [ ] The key is in the address only on that page, and is removed when the app opens with it
- [ ] Opening with the key gives the same sign-in ID, every group and the creator's rights
- [ ] A key is ignored where this copy already has a group
- [ ] The key can be copied, and pasted on the page for people without a group
- [ ] "Reset key" replaces the key, and other copies are signed out
- [ ] A wrong or reset key gives a clear message
- [ ] Play has the line leading to the page, only in a browser, until dismissed
- [ ] Emulator tests cover linking, opening with a key, a wrong key and a reset key
- [ ] The version 1 spec's note on iPhone storage is updated

## Comments

- Firebase refuses a password change when the sign-in is old. Sign in again with the saved key first.
