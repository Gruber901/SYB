# 01: Choose a type, with Basic and Bowl apart

**What to build:** Whoever creates a group picks Basic or Steve Young Bowl, and the group then has only the tabs and pages of that type.

**Blocked by:** `.scratch/accounts` 09 (Delete a creator’s account), since both change the same files

**Status:** resolved

**Spec:** `.scratch/group-types/spec.md`

- [x] “Create a group” has a card for each type, none chosen in advance, and says that the type can't change
- [x] The group record has a required `type`, and the access rules refuse an unknown one or a change to it
- [x] One list holds each type's name, description, icon, accent and tabs, and a type without an entry doesn't compile
- [x] The type's icon and accent show in the groups list, on the group's page, at the top of each tab and on the page for joining
- [x] Basic is as the app was, without bowls: no choice of kind on a new bracket, and no touchdowns on player pages
- [x] A Steve Young Bowl group has the tabs Bowl, History, Leaders and Groups. Leaders shows today's leaderboard, without ties, until ticket 02
- [x] Bowl opens the bowl being played, starts one when there is none, and lists them if there are several
- [x] The page offers no second bowl while one is unfinished
- [x] History lists finished bowls with their champion, and its Recently deleted has bowls and matchup results
- [x] A Steve Young Bowl group has no team maker, casual games, team brackets or starting totals
- [x] The session and the access rules refuse bowls outside a bowl group, and teams, casual games and team brackets outside a Basic one
- [x] Tests cover both types at the session, and the access rules in the emulator

## Comments

- 2026-12-28: Built, but not published: ticket 04 does that. Tried in a browser at phone size against the emulators: creating both types, a bowl from start to champion, deleting and restoring a bowl and a result, two open bowls, and the page for joining.
- A finished bowl stays on the Bowl tab with its champion until “Next bowl” or the tab is tapped.
- The new bowl page no longer starts with the current teams’ players chosen, since a bowl group has no teams.
- The session also refuses starting totals in a bowl group. The access rules don't.
- For ticket 04: a phone that still has an old group saved, without a type, may fail to show it. Check opening the app on such a phone when publishing.
- The emulator test “a creator’s deletion that stopped halfway…” fails intermittently. It did before this change too.
