# 03: Mario Kart

**What to build:** A Mario Kart group, where people tap who raced and who won, and the winner gets a ring.

**Blocked by:** 01 (Choose a type)

**Status:** resolved

**Spec:** `.scratch/group-types/spec.md`

- [x] “Create a group” offers Mario Kart, with the tabs Play, History, Rings and Groups, and its own icon and accent
- [x] Play records a game: tap 2 to 4 racers, then the winner, then Save. The date is today
- [x] The racers stay selected after saving, and start as those in the latest game
- [x] A new player can be added from Play
- [x] A game is an ordinary game record: the winner alone on side A, the others on side B, and no score
- [x] History lists games by day, newest first, with the winner first and marked with a ring
- [x] A game's racers, winner and date can be changed, and it can be deleted and restored
- [x] Rings ranks by rings, then share of games won, and shows rings and games played for each period
- [x] A player's page has their rings, games played and rank, and no starting totals
- [x] The app says “rings”, never “wins”, and nothing mentions sides, teams, scores or ties
- [x] The session and the access rules refuse a new or edited game without exactly one winner and 2 to 4 racers, and refuse teams, brackets and bowls
- [x] Tests cover recording, editing and ranking at the session, and the access rules in the emulator

## Comments

- 2026-12-28: Built, but not published: ticket 04 does that. Tried in a browser at phone size against the emulators: creating the group, adding players from Play, games of 3 and 4, changing the winner, deleting and restoring, Rings for all time and a week, and a player's page.
- With 5 or more players tapped, the page asks for 2 to 4 and doesn't show who can get the ring.
- As in a bowl group, the session refuses starting totals but the access rules don't.
- The emulator test “a creator’s deletion that stopped halfway…” failed most of the time, also without this change. Fixed afterwards, in a commit of its own.
