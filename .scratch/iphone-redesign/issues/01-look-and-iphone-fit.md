# 01: Look and iPhone fit

**What to build:** Every existing screen takes the new colors and typeface, and fits an iPhone with a notch and no browser bars. Nothing moves between screens yet.

**Blocked by:** None

**Status:** ready-for-agent

**Spec:** `.scratch/iphone-redesign/spec.md`, user stories 76 to 83; "Look" and "iPhone home screen"

- [ ] The colors in the "Look" table have one home in `src/screens/style.ts`, and no screen names a color itself
- [ ] Archivo, extra wide and heavy for titles and large numbers and regular width for the rest, is served from the app's own site
- [ ] The font files are named by the page itself, so the service worker saves them, and the app opens offline with the right letters
- [ ] Text and target sizes follow the spec: body at least 16, nothing under 13, main buttons at least 60, other targets at least 44, those used while playing at least 48
- [ ] Pages extend under the notch and home bar, content is kept clear of both upright and sideways, and page height follows the visible space
- [ ] The manifest and app settings don't lock the app upright
- [ ] Pages scroll when text is enlarged, and Reduce Motion is respected
