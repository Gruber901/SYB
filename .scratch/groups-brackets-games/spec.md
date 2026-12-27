# Telling groups, brackets and games apart

**Status:** ready-for-human

**Builds on:** `docs/specs/version-1.md` and `.scratch/iphone-redesign/spec.md`. Their terms are used here. Where they disagree with this spec, this one wins.

Items marked **(default)** were chosen by Claude rather than by the owner, and are open to change.

## Problem

Groups, brackets and players all look like the same plain row, and nothing has an icon. The group's name shows only on Play, and its page is only reached from there. History mixes games with finished brackets. It isn't clear that a bracket's matches are games too, or what a group or a bracket is.

## Tabs

- Five tabs: Play, Games, Brackets, Leaderboard, Groups. Each has an icon above its label, which is 13 points so that five fit.
- **Games** replaces History. It lists every game by day.
- **Brackets** lists those in progress, then those finished.
- **Groups** lists every group this person is in, with the open one marked. Tapping one opens it on its own page. "Switch group" is gone.
- Recently deleted is split: Games has its own, and so does Brackets.
- The open group's icon and name are at the top of Play, Games, Brackets and Leaderboard. Tapping them opens the group's page, and Back returns to that tab, which stays marked **(default)**.
- The tabs also show on the group's page. They stay hidden where something is filled in: adding a player, inviting, creating a group and settings.
- The app still opens on Play, as does a group just created or joined **(default)**.

## Look

| | Icon | In a list |
|---|---|---|
| **Group** | Two people | A row with a round near-black badge |
| **Bracket** | Two matches leading to a third | An outlined card with its kind, size and round, or its champion |
| **Steve Young Bowl** | The bracket icon with a football beside it | The same card |
| **Game** | A scoreboard | One line for each side, with the scores at the right |

- The icons are near-black. No colors were added, since those in use already have meanings.
- Each icon is always beside a word, and isn't read aloud.
- The same icons are beside page titles. A bracket's page says its kind above its name.
- A game played in a bracket has a line with the bracket's icon, name and match.

## Explaining

- Games and Brackets say what a game or a bracket is while they are empty.
- The pages that create a group or a bracket say what it is. The new bracket page also says what a bowl is.

## Out of scope

Changes to what is stored, to the access rules, or to how anything is recorded.
