# Accounts

**Status:** ready-for-agent

**Builds on:** `docs/specs/version-1.md`. Its terms are used here, except that a **member** is now an account rather than a phone. Where they disagree, this spec wins. It replaces the key in `.scratch/home-screen/spec.md`.

Items marked **(default)** were chosen by Claude rather than by the owner, and are open to change.

## Problem

Each browser gets its own hidden identity. A link opened in a chat app's browser, or the app opened from an iPhone's home screen, treats a member as a stranger. The key fixes only the home screen, and is confusing. Anyone with the invite can also claim any player's name.

## Solution

Everyone has an account with an email and password. After signing in once in a browser or the home screen app, they stay signed in there. An invite link then opens the group if they are a member, or lets them join if they aren't.

Signing in is once for each place, not once ever: a chat app's browser and an iPhone's home screen app can't see Safari's sign-in.

## Signing in

- Without an account, the app shows only the sign-in pages. An account is required to create or join a group.
- An invite link shows "Sign in to join" first, and stays open through signing in, creating an account and confirming the email. The group's name can't be shown before then.
- Creating an account asks for an email and a password of at least 8 characters **(default)**. The fields are marked so that phones offer to save and fill the password.
- A new account must confirm its email before going further. The "Check your email" page shows the address, and has "Send again" and "Use a different email". The second discards the unconfirmed account.
- That page moves on by itself once the email is confirmed, even if the link was opened in another browser. If it was closed meanwhile, the person opens the invite again and signs in.
- "Forgot password" emails a reset link.
- Signing in needs a connection. After that, the app opens and records without signal, as now.

## Joining

- After signing in, the person types their name for that group, as now. Names belong to groups, not accounts.
- Only names without an account can be claimed. One player has at most one account.
- Typing a claimed name asks for a different one. If two people claim a name at once, the second is told that it was just taken.
- When the creator removes a member's access, the name can be claimed again.

## Account page

Opened from the Groups page **(default)**. It shows the person's email, which other members never see, and has:

- **Change password**, which asks for the current one.
- **Sign out.** If some changes haven't been shared, it warns first, then allows it. The warning says they are shared only if the person signs in here again.
- **Delete account**, which needs a connection, the password and all changes shared. It can't be undone.
  - For each group they created, the person first picks another member as the new creator. If they are the only member, the group is deleted.
  - In every group, their player is hidden and no longer has an account. Games and the leaderboard stay as they are. If they come back, they can claim the name, and any member can restore the player.

## Home screen

- "Add to home screen" shows only the steps, and says to sign in once on the new icon.
- The key is removed completely: its page, reset, paste field, address handling and refused page.
- The manifest loads on every page again.

## How it is built

- **Storage:** the interface's `signIn` and key functions become: watch the account, create, sign in, sign out, confirm email, reset password, change password and delete. `savedKeys.ts` goes.
- **Session:** new states for signed out and for an unconfirmed email come before the existing ones. The open invitation is kept through them. Actions that call `storage.signIn()` for the ID use the signed-in account instead.
- **Player record:** gains `memberId`, or null when unclaimed. Someone joining can't read the members, and the access rules can't search them, so this is how both know that a name is taken. It is saved together with the member record on joining, removal and deletion.
- **Access rules:**
  - `signedIn()` also requires a password sign-in with a confirmed email.
  - A guest can set `memberId` only to themselves, only while joining, and only where it is null.
  - A member can end their own membership, except while they are the group's creator.
  - A creator can pass `creatorId` to a current member.
- **Deleting an account** can stop halfway, so every step is safe to repeat. The Firebase account goes last.

It stays on Firebase's free plan, which allows 150 password reset emails a day. Its 5 emailed sign-in links a day are why the app uses passwords.

## Build order

The tickets are in `.scratch/accounts/issues/`. Tickets 01 to 06 are published together in 07, because the live app would be half-changed in between.

1. **Remove the key** first, because it uses the same kind of sign-in as accounts.
2. **Accounts:** create, confirm and sign in (02), invites through sign-in (03), forgotten passwords (04), and the account page with sign out and change password (05).
3. **Claiming** only free names (06), which can be built at any time.
4. **Publish, and try on an iPhone** (07).
5. **Delete an account,** as a member (08) and as a creator (09).
6. **Update the specs and publish the rest** (10).

## Tests

- **Session tests:** each sign-in state, an invite kept through account creation, an invite to a group they are already in, claimed names, signing out with unshared changes, and deleting an account as a creator, as a member and as the only member.
- **Emulator tests:** anonymous and unconfirmed accounts refused, two people claiming one name, taking over a claimed name refused, passing on a group, and an account deletion that is repeated after stopping halfway.

## For the owner

- Existing groups are not carried over. During ticket 07, delete the old data and anonymous accounts in the Firebase console. This can't be undone.
- Turn off anonymous sign-in there at the same time.
- Delete the old home screen icon and add it again.

## Out of scope

- Google, Apple, phone number and emailed-link sign-in.
- Changing an account's email.
- Links to a game or bracket.
- Moving existing groups to an account.

## To confirm

- That an iPhone offers the password saved in Safari in the home screen app.
- That the confirmation email doesn't land in spam. It comes from Firebase's shared address.
