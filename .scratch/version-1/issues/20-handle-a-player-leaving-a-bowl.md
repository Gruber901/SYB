# 20: Handle a player leaving a bowl

**What to build:** When someone has to go, they are taken out of later matchups and the bowl continues. If they were still in as a quarterback, their opponent advances without a win or loss being recorded.

**Blocked by:** 18 (Record drives and decide a matchup)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 93, 94

- [x] A player can be marked as having left the bowl
- [x] They can no longer be picked for offense or defense in later matchups; finished matchups keep their results
- [x] If they are still in as a quarterback, their opponent advances by forfeit, including when the opponent isn't known yet
- [x] A forfeit gives no win, loss or game played
- [x] If both quarterbacks in a match have left, the bowl can still reach a champion
- [x] Group session tests cover leaving before and during a matchup, a future opponent, both leaving, and the leaderboard

## Comments

**2026-12-26: built, not published**

- Checked with both kinds of test, and in a desktop browser at phone size against local emulators: leaving during and before a matchup, a matchup with one other player left and with none, and a champion. Nothing has been tried on a real phone.
- The access rules changed, so publishing must include them. `npm run deploy` does.
- A forfeit isn't stored. The bowl keeps who left, in order, and forfeits follow from that. The spec's data list says so now.
- If both quarterbacks in a match left, whoever left last goes on, and then forfeits the next one. So there is always a champion.
- Someone can't come back after leaving, so the app asks first. The ticket didn't ask for a way back.
- A matchup with a drive keeps its sides when a receiver or defender leaves. Before the first drive, sides that include them must be picked again.
- With few people left, defense or both sides can be empty. The access rules allow that now.
- A deleted result can't be restored if the loser went on by forfeit since and played a later match.
- If two phones without signal mark different people as having left, the second to arrive is refused and its phone says so. That person has to be marked again. Until then their matchup is open, and drives recorded in later ones because of it don't show.

**2026-12-26: published**

- Live at https://sybowl-650fe.web.app, with the new access rules. The published build was checked to be the one built here, and its first page opens, but no bowl was played there. Nothing has been tried on a real phone.
- The service worker didn't register in the desktop app's built-in browser. Its file is served correctly and hasn't changed since ticket 08, so this is probably that browser. Check in ticket 23 that the site still opens without signal.
