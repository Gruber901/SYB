# 01: Look and iPhone fit

**What to build:** Every existing screen takes the new colors and typeface, and fits an iPhone with a notch and no browser bars. Nothing moves between screens yet.

**Blocked by:** None

**Status:** ready-for-human

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 76 to 83; "Look" and "iPhone home screen"

- [x] The colors in the "Look" table have one home in `src/screens/style.ts`, and no screen names a color itself
- [x] Archivo, extra wide and heavy for titles and large numbers and regular width for the rest, is served from the app's own site
- [x] The font files are named by the page itself, so the service worker saves them, and the app opens offline with the right letters
- [x] Text and target sizes follow the spec: body at least 16, nothing under 13, main buttons at least 60, other targets at least 44, those used while playing at least 48
- [x] Pages extend under the notch and home bar, content is kept clear of both upright and sideways, and page height follows the visible space
- [x] The manifest and app settings don't lock the app upright
- [x] Pages scroll when text is enlarged, and Reduce Motion is respected

## Comments

**2026-12-27: built, not published**

- Checked against local emulators in a desktop browser at 390 x 844, 375 x 667 and 844 x 390: groups, players, teams (2 and 4), recording a game, leaderboard, brackets, a bowl's sides and drives, history and Recently deleted. Not every page was opened at every size. On most of them, text and target sizes, the typeface and anything past the edge were measured. Nothing has been tried on a real phone.
- The offline copy was checked with a production build in a separate headless Edge, since the built-in browser refused the service worker. Both font files were saved, and with the server stopped the app's first page opened in Archivo.
- The notch and home bar were emulated there, upright and sideways. Enlarged text was imitated by making all text 1.8 times larger. Reduce Motion was imitated for the one movement the app has, a swiped row sliding closed.
- No tests were added, since only screens changed. The access rules didn't change.
- Decided, since the spec didn't say: the font files are copied into `public/fonts` with their license, instead of adding a package, because the page must name them. They cover Latin letters and accents. Other scripts, and symbols such as "✓", use the phone's own typeface. A phone saves a font file once, so a new version needs a new file name.
- Everything is kept clear of the notch and home bar by padding around the whole app. The status bar keeps iPhone's default, dark on white.
- When the buttons leave less than 160 points for the list, such as sideways or with enlarged text, the whole page scrolls, and the list still scrolls inside it.
- Known gap: the app doesn't follow the iPhone's own text size setting, since sizes are in fixed points. It does follow the browser's zoom.
- For ticket 02: a main button is 60 tall and "Back" beside it 48, so they look uneven until Back moves.
- For ticket 05: `colors.you` is ready, but your row isn't highlighted yet.

**2026-12-27: published**

- Live at https://sybowl-650fe.web.app, after the owner tried the same build at a temporary address and said it looks good. The published files were checked to be the ones built here. The access rules did not change. What the owner tried, and on which phone, was not reported.
