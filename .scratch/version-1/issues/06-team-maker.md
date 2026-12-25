# 06: Team maker

**What to build:** An organizer taps who showed up, chooses how many teams, and gets a random even split. They can reshuffle or move players by hand. The result is the group's current teams, which every member sees.

**Blocked by:** 03 (Manage players and groups)

**Status:** resolved

**Spec:** `docs/specs/version-1.md`, user stories 27, 28, 29, 30, 31, 32, 33, 34

- [x] Attendance is chosen by tapping, and a new player can be added from the same list
- [x] Hidden players are not in the attendance list
- [x] 2 or more teams can be chosen, and every team gets at least one player
- [x] Sizes differ by at most one, and which teams get the extras is random
- [x] One tap reshuffles and discards moves made by hand
- [x] Tapping a player and then a team moves them, and uneven teams are allowed
- [x] The current teams are stored once per group and appear live to other members
- [x] Group session tests cover even and odd counts, 2 or more teams, nobody lost or duplicated, reshuffling and moving by hand

## Comments

**2026-12-25: published**

- Checked with both kinds of test, and in a desktop browser at phone size against the local emulators.
- Choosing who's here again starts with everyone on the current teams ticked, and the same number of teams. Nothing clears this, so at the next meetup people who aren't there must be unticked.
- Moving players by hand can leave a team empty. Only making teams and reshuffling give every team a player.
- A player who is hidden or deleted leaves the current teams.
- The teams are saved as a whole. If two people move players at the same moment, the last move to reach the database wins and the other is undone.
- The access rules check who may change the teams and that there are at least 2, but not that everyone listed is a player on one team only. The group session checks that.
- "Teams" is now the main button on the group's screen, in place of "Invite friends".
- Live at https://sybowl-650fe.web.app. Adding players from the attendance list, making teams, moving a player, reshuffling and reloading were checked there from one sign-in. The test group was deleted. Two phones at once were checked only by the automated tests, and nothing has been tried on a real phone.

**2026-12-25: team size on the Teams page, published**

- Asked for by the owner after publishing. − and + on the Teams page split the same people again into fewer or more teams, which discards moves made by hand, like reshuffling. The sizes are shown between them.
- "Start over" opens "Who showed up?" with nobody ticked. The current teams stay until new ones are made. "Who's here" still starts with the people on the current teams ticked.
- Live at https://sybowl-650fe.web.app. Fewer and more teams, "Start over" and going back to the kept teams were checked there from one sign-in, and the test group was deleted.

**2026-12-25: resolved**

- Approved by the owner after it was published. No result from a real phone was recorded, so ticket 23 should cover it.
