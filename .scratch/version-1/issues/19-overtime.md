# 19: Overtime

**What to build:** A matchup level after regulation goes to overtime: one try each from the 10-yard line, repeated until only one quarterback scores.

**Blocked by:** 18 (Record drives and decide a matchup)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 89

- [ ] A matchup level after two drives each goes to overtime
- [ ] Each round is one try each, and the app shows whose try is next and that it starts from the 10-yard line
- [ ] Overtime ends only after a complete round in which exactly one quarterback scores
- [ ] Overtime tries record touchdowns and catches in the same way as drives and are marked as overtime
- [ ] The winner advances and the leaderboard updates as for a regulation win
- [ ] Group session tests cover one round, several rounds, both scoring and neither scoring
