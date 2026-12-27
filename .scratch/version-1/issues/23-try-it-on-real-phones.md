# 23: Try it on real phones

**What to build:** The owner tries the finished app on real phones, outdoors, and an agent fixes what they find. Earlier tickets already follow the screen style; this confirms it where tests can't.

**Blocked by:** 05 (Reset invites and remove members), 08 (Work through weak signal), 09 (Go from teams to a game), 16 (Delete and restore brackets), 20 (Handle a player leaving a bowl), 21 (Correct a drive), 22 (Touchdown totals), and all of `.scratch/iphone-redesign/`

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, user stories 100, 101

- [ ] Main actions are within thumb reach at the bottom, main buttons are at least 60 points tall, other tap targets at least 44, and those used while playing at least 48
- [ ] The tabs are Play, Games, Brackets, Leaderboard and Groups
- [ ] The owner can record a game and run a matchup one-handed
- [ ] Screens are readable in direct sunlight, with high contrast and large text
- [ ] The app can be added to the home screen and opened without signal on an iPhone and, if one is available, an Android phone
- [ ] Two real phones see each other's changes, including changes made without signal
- [ ] Problems found are listed under Comments, and each is fixed or has its own ticket

## Comments

**2026-12-25: from ticket 08**

- Not yet confirmed on real phones: adding the app to the home screen on iPhone and Android, opening it from there in airplane mode, and a change made without signal reaching a second phone.

**2026-12-27: from the iPhone redesign**

- This waits for the redesign in `.scratch/iphone-redesign/`, which replaces the screens it checks. Try it after the redesign is published. The target sizes above are the redesign's.
- "Checked by hand" in the redesign's spec lists what to try on a real iPhone. Start with the text on blue in sunlight, and with reaching Back at the top left one-handed.
