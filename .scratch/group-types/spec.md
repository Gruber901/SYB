# Group types

**Status:** ready-for-human

**Builds on:** `docs/specs/version-1.md`, `.scratch/iphone-redesign/spec.md`, `.scratch/groups-brackets-games/spec.md` and `.scratch/accounts/spec.md`. Their terms are used here. Where they disagree with this spec, this one wins.

Items marked **(default)** were chosen by Claude rather than by the owner, and are open to change.

## Problem

Every group shows everything: team maker, casual games, team brackets and Steve Young Bowls. Most of it is in the way for friends who only play one of them. Nothing suits Mario Kart, where 3 or 4 people play and one wins.

## Solution

Whoever creates a group picks its type. Inside the group, the tabs, words, pages and leaderboard are only those of that type.

| | Basic | Steve Young Bowl | Mario Kart |
|---|---|---|---|
| **For** | Team games and brackets | Bowls between quarterbacks | Games of 2 to 4 with one winner |
| **Tabs** | Play, Games, Brackets, Leaderboard, Groups | Bowl, History, Leaders, Groups | Play, History, Rings, Groups **(default names)** |
| **Leaderboard** | As now | Bowls won, Wins, Touchdowns | Rings, then win rate |
| **Starting totals** | Wins, losses, ties | None | None |
| **Gone** | Steve Young Bowl | Team maker, casual games, team brackets, ties | Teams, scores, ties, brackets, bowls |

## The type

- A group lasts: it holds many games, brackets or bowls of its type.
- The type is chosen on "Create a group", from one card per type with its icon and a line on what it is for. None is chosen in advance **(default)**.
- It can never change, and the page says so.
- Friends who play two types have two groups, and are invited to each with a link or QR code, as now.
- The type shows in the list of groups, on the group's page and on the page for joining **(default)**.

## Look

- One layout for all types. Each has its own icon and accent color.
- The accent is on the group's badge, its name at the top of each tab, the current tab's bar and the type's card **(default)**. Main buttons stay near-black, and the colors that already have meanings keep them.
- Basic is blue with the bracket icon, Steve Young Bowl is brown with the football, and Mario Kart is purple with a ring **(default)**. No Nintendo artwork.

## Basic

As the app is now, without Steve Young Bowl. The new bracket page no longer asks for a kind, and player pages no longer show bowl touchdowns.

## Steve Young Bowl

How a bowl is played doesn't change.

- **Bowl** opens the bowl being played. Without one, it is the page that starts one. A new one can't be started until that one is finished or deleted **(default)**. If two phones without signal each started one, both are listed **(default)**.
- **History** lists finished bowls, newest first, with their champion. A bowl opens with every matchup. Recently deleted, here, has both bowls and matchup results.
- **Leaders** has three views, in this order, and opens on the first:
  1. **Bowls won**
  2. **Wins**: matchup wins and losses as quarterback, ordered as now, without a column for ties
  3. **Touchdowns**: two lists, Thrown and Caught
- Players with the same number of bowls won or touchdowns share a rank **(default)**. Those with none aren't listed **(default)**.
- All time, 1W, 1M and 1Y apply to all three views **(default)**. A bowl counts on the date it finished, and a touchdown on the date it was recorded **(default)**.
- A champion whose final was forfeited has won the bowl **(default)**.
- A player's page has bowls won, matchup record and touchdowns.

## Mario Kart

- A **ring** is a win. The app says "rings", never "wins".
- **Play** lists the players. Tap the 2 to 4 who are racing, then the winner, then Save, which adds a ring. The racers stay selected, so the next game takes two taps.
- The racers start as those in the latest game **(default)**. A new player can be added from the page **(default)**.
- The date is today, and can be changed afterwards **(default)**.
- **History** lists games by day, newest first, with the winner first and marked with a ring. A game opens to change its racers, winner or date, or to delete it. Recently deleted is here too.
- **Rings** ranks by most rings. Each row has rings and games played. Equal rings are ordered by share of games won, and players equal on both share a rank.
- All time, 1W, 1M and 1Y work as now **(default)**.
- A player's page has their rings, games played and rank.
- Tracks, characters and finishing places aren't recorded **(default)**.

## How it is built

- **Group record:** gains `type`: `basic`, `bowl` or `kart`. Required, and set only at creation.
- **Mario Kart games reuse the game record:** the winner alone on side A, everyone else on side B, result `a`, no score. The leaderboard, periods, editing, deleting, restoring and signal handling then work without new code. Screens never mention sides.
- **Bowls won and touchdown lists** are calculated from brackets and drives, never stored, like the rest of the leaderboard.
- **One list of types** holds each type's name, description, icon, accent and tabs. Tabs, the create page and badges read from it. TypeScript reports a new type that lacks an entry.
- **Pages** stay separate per type where they differ, such as Mario Kart's Play. Pages every type needs, such as players, invite and settings, are shared.
- **Group session** refuses what doesn't belong to the type: bowls only in `bowl`, team brackets and teams only in `basic`, and in `kart` only games with one winner and 2 to 4 racers.
- **Access rules** check the type on creation, refuse changing it, and make the same checks on new games, brackets and current teams. They also check edits to games.

### Adding a type later

Add its entry to the list, its pages, its checks in the session and the access rules, and its leaderboard if wins aren't enough. No type can be made by users, and there are no plug-ins.

## Starting fresh

Every existing group is permanently deleted from the live database, with its players, games, brackets and invites. Accounts stay. This can't be undone, so the owner confirms it right before it happens. It is done together with publishing, since the new app doesn't read groups without a type.

## Build order

Starts once the code in `.scratch/accounts` is finished and committed, since both change the same files.

1. **Choose a type:** the group's type, and Basic and Bowl apart
2. **Bowl leaders:** the three views and the player's page
3. **Mario Kart:** Play, History and Rings
4. **Start fresh and publish**

The tickets are in `issues/`. Each step is tested at the group session, and steps 1 and 3 also against the access rules in the emulator. Nothing is published before step 4.

## Out of scope

- Changing a group's type, or moving results between groups
- Copying friends from one group to another
- Starting totals for Steve Young Bowl and Mario Kart
- Live "in progress" games, tracks, characters or finishing places in Mario Kart
- A full theme for each type
