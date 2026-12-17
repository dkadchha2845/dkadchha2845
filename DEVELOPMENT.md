# Dhrumil Kadchha — Portfolio

Single-page portfolio for a UI/UX & product designer and photographer. Dark editorial
design with an orange accent, cinematic GSAP motion, a WebGL particle-wave hero,
real project case studies, and a photography archive (contact sheet + draggable
film reel) built from real photos with real EXIF.

**Stack:** vanilla HTML / CSS / JS (no build step) · GSAP + ScrollTrigger · Lenis smooth
scroll · Three.js — all via CDN.
**Fonts:** Clash Display (Fontshare) · Space Grotesk · Instrument Serif · Space Mono.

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
│   ├── about/portrait.jpg
│   ├── og/og-cover.jpg
│   └── archive/          # full-size photos (+ thumb/ auto-generated)
└── tools/build-archive.py
```

## Photography archive

Drop photos into `images/archive/` and run `python3 tools/build-archive.py`
(uses Pillow if present; falls back to `sips`). It extracts EXIF, measures
dimensions, writes grid thumbnails + blur placeholders, and regenerates
`data/archive.json`. The contact-sheet and film-reel markup in `index.html`
is generated from that catalogue (see git-less backups before regenerating).

## Motion / interaction map (`js/main.js`)

| System | Notes |
|---|---|
| Preloader + intro | char-split reveal; wall-clock failsafe — never stuck blank |
| Fit-to-width titles | `fitHeadlines()` — hero/section/contact never clip |
| WebGL hero | particle wave; GSAP quickTo mouse springs (fast bump + lagging wake), click ripple ring, camera dolly-in, scroll depth parallax |
| Sticky header | always visible; frosted glass + hairline after 40px; orange scroll-progress bar |
| Work | pinned horizontal track; 3D card tilt; case-study overlay per project |
| Archive | scatter→assemble contact sheet (function-based `fromTo`, resize-proof, pinned) + inertial draggable reel; every photo opens the lightbox via a **FLIP** clone flight |
| Lightbox | full-res + EXIF strip, keyboard ←/→/Esc; all overlays close with a wall-clock failsafe (rAF-throttle-proof) |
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
