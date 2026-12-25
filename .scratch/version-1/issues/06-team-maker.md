# 06: Team maker

**What to build:** An organizer taps who showed up, chooses how many teams, and gets a random even split. They can reshuffle or move players by hand. The result is the group's current teams, which every member sees.

**Blocked by:** 03 (Manage players and groups)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 27, 28, 29, 30, 31, 32, 33, 34

- [ ] Attendance is chosen by tapping, and a new player can be added from the same list
- [ ] Hidden players are not in the attendance list
- [ ] 2 or more teams can be chosen, and every team gets at least one player
- [ ] Sizes differ by at most one, and which teams get the extras is random
- [ ] One tap reshuffles and discards moves made by hand
- [ ] Tapping a player and then a team moves them, and uneven teams are allowed
- [ ] The current teams are stored once per group and appear live to other members
- [ ] Group session tests cover even and odd counts, 2 or more teams, nobody lost or duplicated, reshuffling and moving by hand
