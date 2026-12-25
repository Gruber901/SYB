# 01: Set up Firebase and Java

**What to build:** The owner's accounts and PC are ready, so an agent can build, test and publish the app without stopping for sign-ins. Only the owner can do the account steps.

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

**Spec:** `docs/specs/version-1.md`, Platform and Owner setup

- [ ] A Firebase project exists on the no-payment-card plan, with Firestore, anonymous sign-in and web hosting turned on
- [ ] The development PC is signed in to Firebase and can see the project
- [ ] Java is installed and the Firebase emulator starts on the PC
- [x] The free plan's hosting limits are checked against Firebase's current documentation and noted under Comments
- [ ] The project's ID is noted under Comments; no passwords, tokens or private keys are put in the repository, which is public

## Comments

**2026-12-25: hosting limits, from Firebase's documentation**

- Storage: 10 GB per project, 2 GB per file. When full, nothing new can be published until older releases are deleted.
- Data transfer: 10 GB a month on the [hosting quotas page](https://firebase.google.com/docs/hosting/usage-quotas-pricing); the [pricing page](https://firebase.google.com/pricing) says 360 MB a day, roughly the same amount. After a short grace period over the monthly limit, the site is disabled until the next month.
- The free (Spark) plan needs no payment method.

**2026-12-25: emulator requirements**

- The Firestore emulator needs [JDK 25 or newer](https://firebase.google.com/docs/emulator-suite/install_and_configure) and Node 22 or newer. The PC has Node 26.
