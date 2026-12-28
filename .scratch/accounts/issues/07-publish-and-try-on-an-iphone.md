# 07: Publish and try on an iPhone

**What to build:** Accounts are live, and the owner has checked them on an iPhone.

**Blocked by:** 03 (Open an invite through sign-in), 04 (Reset a forgotten password), 05 (Account page), 06 (Claim only free names)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] All tests pass, and the site and access rules are published together
- [x] The owner deletes the old icon, creates an account and creates a new group
- [x] The confirmation and password reset emails arrive, and not in spam
- [x] An invite opened from a chat app leads through sign-in into the group
- [x] A new icon opens without the browser's bars, asks for one sign-in, and stays signed in
- [x] The iPhone offers the saved password in the home screen app
- [x] The owner turns off anonymous sign-in in the Firebase console
- [x] The owner deletes the old groups and anonymous accounts there, which can't be undone
- [x] The owner sets the password policy in the Firebase console to at least 8 characters, since a reset password is chosen on Firebase’s page

## Comments

- Publishing and deleting each need the owner's go-ahead at the time.
- 2026-12-28: The owner said this ticket is done.
