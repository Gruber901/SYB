# 05: Account page

**What to build:** A page opened from the Groups page shows whose account this is, and lets that person change their password or sign out.

**Blocked by:** 02 (Create an account and sign in)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] It shows the person's email, which no other member can see
- [x] "Change password" asks for the current password, and refuses a wrong one or a new one under 8 characters
- [x] "Sign out" leads to the sign-in page, where someone else can sign in and see only their own groups
- [x] With unshared changes, signing out warns first that they are shared only if the person signs in here again, then allows it
- [x] Tests cover changing the password, signing out, and signing out with unshared changes

## Comments

- Check that unshared changes really are sent when the same person signs in again. If they aren't, the warning has to say that they are lost.
- 2026-12-28: Built. Unshared changes really are sent when the same person signs in again. Tried in a browser against the emulators, with a page reload and someone else signing in between. An emulator test covers it too, without the reload.
- Firebase ends the person's other sign-ins when the password changes, though it can take up to an hour. Those places then ask to sign in again, which the page says. By Firebase's documentation, not tried here.
- The account page opens only from Groups, so someone who is in no group can't sign out or change their password.
