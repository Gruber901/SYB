# 03: Update after a break

**What to build:** Returning to the app after 30 minutes or more restarts it into a new version, if there is one.

**Blocked by:** None

**Status:** ready-for-human

**Spec:** `.scratch/home-screen/spec.md`

- [x] Returning after 30 minutes or more with a new version published restarts the app into it
- [x] It doesn't restart after a shorter break, without a new version, or without signal
- [x] Changes not yet shared survive the restart

## Comments

- 2026-12-28: Built. Checked in desktop Chrome with two production builds, the service worker running and the emulators. The break was simulated by moving the clock and faking the page being hidden. An unshared player survived the restart and was then sent. The "Add to home screen" page kept its address and key. Left for the owner: try it on an iPhone, once a later version is published.
- 2026-12-28: It restarts only if the new version is saved within 5 seconds of returning, so that it doesn't interrupt somebody already typing. On a slower connection the saving continues, and the app restarts after the next long break.
- 2026-12-28: A new version is recognized by its code. A change only to `public/`, such as an icon, doesn't cause a restart.
- 2026-12-28: Published to the live site.
