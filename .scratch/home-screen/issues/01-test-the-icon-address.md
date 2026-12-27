# 01: Test the icon's address on an iPhone

**What to build:** A throwaway page that shows whether a home screen icon keeps what was in the page's address when it was added. The owner tries it on their iPhone.

**Blocked by:** None

**Status:** ready-for-human

**Spec:** `.scratch/home-screen/spec.md`

- [x] The page removes its manifest, which names a fixed starting address, and puts a test key in its own address
- [x] Opened from the icon, it says whether the key arrived, then removes it from the address
- [ ] The owner has tried it on an iPhone, including closing the app fully and opening the icon a second time
- [ ] The result is written here, and the page is deleted

## How to try it

On the development PC, from the repository's folder:

```
firebase hosting:channel:deploy icon-test --config .scratch/home-screen/icon-test/firebase.json --project sybowl-650fe --expires 7d
```

This publishes to a temporary address of its own, which it prints. The live site doesn't change. Then, on the iPhone:

1. Open that address in Safari and tap "Get ready".
2. Tap Share, then "Add to Home Screen". If "Open as Web App" is offered, leave it on.
3. Open the new icon and note what it says.
4. Close it fully from the app switcher, open the icon again, and note what it says.
