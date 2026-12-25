# 13: Set up a team bracket

**What to build:** An organizer creates a single elimination bracket for 3 to 16 teams, from the current teams or built by hand. The order is drawn at random and byes are given automatically.

**Blocked by:** 06 (Team maker)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 55, 56, 57, 58, 59, 60, 61

- [ ] A named bracket can be created with 3 to 16 teams, and other counts are refused with a reason
- [ ] Teams can come from the team maker or be built by hand, and a team can have one player
- [ ] A player can't be on two teams in the same bracket
- [ ] The order is random and can be redrawn or rearranged before the first result
- [ ] The bracket is sized to the next power of two; byes equal that size minus the number of teams and go to the top positions
- [ ] Positions are arranged so that the top two can only meet in the final
- [ ] The bracket shows one round at a time with large match cards
- [ ] Group session tests cover every size from 3 to 16, and bye count and placement
