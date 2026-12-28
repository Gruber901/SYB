# 04: Reset a forgotten password

**What to build:** Someone who forgot their password taps "Forgot password", gets a link by email, chooses a new password and signs in with it.

**Blocked by:** 02 (Create an account and sign in)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] "Forgot password" is on the sign-in page, and starts with any email already typed
- [x] The page says to check the inbox, without revealing whether that email has an account
- [x] A missing connection gets a clear message
- [x] An invite that was open stays open
- [x] An emulator test covers signing in with the new password, and the old one being refused

## Comments

- 2026-12-28: Built. Tried in a browser against the emulators, with an invite open: the link was sent, the password replaced, and signing in with it went on to the invite.
- The new password is chosen on Firebase's own page. The app's minimum of 8 characters applies there only if the password policy in the Firebase console says so. Without one, Firebase asks for 6. To set in ticket 07.
- The emulator doesn't check the form of an address when resetting, so the message for a mistyped one is untested there.
