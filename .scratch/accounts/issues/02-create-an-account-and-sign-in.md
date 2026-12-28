# 02: Create an account and sign in

**What to build:** Someone opening Braket creates an account with an email and password, confirms the email, and can then create a group. From then on they stay signed in on that browser. Signing in with the same account elsewhere shows the same groups.

**Blocked by:** 01 (Remove the key)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] Without an account, only the sign-in pages show
- [x] Creating an account asks for an email and a password of at least 8 characters, with fields marked so that phones offer to save and fill the password
- [x] "Check your email" shows the address, and has "Send again" and "Use a different email", which discards the unconfirmed account
- [x] That page moves on by itself once the email is confirmed, even in another browser
- [x] Signing in with an unconfirmed account leads back to "Check your email"
- [x] A wrong email or password, an email already in use and a missing connection each get a clear message
- [x] Once signed in, the app opens and records without signal
- [x] The app no longer signs anyone in anonymously
- [x] The access rules refuse anonymous and unconfirmed accounts
- [x] Session tests cover each sign-in state, and emulator tests cover creating, confirming, signing in and the refusals

## Comments

- After confirming, the sign-in token has to be refreshed before the access rules see it.
- 2026-12-28: Built. Don't publish this alone. Ticket 07 publishes it.
- Firebase deletes an account only within about 5 minutes of signing in to it. After that, "Use a different email" signs out but leaves the unconfirmed account, so that address counts as in use. Deleting it later would mean asking for the password again.
- That phones offer to save the password, and opening without signal in a real browser, are still to be checked on an iPhone, in ticket 07.
