# iPhone redesign

**Status:** ready-for-agent

**Builds on:** `docs/specs/version-1.md`. Its terms are used here. Where the two disagree, this spec wins. "Changes to the version 1 spec" below lists every such place.

**Mockups:** [Braket iPhone redesign](https://claude.ai/artifact/BvFMpG9tizL69fLSPWN99Q), private to the owner. The decisions they hold are written out here, so the work doesn't depend on opening them.

Items marked **(default)** were chosen by Claude rather than asked for by the owner, and are open to change.

## Problem Statement

The app does everything I need, but it is hard to find my way around. It opens on a list of players, with eight buttons that look much the same under it. To get from one part to another I have to go back to that list each time. "Back" is a large button at the bottom, beside the button I actually want.

On the sideline, the important things are hard to see. On the teams page, buttons take up so much room that some players are pushed off the screen. When I record a game, I see a row of A and B buttons for every player before I can say who won, and Team 1 and Team 2 have turned into Side A and Side B. In a bowl, the matchup we are playing looks no different from the others, and I can't see the whole bracket at once the way I can with March Madness.

I use the app from my iPhone's home screen, and it doesn't look or feel like it was made for that.

## Solution

The app opens on Play: today's teams in two big blocks of color, with "Record game" under them. Four tabs stay at the bottom, so Play, Leaderboard, Brackets and History are always one tap away. Players, invites and group settings are behind the group's name.

Each screen has one main button at the bottom, and Back is always at the top left. Recording a game starts with "Who won?". A bowl puts the matchup being played at the top, with its next drive one tap away. A bracket can also be seen whole, laid out like March Madness, with winners in green and losers in red and crossed out.

Team 1 and Team 2 keep the same name and color everywhere. The colors are bright, the text is large and nearly black, and every screen fits an iPhone with a notch and no browser bars.

## User Stories

### Getting around
1. As a player, I want tabs for Play, Leaderboard, Brackets and History at the bottom, so that I can reach any part of the app in one tap.
2. As a player, I want the tab I'm on to be marked, so that I know where I am.
3. As a player, I want the app to open on Play, so that what we're doing today is the first thing I see.
4. As a player, I want tapping a tab to show that part's first page, so that I can always get back to a place I know.
5. As a player, I want Back at the top left of every page I opened from another, so that I always know how to leave it.
6. As a player, I want Back to say where it goes, so that I'm not surprised.
7. As a recorder, I want the tabs hidden while I record a game or a drive, so that I don't leave halfway by mistake.
8. As a recorder, I want one main button at the bottom of each page, so that the next step is obvious.
9. As a player, I want a button to keep the same name from start to finish, so that "Save game" is followed by "Game saved".
10. As a player, I want less common actions out of the way, so that they don't compete with the main one.

### Play
11. As a player, I want to see today's teams as two large blocks of color, so that I can read them at arm's length.
12. As a player, I want my own name marked, so that I find my team at once.
13. As a player, I want both teams of a usual turnout to fit without scrolling, so that nobody is missed.
14. As an organizer with two teams, I want to tap a player to move them to the other team, so that adjusting takes one tap.
15. As an organizer with three or more teams, I want to tap a player and then a team, so that I choose where they go.
16. As an organizer, I want to reshuffle from Play, so that I can redo a lopsided split.
17. As an organizer, I want "Who's here" on Play, so that I can change who is present or how many teams there are.
18. As an organizer without teams yet, I want Play to show "Who showed up?", so that I can start straight away.
19. As an organizer, I want to tap names in a grid of large buttons, so that marking eight people takes seconds.
20. As an organizer, I want to add someone new while marking who showed up, so that a guest doesn't slow us down.
21. As an organizer, I want to clear everyone at once, so that a different crowd is quick to enter.
22. As a player with a bracket under way, I want to open it from Play, so that I can pick up where we left off.

### Recording a game
23. As a recorder, I want to be asked "Who won?" first, so that the most important answer comes first.
24. As a recorder, I want to tap the winning team's color block, so that I can't mix the teams up.
25. As a recorder, I want the teams to be called Team 1 and Team 2 here too, so that I don't have to translate from Side A and Side B.
26. As a recorder with three or more teams, I want the two that played to keep their own numbers and colors, so that they match what I saw on Play.
27. As a recorder, I want to choose "Tie", so that a level game is recorded properly.
28. As a recorder, I want the score to stay optional, so that saving takes two taps.
29. As a recorder, I want an entered score to set the winner, so that the two can't disagree.
30. As a recorder, I want the date and players shown as one line each, so that I can check them and open them only if they're wrong.
31. As a recorder, I want the main button to tell me what is missing, so that I know why I can't save yet.
32. As a recorder, I want to be told the game was saved, so that I don't record it twice.
33. As a recorder without teams, I want to pick the players for each side, so that I can record a game that didn't use the team maker.
34. As a recorder, I want editing a saved game to look like recording one, so that I only learn it once.

### Leaderboard
35. As a player, I want to choose All time, 1W, 1M or 1Y, so that I can see who is doing well lately without picking dates.
36. As a player, I want to read which dates the choice covers, so that I know what I'm looking at.
37. As a player, I want the leaderboard to remember my choice when I come back from a player, so that I don't lose my place.
38. As a player, I want wins to be the largest number, so that the order makes sense at a glance.
39. As a player, I want my own row highlighted, so that I find myself at once.
40. As a player, I want to tap a row to open that player, so that I can see more about them.
41. As a player, I want to be told when a period has no games, so that an empty page doesn't look broken.

### Brackets and bowls
42. As a player, I want the matchup being played at the top of its round, highlighted, so that I see what's happening now.
43. As a recorder, I want its next step as a button, such as "Record drive 3", so that I can go straight to it.
44. As a player, I want to switch between rounds by name, so that I don't have to step through them.
45. As a player, I want finished matches to take less room, so that those still to play stand out.
46. As a player, I want matches written as "Chris VS Ben", so that they read like a real matchup.
47. As a player, I want to see the whole bracket at once with lines joining the rounds, so that I can follow it like March Madness.
48. As a player, I want winners in green, so that I can follow who went on.
49. As a player, I want losers in red and crossed out, so that I can see who is out even if I can't tell red from green.
50. As a player, I want scores beside the names in the full bracket, so that I can see how close each match was.
51. As a player, I want the matchup being played to stand out in the full bracket, so that I know where we are.
52. As a player, I want matches not yet decided to say whose winner they wait for, so that I can see who I might face.
53. As a player, I want the champion shown at the end of the full bracket, so that the win is remembered.
54. As a player, I want to swipe sideways through the full bracket, so that the names stay large enough to read.
55. As a player, I want to turn my phone sideways, so that more of the bracket fits.
56. As a player, I want the full bracket for team brackets as well as bowls, so that both work the same way.
57. As a recorder, I want to tap a match in the full bracket to open it, so that I can record or correct it from there.
58. As a player, I want byes shown in the full bracket, so that I understand why someone skipped a round.
59. As an organizer, I want "Change order", "Someone has to leave" and "Delete bracket" under "More", so that I don't tap them by mistake.

### Drives
60. As a recorder, I want the score and whose drive it is at the top, so that I can check them before I tap.
61. As a recorder, I want to say touchdown or no touchdown first, and only then who caught it, so that the questions come in the order things happened.
62. As a recorder, I want every touchdown to ask who caught it, with no "No catch" choice, so that the receiver always gets credit.
63. As a recorder, I want to see who is on offense and defense, so that I can tell whether the sides are right.
64. As a recorder, I want earlier drives on one line that opens, so that I can correct one without the list being in the way.
65. As a recorder in a bowl where nobody is left to catch, I want to save a touchdown anyway, so that the bowl can go on.
66. As a player, I want touchdowns recorded without a catch before this change to stay as they are, so that our history is still right.

### History, players and groups
67. As a player, I want past games grouped by day, so that I can find one by when we played.
68. As a player, I want games and finished brackets under separate headings I can switch between, so that neither buries the other.
69. As a recorder, I want to record a game from History, so that I can enter an older one.
70. As a group member, I want "Recently deleted" at the end of History, so that I can find it but it isn't in the way.
71. As a group member, I want to open the group from its name on Play, so that players, invites and settings are together.
72. As a group member, I want "Invite friends" to be the main button there, so that adding a friend is quick.
73. As a group member, I want to switch groups from there, so that I can move between friend circles.
74. As a group member, I want renaming or deleting the group kept apart from everyday actions, so that it isn't done by mistake.
75. As a player, I want the player page, invite, join and new bracket pages to match the rest, so that the app feels like one thing.

### On an iPhone
76. As an iPhone user, I want the app to fill the screen when opened from my home screen, so that it feels like an app.
77. As an iPhone user, I want nothing hidden behind the notch or the home bar, so that I can read and tap everything.
78. As an iPhone user, I want pages to use the room that Safari's bars leave, so that the main button is never cut off in the browser.
79. As an iPhone user, I want the app to look right without signal, letters included, so that it is the same at the field.
80. As someone in bright sun, I want nearly black text on bright colors, so that I can read it.
81. As someone who can't tell some colors apart, I want every color to come with a word, number or mark, so that I don't miss anything.
82. As someone who uses larger text or a screen reader, I want pages to scroll and controls to be named, so that I can still use them.
83. As someone who finds movement on screen uncomfortable, I want the app to respect my phone's Reduce Motion setting.

## Implementation Decisions

### Screens and navigation
- The place someone is in belongs to a tab. The group page's current role as the home screen ends, and its list of players becomes the Group page.
- Tabs show on Play, Leaderboard, Brackets, a bracket, the full bracket and History. They are hidden on pages with something to fill in or save: who showed up, recording or editing a game, a match, a matchup, picking sides, a new bracket, starting totals, and the group's pages. **(default)**
- When Play shows "Who showed up?" because there are no teams, the tabs stay. **(default)**
- Tapping a tab opens its first page, even from deeper in the same tab. Changing tabs doesn't keep the page that was open. The leaderboard's period is kept, as now. **(default)**
- Back is at the top left with the name of the page it opens. The full-width and half-width Back buttons at the bottom are removed.
- A page has at most one main button, at the bottom.
- Main buttons are at least 60 points tall. Other tap targets are at least 44, and those used while playing at least 48.
- Leaving a page with unsaved entries discards them without asking, as now. **(default)**

### Names used in the app
| Now | New |
|---|---|
| New game | Record game |
| Save (a game) | Save game, then "Game saved" |
| Side A, Side B | Team 1, Team 2, or the numbers of the teams that played |
| against (in brackets) | VS |
| No catch | Removed as a choice |

- A saved game keeps only its two sides, not the numbers its teams had. Editing one calls them Team 1 and Team 2. No data changes for this. **(default)**

### Play
- With current teams, it shows them. Without any, it shows "Who showed up?".
- With two teams, tapping a player moves them to the other team at once. With three or more, tapping a player and then a team moves them, as now.
- Two teams fill the width side by side. Three or more continue in rows of two and scroll, and the buttons stay in view. **(default)**
- "Start over" is removed. "Who's here" opens with the current players chosen, and has "Clear all". **(default)**
- The number of teams is chosen on "Who showed up?" only. **(default)**
- If a bracket has no champion yet, a single line above the buttons opens the latest one. **(default)**

### Recording a game
- From Play, both sides are filled in from the teams. With three or more teams, the two that played are chosen first, as now.
- From History, no players are filled in, and the list for picking them is open from the start. **(default)**
- Until the game can be saved, the main button is replaced by what is missing, such as "Tap who won to save".

### Leaderboard periods
- The choices are All time, 1W, 1M and 1Y. The From and To dates are removed.
- The group session works out the period, so that no screen does date math. It takes the chosen period in place of a pair of dates, and gives back the rows and the first date covered.
- A period ends today and starts on the same date one week, month or year earlier, both included. On December 27, 2026 they start on December 20, November 27 and December 27, 2025.
- If that date doesn't exist, the last day of that month is used. One month before March 31 is February 28, or 29 in a leap year. **(default)**
- "Today" is the phone's calendar date, as elsewhere in the app. Games dated later than today count only in All time. **(default)**
- Starting totals still count only in All time, and players with no games in the period still aren't listed.
- Screen readers hear "Past week", "Past month" and "Past year".

### Brackets
- A bracket has two views: rounds, which opens first, and the full bracket. A button beside its name switches between them.
- "Playing now" is the first matchup with a drive but no result. If there is none, nothing is highlighted. In a team bracket, no match is ever "playing now", since only results are recorded. **(default)**
- The full bracket is drawn from the same bracket view the rounds use. Nothing new is stored.
- Rounds are columns from left to right, and each match sits midway between the two that feed it, joined by lines.
- A winner's name is green. A loser's is red with a line through it. The champion is on gold after the final. The matchup being played is on yellow.
- Someone who went on by forfeit is green, and whoever left is red and crossed out, with "Left" in place of a score. **(default)**
- A bye shows the team that has it and "Bye". **(default)**
- Names that don't fit are shortened with "…". They are complete for screen readers and on the match's page. **(default)**
- It scrolls sideways, and down when there are more than eight teams. It opens at the round being played. **(default)**
- Sideways, the full bracket hides the tabs and keeps Back. Every other page works sideways but isn't rearranged for it. **(default)**
- Seeds and logos are left out: the draw is random and players have no logos.
- Teams in a team bracket don't get team colors, so that these can't be confused with green, red and yellow. **(default)**

### Drives
- A touchdown must name who caught it while anyone on offense is still in the bowl. The group session refuses one without a catch, both when recording and when correcting. The type of a drive's result still allows a missing catcher, for the next case.
- If nobody is left on offense, a touchdown is saved without a catcher and the question isn't asked. That is so when everyone but the two quarterbacks has left, and when everyone on offense left after the first drive, since the sides then stay as they were.
- Correcting an earlier drive still offers everyone who was on offense, since someone who has left may have caught it. An answer is required only while one of them is still in the bowl.
- Touchdowns recorded earlier without a catch are kept, counted for the quarterback, and shown as "Touchdown, no catch". Correcting one that stays a touchdown requires choosing who caught it.
- The access rules keep accepting a touchdown without a catch. They have to for the case above, and a phone with an older copy of the app may still send one. No stored data is changed.
- "Who caught it?" appears under the touchdown choice, and choices already on screen don't move.

### Look
| Color | Use |
|---|---|
| Near-black `#1D1D1D` | Text, main buttons, chosen options |
| White `#FFFFFF` | Page background, text on near-black |
| Blue `#008DCB` | Team 1 |
| Orange `#F47D4A` | Team 2 |
| Yellow `#FFEC53` | Being played now, and the current tab |
| Cyan `#00CFFA` | Your row on the leaderboard, and Team 3 |
| Gold `#FFCE38` | The champion, and Team 4 |
| Green `#0B7D2B` | Winners in the full bracket |
| Red `#C8102E` | Losers in the full bracket |
| Grey `#555555` | Secondary text and outlines |
| Light grey `#C6C6C6` | Lines between rows |
| Pale grey `#E6E6E6` | Behind what is missing, in place of the main button |

- Text on blue, orange, yellow, cyan and gold is always near-black. White is too faint on all five.
- Errors and delete buttons keep the present dark red.
- After Team 4 the colors repeat, and the large number tells teams apart. Using cyan and gold for Teams 3 and 4 is a **(default)**.
- The colors are fixed. There is no dark version, since the app is made for sunlight. **(default)**
- The typeface is Archivo: extra wide and heavy for titles and large numbers, regular width for everything else. Body text is at least 16 points, and nothing is under 13.
- Text fields keep text of at least 16 points, so that iPhones don't zoom in on them.
- The typeface is served from the app's own site, not from Google. The offline copy saves only the files that the page itself names, so the font files must be among those.

### iPhone home screen
- Pages extend under the notch and home bar, and content and buttons are kept clear of both, upright and sideways.
- Page height follows the space actually visible, so that Safari's bars never cover the main button.
- The status bar stays dark on white.
- The same layout is used on Android and in desktop browsers, in a centered column as now. The full bracket may use the whole width. **(default)**

### Changes to the version 1 spec
Update that spec as part of this work:
- Stories 50 and 52, and the date range rule: 1W, 1M and 1Y replace a date range.
- Story 85: "No catch" is removed.
- "Brackets show one round at a time with large match cards, not a wide diagram" becomes both.
- "Tap targets are at least 48 points tall" becomes the sizes above.
- Ticket 23 (try it on real phones) should wait for this work, since it checks the screens this replaces. Its line about 56-point targets is out of date.

## Testing Decisions

- A good test performs actions a user could take and checks what a user would see. It doesn't check internal functions, stored records or how a screen is built.
- **One seam: the group session**, with in-memory storage and fixed dates, randomness and IDs. The owner confirmed this. No screen tests are added.
- The existing tests for leaderboard date ranges and for recording and correcting drives are the pattern to follow. Those that use a date range or a touchdown without a catch need changing to match.

Tests to add or change:
- **Periods:** games on the first day of each period and the day before it, games today and later than today, month ends and leap years, starting totals left out, players without games left out, an empty period, and a new day starting while the app is open.
- **Drives:** a touchdown without a catcher is refused when recording and when correcting, a catcher must be on offense, a touchdown without a catcher is accepted when nobody is on offense, and touchdown totals.
- **Earlier drives:** one stored without a catch still shows and still counts. This one is set up directly in storage, since the app can no longer make it.

The emulator tests stay as they are, because the access rules don't change. Run them once to confirm that.

### Checked by hand
In a browser at 390 × 844 and 375 × 667, upright and sideways:
- Every page fits, with nothing cut off or covered, for 2, 3 and 6 teams.
- The full bracket with 3, 4, 8, 11 and 16 teams, including byes, a forfeit, long names and a champion.
- Every page can be left with Back, and every tab reached from every page that shows tabs.
- Each main task from start to finish: make teams and record a game, run a bowl matchup, correct a drive, invite a friend.

On a real iPhone, by the owner: opened from the home screen, without signal, one-handed and in bright sun. Blue is the color to check first, since its contrast with the text is the lowest.

## Out of Scope

- Choosing exact dates on the leaderboard.
- Recording a touchdown the quarterback ran in as anything but a catch.
- Seeds, logos, player photos and team names chosen by the group.
- Dark mode, or choosing colors.
- Swiping between tabs, and new animations.
- A separate layout for iPads or computers.
- App Store and Google Play versions.
- Changes to what is stored, to the access rules, or to how sharing and offline use work.

## Further Notes

- **What the owner gives up:** exact dates on the leaderboard, and credit for a quarterback who runs the ball in. Both were pointed out when the mockups changed, and no objection was made.
- **Not in the mockups:** three or more teams, creating or joining a group, inviting, setting up a bracket, picking sides, the player page, starting totals and Recently deleted. They follow the rules here.
- **Back at the top left** is where iPhone users expect it, but it is harder to reach one-handed. It is the first thing to ask about when trying the app outdoors.
- **Order of work that keeps the app usable throughout:** look and iPhone fit, then tabs and Back, then Play and recording a game, then leaderboard periods, then drives, then rounds and the full bracket, then the remaining pages.
- **Publishing:** nothing goes to the live site until the owner says so.
