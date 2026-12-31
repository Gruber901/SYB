# Braket version 1

Status: draft, waiting for approval. Intended label once a tracker exists: `ready-for-agent`.

"Braket" is the project folder's name, used here as a working title.

Items marked **(default)** were chosen by Claude rather than by the project owner, and are open to change.

**Replaced in part:** a group now has one type, chosen when it is created and never changed: Basic, Steve Young Bowl or Mario Kart. `.scratch/group-types/spec.md` says what each one shows and does, and wins where the two disagree.

## Terms

| Term | Meaning |
|---|---|
| **Group** | A set of friends who share players, games, brackets and one leaderboard. |
| **Player** | A named person in a group who can be put on teams. A player may or may not belong to a member. |
| **Account** | An email and password that a person signs in with. Other people never see the email. |
| **Member** | An account that has joined a group, linked to one player. |
| **Creator** | The member who created the group, or whom its creator passed it on to when deleting their account. |
| **Current teams** | The group's live, shared result of the team maker. |
| **Game** | One contest between exactly two sides. |
| **Team bracket** | A single elimination bracket between teams of players. |
| **Steve Young Bowl** | A single elimination bracket between quarterbacks, played with drives. Also "bowl". |
| **Match** | One position in a bracket, identified by round and slot. Playing it creates a game. |
| **Matchup** | A match in a Steve Young Bowl. |
| **Captain** | The quarterback chosen at random to pick the offense for a matchup. |
| **Drive** | One quarterback's turn on offense in a matchup. |
| **Overtime** | Rounds of one try each that follow a matchup level after two drives each. A try is a drive from the 10-yard line. |
| **Starting totals** | Wins, losses and ties a player brings from before the app. |

## Problem Statement

My friends and I play casual games such as pickup football, and we track who won in a shared note. The note doesn't make teams, run brackets or work out anyone's record. It is slow to update on the sideline, and it can't handle Steve Young Bowl, our own quarterback competition, where sides are reshuffled for every matchup. Everyone should see the same results on their own phone as they happen, and adding a friend should take seconds.

## Solution

A phone-first web app that opens from a link, with nothing to install. Everyone has an account with an email and password, and stays signed in on that browser. A friend opens an invite, signs in or creates an account, types their name and is in the group. From then on, everyone in the group sees teams, scores, drives, brackets and the leaderboard update live, and anyone can record results.

The app splits whoever showed up into random teams, records a game in a few taps, runs single elimination brackets and Steve Young Bowls, and calculates a long-term leaderboard from the recorded games. It works one-handed in sunlight and keeps recording through weak signal.

## User Stories

### Groups and players
1. As a player, I want to create a group with a name, so that my friends' results are kept together.
2. As a player, I want to belong to several groups, so that different friend circles or sports have separate leaderboards.
3. As a returning player, I want the app to open my last group, so that I can start immediately.
4. As a group member, I want to rename a group, so that I can fix or update its name.
5. As a group member, I want to add players by name, so that people without the app can still be on teams and the leaderboard.
6. As a group member, I want to rename a player, so that I can fix a typo without losing their record.
7. As a group member, I want to hide a player who no longer comes, so that the attendance list stays short.
8. As a group member, I want a hidden player's games and leaderboard row to stay, so that history is still correct.
9. As a group member, I want to restore a hidden player, so that they can pick up where they left off.
10. As a group member, I want a player with no games to be deleted outright, so that mistakes leave no clutter.
11. As the creator, I want to delete a group after a warning, so that I can remove one we no longer use.

### Inviting and live updates
12. As a group member, I want to share an invite link, so that I can add friends through any chat app.
13. As a group member, I want to show a QR code, so that people beside me can join by pointing their camera at it.
14. As an invited friend, I want the invite to stay open while I sign in or create an account, and then to type only my name, so that joining is quick and needs no install.
15. As an invited friend whose name is already listed, I want to be asked "Is this you?", so that I keep my existing record. A name that someone else has joined as can't be taken.
16. As an invited friend who shares a name with someone else, I want to say "no" and be asked for a different name, so that our records don't mix.
17. As a member with a new phone, I want to sign in with my account, so that all my groups are there.
18. As a group member, I want to reset the invite link, so that an old link stops working if it spreads too far.
19. As an existing member, I want to stay in the group after the link is reset, so that a reset doesn't lock me out.
20. As the creator, I want to remove a member's access, so that an unwanted person can no longer see or change the group.
21. As a member, I want changes made on other phones to appear without refreshing, so that everyone sees the same thing.
22. As a member with weak signal, I want to keep recording, so that a bad connection doesn't stop the game.
23. As a member with weak signal, I want to see that my changes haven't been shared yet, so that I know why others can't see them.
24. As a member, I want changes made without signal to be shared when I reconnect, so that I don't enter them twice.
25. As a member, I want to see who last changed a game, so that we can sort out disagreements.
26. As someone outside the group, I want to be refused access to its data, so that the group stays private.

### Team maker
27. As an organizer on the sideline, I want to tap who showed up, so that only people present are put on teams.
28. As an organizer, I want to add a new player from the attendance list, so that a surprise guest doesn't slow us down.
29. As an organizer, I want to choose 2 or more teams, so that we can split a large turnout.
30. As an organizer, I want a random split with team sizes that differ by at most one, so that teams are fair with an odd number of people.
31. As an organizer, I want to reshuffle with one tap, so that we can redo a lopsided split.
32. As an organizer, I want to move a player by tapping them and then a team, so that I can adjust by hand.
33. As an organizer, I want to make teams uneven by hand, so that the app doesn't block an agreed handicap.
34. As a player, I want to see the current teams on my own phone, so that I know which side I'm on.
35. As an organizer, I want teams to stay after a game, so that a rematch takes very few taps.

### Recording games
36. As a recorder, I want to go from the teams to a new game with both sides filled in, so that recording is quick.
37. As a recorder with 3 or more teams, I want to pick which two played, so that people who sat out get no result.
38. As a recorder, I want to record a game by picking players directly, so that I can enter one that didn't use the team maker.
39. As a recorder, I want to tap the winner or "Tie" and save without a score, so that recording takes seconds.
40. As a recorder, I want an entered score to set the winner, so that the two can't disagree.
41. As a recorder, I want the date to default to today and be changeable, so that I can enter older games.
42. As a recorder, I want to edit any part of a saved game, so that I can fix a mistake.
43. As a recorder, I want to delete a game, so that a wrong entry stops counting.
44. As a group member, I want to restore a deleted game, so that an accidental delete isn't permanent.

### Leaderboard
45. As a player, I want to see wins, losses, ties, win percentage and games played for everyone, so that I can compare records.
46. As a player, I want the order to be by most wins, so that showing up and winning is rewarded.
47. As a player, I want equal wins to be ordered by win percentage, so that the better record is higher.
48. As a player with the same wins and win percentage as someone else, I want to share their rank, so that neither of us is placed above the other arbitrarily.
49. As a player, I want a tie to count as half a win in win percentage, so that ties are treated fairly.
50. As a player, I want to choose all time, or the past week, month or year (1W, 1M, 1Y), so that I can see who is doing well lately.
51. As a group member, I want to enter each player's starting totals, so that results from our old note aren't lost.
52. As a player, I want starting totals to count only in "All time", so that a shorter period shows only dated games.
53. As a player, I want the leaderboard to update when a game is edited, deleted or restored, so that it is always right.
54. As a player, I want to open someone's player page, so that I can see their record and touchdown totals.

### Team brackets
55. As an organizer, I want to create a bracket for 3 to 16 teams, so that we can run a tournament with any turnout.
56. As an organizer, I want to bring in teams from the team maker or build them by hand, so that setup suits the day.
57. As an organizer, I want a team to be able to have one player, so that I can run 1v1 brackets.
58. As an organizer, I want the app to stop a player being on two teams in one bracket, so that no one can face themselves.
59. As an organizer, I want the order drawn at random, so that nobody argues about it.
60. As an organizer, I want to redraw or reorder before the first result, so that I can make adjustments.
61. As an organizer, I want byes given automatically to the top spots, so that any team count works.
62. As a recorder, I want to tap the winner to advance them, so that running the bracket is effortless.
63. As a recorder, I want to add a score to a bracket match, so that the history is more complete.
64. As a recorder who enters a level score, I want to be asked who won, so that someone always advances.
65. As a player, I want each bracket match to count on the leaderboard, so that tournaments matter.
66. As a player, I don't want a bye to count as a win or a game played, so that records reflect games actually played.
67. As a recorder, I want to change an earlier result, so that a mis-tap doesn't ruin the bracket.
68. As a recorder changing who advanced, I want to be told which later matches will be cleared, so that I can decide before losing results.
69. As a player in an unrelated part of the bracket, I want my result to stay when someone else's is corrected, so that I don't have to replay.
70. As a group member, I want to leave a bracket and return to it another day, so that we don't have to finish at once.
71. As a group member, I want to delete a bracket after being told how many games go with it, so that a test bracket doesn't affect the leaderboard.

### Steve Young Bowl
72. As an organizer, I want to choose Steve Young Bowl when starting a bracket, so that our game has its own rules.
73. As a player who showed up, I want to be entered as a quarterback, so that everyone competes.
74. As an organizer, I want a bowl to work with 4 to 16 people, so that we can play with the turnout we have.
75. As a quarterback, I want a captain chosen at random from the two of us, so that choosing sides is fair.
76. As a captain, I want to have my offense tapped in from everyone else present, so that I can pick my receivers.
77. As a recorder, I want everyone not picked to go to defense automatically, so that I only enter one side.
78. As a player already knocked out as a quarterback, I want to stay available for offense and defense, so that I keep playing.
79. As a player in an odd-numbered group, I want the offense to have the extra receiver, so that one receiver can rotate out each play and sides stay even.
80. As a recorder, I want a reminder that a receiver sits out each play, so that nobody forgets the rotation.
81. As a recorder, I want to see whose drive is next, so that I don't have to keep track.
82. As a recorder, I want to swap which quarterback goes first before the first drive, so that the app matches the field.
83. As a recorder, I want to record a drive as a touchdown or no touchdown, so that I can keep up with play.
84. As a receiver, I want a touchdown to record that I caught it, so that I get credit.
85. As a recorder, I want every touchdown to ask who caught it, so that the receiver always gets credit.
86. As a player, I want the same offense and defense to stay in place for the whole matchup, so that both quarterbacks have the same receivers.
87. As a recorder, I want the app to declare the winner after two drives each, so that nobody has to count.
88. As a recorder, I want to end early when the quarterback with a drive left can't catch up, so that we can move on.
89. As a quarterback in a level matchup, I want overtime of one try each from the 10-yard line, repeated until only one scores, so that there is always a fair winner.
90. As a quarterback, I want the matchup to count as a win or loss on the regular leaderboard, so that bowls matter.
91. As a receiver or defender, I don't want a win, loss or game played from a matchup, so that my record isn't affected by a game I couldn't win.
92. As a player, I want long-term totals for touchdowns as quarterback and touchdowns caught, so that I can compare over time.
93. As a player who must leave, I want to be taken out of later matchups, so that the bowl can continue.
94. As a quarterback whose opponent has left, I want to advance without a win or loss being recorded, so that the leaderboard shows only games played.
95. As a recorder, I want to correct a drive, so that the score and winner are right.
96. As a recorder whose correction changes who advanced, I want the same warning as in a team bracket, so that later matchups aren't cleared by surprise.

### History and usability
97. As a player, I want to see past games newest first, so that I can look up what happened.
98. As a player, I want to see finished brackets and bowls with their champion and every result, so that wins are remembered.
99. As a group member, I want to see recently deleted games and brackets, so that I can restore them.
100. As someone on the sideline, I want large buttons near the bottom of the screen, so that I can use one hand.
101. As someone in bright sun, I want high contrast and large text, so that I can read the screen.
102. As a regular user, I want to add the app to my home screen, so that it opens like an app.

## Implementation Decisions

### Platform
- Expo SDK 58, React Native and TypeScript, delivered as a website for iPhone and Android browsers. Using Expo keeps an installed version possible later.
- The site can be added to the home screen, and a cached copy can open without signal after a first visit.
- Firebase provides the shared database (Firestore), email and password sign-in and website hosting, all on the no-payment-card plan. Paid features such as server functions are not used.
- Free-plan limits confirmed in search: 50,000 reads and 20,000 writes a day. Hosting limits were not confirmed and must be checked during setup.
- This replaces the earlier on-device SQLite plan.

### Modules
- **Rules:** pure logic with no screens, storage, clock or randomness of its own. Covers team splitting, leaderboard math, bracket structure and progress, and matchup progress.
- **Group session:** the single entry point screens use. It accepts actions (such as "record game" or "change drive") and provides live views (such as leaderboard, bracket and current teams). Randomness, the current date and ID creation are passed in.
- **Storage:** a small interface used by the group session, with a Firebase version for the real app and an in-memory version for tests. No screen talks to Firebase directly.
- **Access rules:** Firestore security rules that decide who can read and write. Only an account with a confirmed email counts as signed in.
- **Screens:** Sign in, Create an account, Check your email, Forgot password, Account, Change password, Delete account, Groups, Players, Play, Teams, Record/edit game, Leaderboard, Player page, Brackets, Bracket, Leave a bowl, Pick sides, Matchup, Games, Recently deleted, Invite, Join. The tabs are Play, Games, Brackets, Leaderboard and Groups.

### Data
- **Group:** name, creator.
- **Player:** group, name, the member it belongs to or none while the name is free, hidden or not, starting wins, losses and ties.
- **Member:** group, account ID, linked player.
- **Invite:** group, current secret code. Resetting replaces the code.
- **Current teams:** one per group, holding who showed up and the team assignments.
- **Game:** group, calendar date, state (in progress or finished), result (side A, side B or tie), optional scores, players on each side, and bracket, round and slot when it belongs to a bracket.
- **Matchup:** bracket, the two quarterbacks, who is on offense and defense, and who drives first if that was swapped. Kept apart from the game, which exists only once there is a result.
- **Drive:** matchup, order, quarterback, touchdown or not, who caught it if known. An overtime try is a drive too, marked by its order: any after the first four. Deleted and restored with the matchup's game.
- **Bracket:** group, name, type (team or Steve Young Bowl), the captain for every two quarterbacks who could meet (bowl only), who left and when, in order (bowl only), state (setup, in progress or finished), finish date.
- **Bracket team:** bracket, name, position, players. In a bowl, each has exactly one player, the quarterback.
- Every record has a unique ID, created and updated times, who last changed it, and a deleted marker.
- A game's date is stored as a calendar date, so date filters give the same result on every phone. **(default)**

### One source of truth
- A bracket result is a game. Bracket progress and the leaderboard are calculated from games, and in a bowl also from who left, and never stored separately.
- A bracket game counts for progress only if its two sides are the teams that earlier results put in that match.
- A bowl matchup's game follows its drives. If two phones without signal recorded them differently and they leave the matchup open, its game doesn't count. If they settle it, overtime tries after that don't count.
- A bowl matchup is a game with one quarterback on each side, so the leaderboard needs no special case for receivers and defenders.

### Leaderboard
- Only finished games count. Matchups in progress, forfeits and deleted games do not.
- Win percentage is (wins + half of ties) ÷ games played.
- Order is by wins, then win percentage. Players equal on both share a rank, and the next rank is skipped, as in 1, 1, 3.
- Players with no games in the chosen period are not listed. **(default)**
- The past week, month or year ends today and starts on the same date one week, month or year earlier, both included. If that date doesn't exist, it starts on the last day of that month. Games dated later than today count only in "All time".
- Starting totals count only in "All time".

### Team maker
- Sizes differ by at most one, and which teams get the extras is random. Every team gets at least one player.
- Reshuffling discards moves made by hand. **(default)**

### Brackets
- Team brackets take 3 to 16 teams. Bowls take 4 to 16 players, each as a quarterback.
- The bracket is sized to the next power of two. The number of byes is that size minus the number of teams, and byes go to the top positions.
- Positions are arranged so that the top two can only meet in the final. **(default)**
- Order, teams and players lock at the first result, or in a bowl at the first drive.
- Changing a result without changing who advances leaves later matches alone. Changing who advances lists the affected later matches and clears them on confirmation.
- Deleting a bracket deletes its games. Restoring it restores the games deleted with it. **(default)**
- A deleted bracket game can be restored only if its match is still unplayed and has the same two sides, and no later match was played because the other side went on by forfeit. **(default)**

### Steve Young Bowl
- The captain is picked at random. The captain's quarterback turn comes first unless swapped before the first drive.
- Everyone present except the two quarterbacks plays offense or defense. With an odd number left, offense gets the extra player. The app does not track who rotates out.
- Regulation is two drives each, alternating. The other quarterback plays defense during each drive.
- The matchup may be ended early only when the quarterback with a drive left cannot draw level.
- Overtime is played in rounds of one try each. It ends after a complete round in which exactly one quarterback scores. Tries keep alternating, so whoever had the first drive goes first in each round. **(default)**
- A touchdown names who caught it while anyone on offense is still in the bowl. Sides stay as they were after the first drive, so everyone on offense can leave during a matchup. After that, a touchdown is recorded without asking who caught it. Correcting an earlier drive still offers everyone who was on offense, but doesn't require an answer. One the quarterback ran in is recorded as a catch too.
- Touchdowns recorded without a catch before this rule are kept and count for the quarterback.
- A defensive touchdown is recorded as "No touchdown" for the drive.
- Overtime touchdowns count in player touchdown totals.
- Touchdowns count in player totals as soon as they are recorded, and still do if the matchup is then forfeited. **(default)**
- If correcting a regulation drive settles the matchup, its overtime tries are removed after a warning. The same goes for later tries if correcting one settles an earlier round. If it makes the matchup level, or lets the other quarterback draw level after an early finish, the matchup reopens and its result moves to the deleted games. **(default)**
- A forfeit advances the remaining quarterback and gives neither a win nor a loss. It isn't stored: it follows from who left the bowl.
- If both quarterbacks in a match have left, whoever left last goes on, since the other had already forfeited to them. So there is always a champion. **(default)**
- Someone leaving doesn't lock the order. It still locks at the first drive. **(default)**
- Someone who leaves can't come back into the bowl. A matchup with a drive keeps its sides. Sides picked for one without a drive are picked again if they include someone who left. **(default)**
- With one other player left, that player is on offense for both quarterbacks. With none, the two quarterbacks play alone. **(default)**
- A bowl whose final was forfeited finished on the last date someone played in it or left it. **(default)**

### Sharing and conflicts
- Signing in and joining need a connection. After that, recording works without signal and syncs on reconnect.
- Creating a group, and deleting a player or a group, need a connection and are never sent later. A late delete could remove a player someone had since joined as.
- When two people change the same thing, the last change to reach the database wins. The exception is who left a bowl: a phone without signal that didn't know of someone who left before is refused, and says so, and its change has to be made again. **(default)**
- A bracket match and each drive have predictable IDs, so two phones recording the same one update a single record.
- Changes that belong together are written as one batch, because Firestore batches work offline and its transactions do not.
- Any member can edit anything in the group and reset the invite. Only the creator can remove a member's access or delete the group.
- Joining requires a signed-in account and the current invite code, checked by the access rules. Only a free name can be claimed, and removing a member's access frees theirs.
- `.scratch/accounts/spec.md` has the details of accounts, including what deleting one does.
- Name matching on joining ignores capital letters and surrounding spaces. **(default)**

### Screen style
- `.scratch/iphone-redesign/spec.md` has the details of the look and each screen. `.scratch/groups-brackets-games/spec.md` has the tabs, and how groups, brackets and games are told apart.
- Main actions sit at the bottom, within thumb reach. Main buttons are at least 60 points tall, other tap targets at least 44, and those used while playing at least 48.
- Brackets show one round at a time with large match cards, and can also be seen whole, as a wide diagram.

### Build order
1. Setup and Groups
2. Invites and live updates
3. Team maker
4. Record a game
5. Leaderboard, starting totals and Player page
6. Team brackets
7. Steve Young Bowl
8. Games (first named History) and Recently deleted

After each step: run the tests, commit, publish to the web address, and tell the owner how to try it on a phone. The first step starts directly on Firebase so storage isn't built twice.

## Testing Decisions

- A good test performs actions a user could take and checks what a user would see. It does not check internal functions, stored record layouts or screen structure.
- There is no existing code, so there are no earlier tests to follow.

### Seam 1: the group session (main seam)
Nearly all tests run here, using in-memory storage and fixed randomness, dates and IDs. They cover:
- **Team splitting:** even and odd counts, 2 or more teams, nobody lost or duplicated, sizes within one, reshuffling, moving by hand.
- **Leaderboard:** wins, losses, ties, win percentage, shared ranks, the edges of each period, starting totals, hidden players, and edited, deleted and restored games.
- **Brackets:** every size from 3 to 16, bye count and placement, advancement, champion, byes not counted, level scores, edits that do and don't change who advances, and unrelated matches staying.
- **Steve Young Bowl:** drive order, regulation winner, early finish, repeated overtime, odd player counts, side assignment, forfeits, touchdown totals, and corrected drives that settle, reopen or flip a matchup.
- **Two people at once:** two sessions on the same storage recording the same match or drive end with one record.

### Seam 2: storage and access rules against the Firebase emulator
A small set of tests that in-memory storage can't stand in for:
- Creating an account, confirming its email and signing in. Unconfirmed and anonymous accounts being refused.
- Joining with a current, wrong and reset invite code.
- Two people claiming one name, and a claimed name being refused.
- Passing a group on, and deleting an account.
- Non-members and removed members being refused.
- Creator-only actions being refused to other members.
- A change on one connection appearing on another.
- Changes made offline arriving after reconnecting.

The emulator needs Java, which is not installed on the development PC.

### Checked by hand
One-handed use, sunlight readability, adding to the home screen, opening without signal, and two real phones updating each other.

## Out of Scope

- Signing in with Google, Apple, a phone number or an emailed link.
- Chat, payments, ads and notifications.
- App Store, TestFlight and Google Play versions.
- Watch-only members or other permission levels beyond the creator's.
- Games with three or more sides.
- Several game types or separate leaderboards within one group. A group has one type.
- Skill-balanced teams, or seeding by record.
- Double elimination, round robin and third-place matches.
- Choosing only some people as quarterbacks in a bowl.
- Interception and rushing statistics, and tracking which receiver rotates out.
- Exporting data.

## Further Notes

- **Bowl length:** a bowl takes one fewer matchup than its number of players. Ten players means 9 matchups and up to 36 drives before overtime, with 6 players skipping round one. If that proves too long, choosing who competes as quarterback is the first change to consider.
- **Open invites:** anyone with an account who holds the current link can join, edit, and claim a name nobody has joined as. Resetting the link is the protection.
- **iPhone storage:** Safari can clear a site's saved data after about a week of use without a visit. Home screen apps are exempt but keep separate storage, so a new icon asks the person to sign in once.
- **Unsent changes:** changes made without signal exist only on that phone until it reconnects.
- **Free plan:** if a daily limit is reached, sharing stops until it resets.
- **Owner setup:** the owner creates the Firebase project and signs in on the development PC. Commits use the "Gruber901" GitHub account and its no-reply address, for this project only, because the repository is public.
