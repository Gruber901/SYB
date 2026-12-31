# 10: Update the specs and publish the rest

**What to build:** The documents describe the app as it now is, and deleting an account is live.

**Blocked by:** 07 (Publish and try on an iPhone), 09 (Delete a creator’s account)

**Status:** resolved

**Spec:** `.scratch/accounts/spec.md`

- [x] The version 1 spec no longer promises joining without a login, and describes members as accounts
- [x] The home screen spec says that the key was replaced by accounts
- [x] The README covers signing in against the local emulators, including confirming an email there
- [x] All tests pass, and the owner agrees to publish
- [x] The owner deletes a test account on the live site, and its games stay

## Comments

- An agent can do everything except the go-ahead to publish and the live check.
- 2026-12-28: The three documents are updated. The README's steps were checked against the code and the emulator's output, not walked through again in a browser. Nothing is published: that waits for the owner's go-ahead.
- 2026-12-28: Tests, with the uncommitted early loading in `src/session/` included: types pass, 345 of 345 session tests pass, and the emulator tests passed 57 of 57 on the first run. Later runs often failed “a creator’s deletion that stopped halfway…”. Two others failed once each, not looked into: “someone who leaves a bowl is added after those who left before” and “a change refused after reconnecting is undone, and the app says so”. At `4c15143`, 341 of 341 session tests pass, and the emulator tests passed 55 of 55 in two of four runs, with only the deletion test failing in the others. They ran in copies on other ports, since emulators were already running on the usual ones.
- That deletion test fails because of the emulator. It saves the change, then fails while telling a closed listener, and answers with an error. Firebase's code in the app sends the change again, which is refused because the person has already left. On the live site the same could follow only from a lost answer. The app then says to try again, and that finishes the deletion.
- What is live is `f39d480`: the site's code is identical to the build made from it, and the live access rules match it. So ticket 06 isn't live, although ticket 07 was to publish it. Not live yet: 06, 08 and 09, and group types 01 (`f887015`).
- A group made with the version now live has players without `memberId`. After publishing, an account that is in such a group can't be deleted: the access rules refuse it (tried in the emulator). Removing someone's access there is expected to fail too. So the live check needs a group made after publishing, and test accounts that are in no older group.
- Publishing `main` as it is would also put group types live, and the app can't show a group without a type. Publishing `4c15143` from a clean copy has only accounts. The database indexes are the same in all of these.
- 2026-12-28: The owner agreed to publish accounts only. Published `4c15143` from a clean copy, without group types or the uncommitted early loading. All 12 live files and the live access rules match that build, and the live site opens on the sign-in page. Tickets 06, 08 and 09 are now live. The box for tests stays open because of the emulator failures above.
- In the desktop app's built-in browser, the service worker didn't register, though the file is served and hasn't changed since the version before. Opening without signal is still to be checked in a real browser.
- Still open: the owner's live check, with a group made after this publish.
- 2026-12-31: The owner said the live check passed. The failing emulator test was settled in `a1e6996`, which group types ticket 04 records as passing every test (364 session, 58 emulator) and as published on 2026-12-28, with the old groups deleted. They weren't run again for this ticket.
