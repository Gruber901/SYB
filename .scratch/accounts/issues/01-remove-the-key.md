# 01: Remove the key

**What to build:** Take the private key out of the app completely, so that real accounts can use email and password sign-in without clashing with it. "Add to home screen" shows only the steps.

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

**Spec:** `.scratch/accounts/spec.md`

- [x] The key's page, copy, reset, paste field and refused page are gone, along with the code behind them
- [x] A key in the address does nothing
- [x] "Add to home screen" shows the steps on iPhone and Android, and isn't offered inside the home screen app
- [ ] The manifest loads on every page, and the app opened from an iPhone's icon has no browser bars
- [x] Tests for the key are removed, and the rest pass

## Comments

- Don't publish this alone. Ticket 07 publishes it.
- The working copy had uncommitted wording changes to these pages when this was written. Ask the owner before discarding any that are still there.
- An icon keeps the address it was made from, and an iPhone shows the browser's bars on any other. The manifest's fixed starting address should settle this, which ticket 07 checks on a real iPhone.
- 2026-12-28: Built. The manifest loads on every page, but the browser's bars can only be checked on a real iPhone, in ticket 07. Icons made while there was a key need to be deleted and added again.
- Only the iPhone steps say to sign in once, since an installed Android app shares the browser's sign-in.
