# Home screen app that is still you

**Status:** ready-for-agent

**Builds on:** `docs/specs/version-1.md`. Its terms are used here. Where they disagree, this spec wins.

**Replaced in part:** the key was replaced by accounts and is gone from the app. `.scratch/accounts/spec.md` says how a home screen app now knows the person: they sign in once from the new icon. Everything about the key below is kept only as history: “The key”, the last item under “To confirm”, and in “Adding it to the home screen” the “Your key” page, the key in the address, leaving out the manifest, the warning about an older icon and the difference on Android. The rest still applies.

Items marked **(default)** were chosen by Claude rather than by the owner, and are open to change.

## Problem

An iPhone keeps a home screen app's storage apart from Safari's. The app knows a person only by an anonymous sign-in saved in Safari, so the home screen copy opens as somebody new, without their groups. Pasting an invite link gets them back into one group at a time, without the creator's rights.

Separately, the app looks for a new version only when it starts. One left open in the background can stay on an old version.

## Adding it to the home screen

- A page called "Add to home screen", opened from the Group page, shows the steps. In an iPhone's home screen app, the button and page are called "Your key" instead, and only show the key.
- Play has a line leading to it. It shows only in a browser, never in the home screen app, and stays away once dismissed.
- On an iPhone, the page puts a private **key** in its own address, so that the icon keeps it. No other page has the key in its address. This page must load without the manifest, whose fixed starting address could replace the one with the key.
- On the owner's iPhone the steps are Share, then "View More", then "Add to Home Screen".
- The page warns that someone who already has an icon should delete it first, and that creator rights to a group created in that old copy are lost with it. They need that group's invite link to get back in.
- On Android, the page shows only the steps, without a key, because the installed app shares the browser's data.

## The key (replaced by accounts)

- Opening the app with a key signs it in as the same person, with all their groups and the creator's rights.
- The key is made when the page is first opened, which needs a connection.
- It is a long random secret, never a short code. Anyone holding it can act as that person.
- The app removes it from the address as soon as it opens. The home screen app stays on the page its icon was made from, because on another an iPhone shows the browser's bars.
- It keeps working until it is reset, so the icon can sign the person back in if the phone clears the app's data.
- "Reset key" on the same page replaces it and signs out the person's other copies.
- If this copy is already signed in as someone with a group, a key in the address is ignored. **(default)** Merging two people is out of scope.
- **Backup:** the page has a Copy button for the key. In the home screen app, the page for people without a group has a field to paste it, beside the one for an invite link.

Behind the scenes, the key is an email and password credential linked to the anonymous sign-in, so the sign-in ID doesn't change. The address and password are made up, and nobody sees them. This works on Firebase's free plan.

## Updates

- When the app is returned to after 30 minutes or more, it checks for a new version and restarts into it if there is one.
- After a shorter break it does nothing, so that a half-typed score isn't lost.
- Without signal, it stays as it is.
- The icon and name on phones that already have the app may not change. That is up to the phone.

## Out of scope

- Logins, and getting back in on a new phone when the old one is lost.
- Merging a home screen copy already used as a new person.
- A "New version ready" message.

## To confirm

- That resetting the key signs out the other copies.
