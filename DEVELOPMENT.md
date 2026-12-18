# Dhrumil Kadchha — Portfolio

Single-page portfolio for a designer, developer and photographer. The art
direction is **"Darkroom / Transmission"**: the site plays like a tape on a
CRT (boot sequence, channel-numbered sections, on-screen read-outs), and the
signal red is a darkroom safelight, which ties the photography to the rest.

**Colours:** deep black `#080808`, white `#FFFFFF`, signal red `#E52525`
(plus steps between them). Two themes, both designed: *Lights off* (dark,
default) and *Lights on* (light). The CRT monitor, the boot and the
`/archive` exhibition stay dark objects in both.
**Fonts (unchanged):** Clash Display (display caps), Gambarino (editorial
sub-heads and leads), Satoshi (reading text), Space Mono (labels, read-outs),
Instrument Serif italic (the DK. mark and accents).
**Stack:** static HTML / CSS / JS (no build step on deploy) · GSAP +
ScrollTrigger · Lenis · raw WebGL · one React + TypeScript + Tailwind island.

---

## Run locally

```bash
python3 -m http.server 4173 --directory .
# → http://localhost:4173
```

A server is required (not `file://`): the scripts are ES modules. The server
caches, so hard-refresh (⌘⇧R) after edits, or bump the `?v=` in `index.html`.

### The React island (darkroom safelight)

`components/ui/scroll-gradient-reveal.tsx` is the ScrollGradientReveal
component, kept as supplied. `src/islands/darkroom.tsx` mounts it into
`#darkroom-root` with the black/white/red palette for the current theme (and
re-renders on `dk:theme`). Its bundle and the few Tailwind utilities it uses
are committed, so deploys need no build. After editing either folder:

```bash
npm install          # once
npm run islands      # → js/islands/darkroom.js + css/islands.css
npm run typecheck
```

The script is deliberately not called `build`, so Vercel keeps deploying the
site as static files. `css/islands.css` has no preflight; avoid naming your
own classes after Tailwind utilities (`block`, `visible`, `filter`, …).

---

## Structure

```
├── index.html               # all sections + case-study / lightbox overlays
├── css/site.css             # homepage design system (tokens for both themes) + sections
├── css/islands.css          # generated: Tailwind utilities for components/ui
├── css/style.css            # shared base for /archive (red/black/white tokens)
├── js/main.js               # orchestration: Lenis, reveals, nav, overlays, cursor
├── js/boot.js               # 00 boot: tape → red field → traced DK. → aperture; irisTo()
├── js/theme.js              # Lights off/on, saved; aperture view transition
├── js/lens.js               # 01 the CRT monitor: tri-tone dithered portrait + loupe (WebGL)
├── js/darkroom.js           # 02 the story over the safelight (prints, timer, lamp)
├── js/data.js               # case studies + build log (all public repos) — edit content here
├── js/islands/darkroom.js   # generated: React island bundle
├── components/ui/           # ScrollGradientReveal (TSX)
├── src/islands/             # island entry + Tailwind input
├── archive/                 # /archive exhibition (separate route)
├── images/work/             # cover plates (tools/covers), ?v=6
└── tools/                   # covers, archive and README generators
```

## Sections and their one signature interaction

| # | Section | Interaction | Where |
|---|---|---|---|
| 00 | Boot | VHS snow + OSD counter, the picture locks to a red field, DK. is traced then filled, a six-blade aperture opens. Full run once per session, ~0.9s after that, none with reduced motion | `js/boot.js` |
| 01 | Hero | Name rises with VHS echoes collapsing into it; the portrait monitor is a tri-tone dither and the cursor is a loupe that develops the real photo; the signal degrades as you scroll | `js/lens.js`, `heroIntro()` |
| 02 | Darkroom | ScrollGradientReveal is the safelight; prints multiply against it, so they only appear where the light has reached, and develop in that order; the portrait from the hero develops in the tray | island + `js/darkroom.js` |
| 03 | Work | Case slots wipe in through stepped bands; build log rows expand with facts and links | `buildScroll()`, `renderBuilds()` |
| 04 | About | Manifesto line reveal, design/product/code diagram draws itself | `buildScroll()` |
| 05 | Experience | A red rail fills down the timeline as you read; numbers count up | `buildScroll()` |
| 06 | Archive | Contact sheet scatters then develops (pinned); FLIP lightbox; aperture into `/archive` | `buildScroll()`, `initLightbox()` |
| 07 | Contact | Magnetic mail bar, copy button, test-card footer | `initContactBits()` |

Hardening kept from before: the page can never stay blank (`html.js` gating +
`fx-failsafe` + wall clocks), every overlay closes on a wall clock as well as
on its tween, and reduced motion gets all content without the motion.

## Photography archive

Drop photos into `images/archive/` and run `python3 tools/build-archive.py`
(uses Pillow if present; falls back to `sips`). It extracts EXIF, measures
dimensions, writes grid thumbnails + blur placeholders, and regenerates
`data/archive.json`. The contact-sheet markup in `index.html` is generated
from that catalogue.

## Work covers

`python3 tools/covers/build.py && sh tools/covers/render.sh` (needs the dev
server on :4173 and Chrome). The plates are drawn in the site's three colours
and numbered in the homepage order. Bump `?v=` in `index.html` and
`js/data.js` when they change.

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
