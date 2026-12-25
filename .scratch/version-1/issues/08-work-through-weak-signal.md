# 08: Work through weak signal

**What to build:** After joining once with a connection, a member can keep recording with no signal, see that changes haven't been shared yet, and have them sent on reconnecting. The site can be added to the home screen and opens without signal after a first visit.

**Blocked by:** 04 (Join by invite link or QR code), 07 (Record and edit a game)

**Status:** ready-for-agent

**Spec:** `docs/specs/version-1.md`, user stories 22, 23, 24, 102

- [ ] Recording and editing a game work without a connection
- [ ] A visible notice shows when changes on this phone haven't been shared, and clears once they have
- [ ] Changes made offline reach other phones after reconnecting, without being entered again
- [ ] Changes that belong together are written as one batch, not a transaction, so they work offline
- [ ] When two people change the same thing, the last change to reach the database wins
- [ ] The site can be added to the home screen on iPhone and Android, and opens without signal after a first visit
- [ ] Joining for the first time without a connection gives a clear message
- [ ] An emulator test covers offline changes arriving after reconnecting

## Comments

**2026-12-25: from ticket 03**

- Screens wait for a save to reach the database before moving on, so without signal they stay on "Saving…" (`src/screens/useSaving.ts`).
- Without signal, switching to a group that isn't loaded stays on "Loading…" with no way back.
- A deleted player or group disappears before the database accepts it. If it is refused, it comes back with no message.

**2026-12-25: from ticket 04**

- A player deleted without signal may be claimed by someone joining before the delete is shared. That person's member record then points at a deleted player, and they can't choose another. The access rules can't search for linked phones, so this needs its own answer.
