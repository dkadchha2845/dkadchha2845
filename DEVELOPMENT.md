# Dhrumil Kadchha — Portfolio

Single-page portfolio for a UI/UX & product designer and photographer. Black, white and
signal red (`#e52525`) in two themes ("Lights" switch, `js/theme.js`), cinematic GSAP motion, a falling-ASCII hero,
real project case studies, and a photography archive (a contact sheet and an exhibition of all
sixty photos in three views, inside the page) built from real photos with real EXIF.

**Stack:** vanilla HTML / CSS / JS (no build step on deploy) · GSAP + ScrollTrigger · Lenis smooth
scroll · Three.js — all via CDN.
**Fonts:** Clash Display (display) · Inter (everything you read) · Shadows Into Light
(handwritten accents, self-hosted, OFL) · Space Mono (labels).

---

## Run locally

```bash
python3 -m http.server 4173 --directory .
# → http://localhost:4173
```

A server is required (not `file://`): `js/main.js` is an ES module. Note the server
caches — hard-refresh (⌘⇧R) after edits.

---

## Structure

```
├── index.html            # all sections + case-study / lightbox overlays
├── css/style.css         # design system + components
├── js/main.js            # motion engine (see below)
├── data/archive.json     # generated photo catalogue (EXIF, dims, blur placeholders)
├── images/
│   ├── work/             # project mockups (Blends, Traffic AI, Meteor Madness, Blends App)
│   ├── about/            # the photos About shows (600 x 800); portrait.jpg is for the GitHub README
│   ├── og/og-cover.jpg
│   └── archive/          # full-size photos (+ thumb/ auto-generated)
└── tools/build-archive.py
```

## Logo, loading screen and handwriting

- **Logo:** `dk_logo.png` is the master. `tools/logo/build.py` recolours it red for the loading
  screen, the header (`images/brand/`) and the favicons. Needs `numpy` and `opencv-python-headless`.
- **Loading screen:** `js/boot.js`. The DK mark (there from the first paint) and the name, small, then
  the liquid glass runs up the window once and leaves the page behind. About 1.6 s, less on a reload in
  the same session; none with reduced motion. Every exit is also on a wall clock.
- **Liquid glass:** `js/flow.js`. The red hill of the darkroom as thick glass: three backdrop-blur layers
  (each cut further inside the outline and blurring more, so the blur comes on without a line) and a
  WebGL canvas share one outline, with soft edges. It crosses the window together with the line between
  two sections (no extra scroll length), and it fades out on fast jumps so the menu never makes the page
  flash. The scroll speed drives it: faster means a bigger swell, more slosh, a lean, a faster swirl
  inside, more blur and a longer smear on the trailing edge. Section positions are measured on refresh
  and resize, never while scrolling.
- **About:** `#about` in `index.html`, moved by `js/about.js`. Its text follows the resume, so change both
  together. The opening statement fills in as it is read, letter by letter: a dithered band of red
  pixels runs up through each letter before it turns solid. That is `PixelTextFill` from Hyperiux Vault
  (`components/ui/pixel-text-fill.tsx`); its drawing is in `components/ui/pixel-fill-core.ts`, which
  also lays the effect over text already on the page (`fillElement`), built to `js/islands/pixel.js`
  by `npm run islands`. The real text stays underneath, transparent, for screen readers and selection;
  the handwritten end keeps its pen. Where the statement fits between the header and the bottom of the screen,
  it stays in the middle of the screen (`.say-stage.is-held`, sticky, `--say-len` long) while the scroll fills it;
  on screens too short for it, it fills as it scrolls past instead. With reduced motion the statement is plain text. The small photos land one after another while the big words change. They are in `images/about/`
  (3:4 crop); each word can have any number of them, and the scroll length follows. They show in black and white,
  and in colour under the pointer (or after a tap on a touch screen).
- **Resume:** `Dhrumil-Kadchha-Resume.pdf` in the root folder. To update it, replace the file and keep the name.
- **Tools:** `components/ui/icon-folder.tsx` (React) drawn by `src/islands/tools.tsx`. Which tools and
  folders there are is the list `#toolFolders` in `index.html`; the logos are in
  `src/islands/tool-icons.tsx`. Run `npm run islands` after changing the logos.
- **Theme:** the site opens in light. Whoever picks dark gets dark again next time (`js/theme.js` and the
  small script in `<head>`). The photo archive page is always dark.
- **First screen:** the hero plus the marquee are exactly one window high (`--strip` is the marquee's
  height). `fitHero()` makes the title as big as the width and the height allow.
- **Hero background:** ASCII characters falling like the Matrix: `GradientASCII` from React Bits
  (`components/ui/gradient-ascii.jsx`, with its own .css and a .d.ts) with its rain on, drawn into
  `#heroBg` by `src/islands/opening.tsx`, which holds the colours: grey trails and a red head, no
  gradient. The cursor scrambles the characters (they light up red), a click sends a ring out, and
  the music makes it rain faster. What the site changed in the component is marked `dk:`. Run
  `npm run islands` after editing.
- **Marquee:** the words in their two fonts, small and greyed out (the same colours with less light; on
  white the red is greyed toward mid-grey, not pink), fading out at both edges. The word under the
  pointer comes up to full colour. `js/main.js` moves them with the scroll speed and stops them while
  the pointer is on them.
- **Smooth scroll:** Lenis, set up as its own guide says (`skills/lenis/SKILL.md` in the Lenis repo):
  its stylesheet is loaded, GSAP's ticker is the one driver, ScrollTrigger updates on its scroll event,
  `lagSmoothing(0)`, holding stages use `position: sticky`, and nothing reads the layout in a scroll
  callback. Scrolling areas inside overlays carry `data-lenis-prevent`.
- **Nav logo hover:** `js/nav-logo.js`, for any `<a data-chrome-logo>` with an `<img>`: the eight
  bars burst white-hot, snap back and lean from the cursor. `js/chrome.js` draws them. Built on
  first hover; nothing runs while it rests.
- **Nav links:** plain links in `index.html`. `components/ui/squiggly-underline.tsx` (React,
  framer-motion) takes them over through `src/islands/nav.tsx`; `js/main.js` tells it which section
  is on screen (`<html data-section>` and a `dk:section` event).
- **Theme switch:** `js/theme.js`. A view transition cut to flat square cells: the page in its new
  colours shows through the cells as they spread out of the sun / moon button, so nothing ever
  covers the page. Browsers without view transitions switch at once.
- **Hover:** text links have the underline and the colour, nothing else. Buttons turn red and their
  own icon makes one small move (the "Buttons" block in `css/style.css`).
- **Music button:** `js/grille.js` draws the dots of the speaker and of the meter on the card. At
  rest the dots spell a note; while music plays they move to it.
- **Music:** `js/music.js`. To add your own, put the files in `audio/` and list them in
  `data/music.json` (`title`, `artist`, `src`, optional `link`). Nothing downloads until play is
  pressed. The three starter loops were synthesised for this site, so they need no licence. The
  live bass, mid and high levels are on `window.dkAudio`; the first screen background moves to them.
- **Handwriting:** add `<span class="hand" data-write>words</span>`; `data-delay="0.7"` waits.
  `data-words="a|b"` never stops: each phrase is written, held for `data-hold` seconds and wiped
  away while the next one is written (the roles above the name are this list, in `index.html`).
  `data-live` is written by the page itself: the project names in Work (`data-say` + `dk:say`).
  It is written by `components/ui/handwriting-text.tsx` (React), mounted by
  `src/islands/handwriting.tsx`. The bundle is committed; after editing either file run
  `npm install` once, then `npm run islands`. The script is not called `build` on purpose, so
  Vercel keeps deploying static files.

## Photography archive

Drop photos into `images/archive/` and run `python3 tools/build-archive.py`
(uses Pillow if present; falls back to `sips`). It extracts EXIF, measures
dimensions, writes grid thumbnails + blur placeholders, and regenerates
`data/archive.json`. The contact-sheet markup in `index.html`
is generated from that catalogue (see git-less backups before regenerating).
`js/photos.js` is the list the exhibition and the photo viewer use (file, shape,
caption, year); add a row there for a new photo.

**The exhibition** (`#exhibit`, `js/exhibit.js`) is part of the home page; the
old `/archive` address only sends you to `/#exhibit`. A tall block holds a
screen-high stage (sticky) while the scroll moves the photos, in three views:

- **Surf:** `surf-wave` (npm, by Tirth Jivani, MIT) through `src/islands/surf.tsx`,
  loaded in idle time after the page. View settings (path, depth blur and its
  intensity, speed, height, slope, twist, density) are saved per viewer under
  `dk-surf`; it starts on the sweep path with the blur on at 0.5. A real wheel over
  the wave rides it by itself; any other scroll is handed to it as wheel events
  that stop at the view, so Lenis never sees them.
- **Orbit:** a wheel of all sixty; drag, pinch, ctrl + wheel, +/- or a double click.
- **Scatter:** `js/phantom-gallery.js` with `pageScroll: true`, so an up-and-down
  wheel stays the page's and the page scroll pans the grid.

A view only exists while the stage is near the screen. A click opens the photo
viewer, which has all sixty and a strip of them.

## Motion / interaction map (`js/main.js`)

| System | Notes |
|---|---|
| Loading screen | the DK mark and the name, then one wave of red liquid glass with the page behind it |
| Between sections | the same glass, scrubbed by the scroll (`js/flow.js`) |
| Fit-to-width titles | `fitHeadlines()` — hero/section/contact never clip |
| WebGL hero | falling ASCII characters (GradientASCII with rain): cursor scramble, click ring, music |
| Sticky header | always visible; frosted glass + hairline after 40px; red scroll-progress bar |
| Work | pinned horizontal track; 3D card tilt; case-study overlay per project |
| Archive | scatter→assemble contact sheet (function-based `fromTo`, resize-proof, pinned), then the exhibition (`js/exhibit.js`): the stage opens out of a framed window, holds while the scroll drives Surf, Orbit or Scatter, and sinks back as it goes |
| Lightbox | all sixty photos, a **FLIP** clone flight from what was clicked, a glass strip of all of them, keyboard ←/→/Esc; all overlays close with a wall-clock failsafe (rAF-throttle-proof) |
| Contact | magnetic email button + detail grid (contact / availability / socials / live IST clock) |

Reduced-motion is respected throughout (`prefers-reduced-motion`).

## GitHub profile README

This repo doubles as the GitHub profile repo (`dkadchha2845/dkadchha2845`:
its name matches the username), so the root `README.md` is what
github.com/dkadchha2845 shows. It is generated; these notes moved here.

Every panel is an animated SVG in this site's system (same fonts, colours,
wave, marquee, reveals) in `github-profile/assets/`, in a dark and a light
version that follow the viewer's GitHub theme. Text is converted to outlines,
because GitHub shows SVGs as `<img>`, which can't load web fonts. Image URLs
carry `?v=<content hash>` so a changed panel is never served from cache.

```bash
python3 -m venv .venv && .venv/bin/pip install -r tools/readme/requirements.txt
.venv/bin/python tools/readme/build.py   # rewrites README.md, github-profile/assets/, tools/readme/preview.html
```

Edit content in `tools/readme/build.py` (`REPOS`, `TOOLKIT`, marquee terms,
`DESCRIPTION`), never in the generated files. Preview both themes at
`http://localhost:4173/tools/readme/preview.html`. Fonts are fetched on first
run from the same CDNs the site uses and cached in `tools/readme/.cache/`
(gitignored). The name font (Rolih) is licensed for personal use only, so it is
not committed: put `Rolih Regular.otf` in `tools/readme/fonts/` (gitignored);
without it the name falls back to Clash Display.

When publishing, push changed assets before the README that points at them, so
raw.githubusercontent.com never serves an old panel under a new URL.

### GitHub stats box (live)

`01 / GitHub stats` is drawn **live on every load** by a Vercel function on
this site: `api/github-stats.py` serves
`https://www.dhrumilkadchha.in/api/github-stats?theme=dark|light` with
no-cache headers, rendering the same panel as `gh_stats()` in
`tools/readme/build.py`. The README's stats image points there.

- **Numbers:** with a `GITHUB_TOKEN` environment variable set in the Vercel
  project, it asks GitHub's API directly (at most once a minute per
  instance). Without one, it uses `github-profile/stats.json`, which the
  daily **Profile stats** Action (`.github/workflows/profile-stats.yml`)
  refreshes and commits as github-actions[bot]. Pull before pushing.
- **Speed:** Vercel's CDN keeps the last panel and serves it instantly
  (`Vercel-CDN-Cache-Control: max-age=5, stale-while-revalidate`), redrawing
  it in the background; GitHub's image proxy and browsers get `no-cache`.
- **Profile views:** the komarev.com counter only counts requests from
  GitHub's image proxy (`User-Agent: github-camo…`), so the README carries a
  hidden 1px komarev pixel next to the description; each README load counts
  one view. The endpoint only reads the count, so the box shows it as of its
  last redraw (a few seconds behind at most). The `X-Stats-Source` response header says whether the
  numbers came from GitHub live or from the saved `stats.json`.
- **Fallback:** if anything fails, it serves the last panel the Action drew.
- `vercel.json` skips site deploys for commits that only touch the README
  files, and keeps the function bundle small.

To make the numbers live (not daily): create a GitHub fine-grained token
with **Public repositories (read-only)** access and no extra permissions,
then add it in Vercel → dhrumil-portfolio → Settings → Environment
Variables as `GITHUB_TOKEN` (Production), and redeploy.

```bash
.venv/bin/python tools/readme/stats.py            # refresh stats.json + the fallback panels (uses `gh auth token`)
.venv/bin/python tools/readme/stats.py --offline  # redraw from the saved stats.json
```
