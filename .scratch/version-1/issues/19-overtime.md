# 19: Overtime

**What to build:** A matchup level after regulation goes to overtime: one try each from the 10-yard line, repeated until only one quarterback scores.

**Blocked by:** 18 (Record drives and decide a matchup)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 89

- [x] A matchup level after two drives each goes to overtime
- [x] Each round is one try each, and the app shows whose try is next and that it starts from the 10-yard line
- [x] Overtime ends only after a complete round in which exactly one quarterback scores
- [x] Overtime tries record touchdowns and catches in the same way as drives and are marked as overtime
- [x] The winner advances and the leaderboard updates as for a regulation win
- [x] Group session tests cover one round, several rounds, both scoring and neither scoring

## Comments

**2026-12-25: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against local emulators: a level matchup, a round where both score, and a win in round two. Nothing has been tried on a real phone.
- Publish it together with ticket 18. The access rules changed, so publishing must include them. `npm run deploy` does.
- An overtime try is a drive, from the fifth on. Its round follows from its order, so nothing extra is stored. The spec says so.
- Tries keep alternating, so whoever had the first drive goes first in every round. The spec didn't say, so this is marked there as a default.
- The score of a matchup won in overtime includes its overtime touchdowns.
- If two phones without signal disagree and a drive turns out to settle the matchup, any tries recorded after it no longer count. They are cleared when the result is deleted.
- The access rules no longer limit how many drives a matchup has. They still make drives alternate, with none missing.

**2026-12-25: published**

- Live at https://sybowl-650fe.web.app together with ticket 18, with the new access rules. The published build was checked to be the one built here, and its first page opens, but no bowl was played there. Nothing has been tried on a real phone.
