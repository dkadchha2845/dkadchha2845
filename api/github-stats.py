"""Live GitHub stats panel for the profile README (Vercel Python function).

GET /api/github-stats?theme=dark|light  ->  image/svg+xml, never cached

Every load draws the same panel as tools/readme/build.py:gh_stats, from:
  - GitHub's API, if GITHUB_TOKEN is set in the Vercel project (re-fetched at most once a minute),
  - else the stats.json the daily Action keeps fresh in the repo.
Speed: Vercel's CDN keeps the last panel and answers instantly, redrawing in the background at most
every few seconds (stale-while-revalidate); GitHub's image CDN does the same with a 10 s window.
Profile views are counted by a hidden komarev pixel in the README (loaded by GitHub's proxy); this only
reads the count, so a panel shows the count as of its last redraw.
Anything failing falls back to the last panel the Action drew, never a broken image.
"""
import json
import os
import sys
import time
import traceback
import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

os.environ.setdefault("FONT_CACHE", "/tmp/readme-fonts")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools", "readme"))

import build      # noqa: E402
import ghstats    # noqa: E402

RAW = f"https://raw.githubusercontent.com/{build.USER}/{build.USER}/main/github-profile/"
TTL = 60          # seconds between GitHub API fetches on a warm instance
_cache = {"at": 0.0, "stats": None, "source": "saved"}


def saved_stats():
    """The Action's latest numbers (from the repo, so they're fresh even between deploys)."""
    try:
        with urllib.request.urlopen(RAW + "stats.json", timeout=4) as r:
            return json.load(r)
    except Exception:
        with open(build.STATS_JSON) as f:
            return json.load(f)


def current_stats():
    if time.time() - _cache["at"] > TTL or _cache["stats"] is None:
        base = saved_stats()
        try:
            if os.environ.get("GITHUB_TOKEN"):
                _cache["stats"], _cache["source"] = ghstats.fetch(build.USER, base, views=False), "live"
            else:
                _cache["stats"], _cache["source"] = base, "saved (no GITHUB_TOKEN)"
        except Exception:
            traceback.print_exc()
            _cache["stats"], _cache["source"] = _cache["stats"] or base, "saved (GitHub fetch failed)"
        _cache["at"] = time.time()
    s = dict(_cache["stats"])
    v = ghstats.read_views(build.USER)
    if v is not None:
        s["views"] = v
    return s


class handler(BaseHTTPRequestHandler):
    def _svg(self):
        q = parse_qs(urlparse(self.path).query)
        theme = q.get("theme", ["dark"])[0]
        theme = theme if theme in build.THEMES else "dark"
        try:
            return build.gh_stats(theme, current_stats()).render().encode()
        except Exception:
            traceback.print_exc()
            try:
                with urllib.request.urlopen(RAW + f"assets/stats-{theme}.svg", timeout=4) as r:
                    return r.read()
            except Exception:
                with open(os.path.join(build.ASSETS, f"stats-{theme}.svg"), "rb") as f:
                    return f.read()

    def _send(self, body, with_body=True):
        self.send_response(200)
        self.send_header("Content-Type", "image/svg+xml; charset=utf-8")
        # Vercel's CDN: serve the cached panel at once, refresh it in the background when older than 5 s
        self.send_header("Vercel-CDN-Cache-Control", "max-age=5, stale-while-revalidate=31536000")
        # GitHub's image CDN (in front of its camo proxy): keep it 10 s, then serve the cached copy while
        # it fetches a fresh one, so visitors get it from an edge near them; browsers always revalidate
        self.send_header("Cache-Control", "public, max-age=0, s-maxage=10, stale-while-revalidate=86400")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Stats-Source", _cache["source"])   # live | saved (...): which numbers this panel shows
        self.end_headers()
        if with_body:
            self.wfile.write(body)

    def do_GET(self):
        self._send(self._svg())

    def do_HEAD(self):
        self._send(self._svg(), with_body=False)
