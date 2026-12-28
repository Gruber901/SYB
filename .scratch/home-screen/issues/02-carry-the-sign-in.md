# 02: Carry the sign-in to the home screen

**What to build:** The "Add to home screen" page and the key, so that the icon opens as the same person.

**Blocked by:** 01 (Test the icon's address on an iPhone), and the owner turning on Email/Password sign-in in the Firebase console

**Status:** ready-for-human

**Spec:** `.scratch/home-screen/spec.md`

- [x] The Group page opens "Add to home screen", which shows the steps for the phone in use
- [x] On an iPhone, that page loads without the manifest, rather than removing it afterwards
- [x] The steps for an iPhone include "View More" between Share and "Add to Home Screen"
- [x] The key is in the address only on that page, and is removed when the app opens with it
- [x] Opening with the key gives the same sign-in ID, every group and the creator's rights
- [x] A key is ignored where this copy already has a group
- [x] The key can be copied, and pasted on the page for people without a group
- [ ] "Reset key" replaces the key, and other copies are signed out
- [x] A wrong or reset key gives a clear message
- [x] Play has the line leading to the page, only in a browser, until dismissed
- [x] Emulator tests cover linking, opening with a key, a wrong key and a reset key
- [x] The version 1 spec's note on iPhone storage is updated

## Comments

- Firebase refuses a password change when the sign-in is old. Sign in again with the saved key first.
- 2026-12-28: Built. Checked against the emulators and in desktop Chromium posing as an iPhone. Email/Password sign-in appears to be on in the live project: a made-up login is refused as wrong, not as turned off. Left for the owner: try it on an iPhone. The emulator replaces the key on a reset but doesn't sign out other copies, so that is to be checked there too.
- 2026-12-28: The Group page button and the Play line show only on phones. In an iPhone's home screen app, the page shows the key without the steps.
- 2026-12-28: Published to the live site.
- 2026-12-28: On the owner's iPhone, the icon opened with their group, but with the browser's bars. The app had moved from `/home-screen` to `/`, outside the address the icon was made from. It now stays there. To be confirmed on the iPhone.
- 2026-12-28: Published the fix for the bars. The owner confirmed on their iPhone that they are gone. Still to check there: that a reset signs out the old icon.
