# 01: Test the icon's address on an iPhone

**What to build:** A throwaway page that shows whether a home screen icon keeps what was in the page's address when it was added. The owner tries it on their iPhone.

**Blocked by:** None

**Status:** resolved

**Spec:** `.scratch/home-screen/spec.md`

- [x] The page has no manifest, which would name a fixed starting address, and puts a test key in its own address
- [x] Opened from the icon, it says whether the key arrived, then removes it from the address
- [x] The owner has tried it on an iPhone, including closing the app fully and opening the icon a second time
- [x] The result is written here, and the page is deleted

## How to try it

On the development PC, from the repository's folder:

```
firebase hosting:channel:deploy icon-test --config .scratch/home-screen/icon-test/firebase.json --project sybowl-650fe --expires 7d
```

This publishes to a temporary address of its own, which it prints. The live site doesn't change. Then, on the iPhone, delete the first test's icon and do this for Test 1, then for Test 2:

1. Open that address in Safari and tap the test.
2. Tap Share, then "View More", then "Add to Home Screen". If "Open as Web App" is offered, leave it on.
3. Open the new icon and note what it says.
4. Close it fully from the app switcher, open the icon again, and note what it says.

Test 1 has the key after "#", which is never sent to a server. Test 2 has it after "?", which is.

## Comments

- 2026-12-28: The owner tried the first version on an iPhone. The key was missing. That version loaded with a manifest and removed it only on a tap, so Safari may already have used the manifest's fixed starting address. The page now has no manifest, and the test is to be repeated.
- 2026-12-28: The owner tried Test 1 of the new version on the iPhone. The key arrived, so an icon keeps the part after "#" when the page has no manifest. Still to confirm: that it also arrives on the second open, after closing the app fully. Test 2 is no longer needed.
- 2026-12-28: The owner confirmed that the key also arrived on the second open. The page is deleted. Its temporary address expires on 2027-01-04.
