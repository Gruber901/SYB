# 03: Open an invite through sign-in

**What to build:** Tapping an invite works for everyone. A signed-in member goes straight to the group. Anyone else signs in or creates an account first, and the invite is still there afterwards.

**Blocked by:** 02 (Create an account and sign in)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] Without an account, an invite shows "Sign in to join"
- [x] The invite stays open through signing in, creating an account and confirming the email, including after a reload
- [x] Afterwards a member's group opens, and anyone else is asked for their name in that group
- [x] If the page was closed meanwhile, opening the invite again and signing in works
- [x] An invite that no longer works says so after signing in
- [x] "Not now" leaves the invite
- [x] Session tests cover a member, a newcomer and a refused invite

## Comments

- 2026-12-28: Built. Tried in a browser against the emulators: a newcomer through creating an account, a reload and confirming; a member; a refused invite; and "Not now".
- "Check your email" has no "Not now". The invite can be left on the page after it, or on the sign-in page after "Use a different email".
