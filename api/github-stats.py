"""Live GitHub stats panel for the profile README (Vercel Python function).

GET /api/github-stats?theme=dark|light  ->  image/svg+xml, never cached

Every load draws the same panel as tools/readme/build.py:gh_stats, from:
  - GitHub's API, if GITHUB_TOKEN is set in the Vercel project (re-fetched at most once a minute),
  - else the stats.json the daily Action keeps fresh in the repo.
Profile views: when GitHub's image proxy loads this, its User-Agent is passed on to the counter
(which only counts github-camo requests), so each README load counts once; other requests just read it.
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


def current_stats(ua=None):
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
    v = ghstats.read_views(build.USER, ua)
    if v is not None:
        s["views"] = v
    return s


class handler(BaseHTTPRequestHandler):
    def _svg(self):
        q = parse_qs(urlparse(self.path).query)
        theme = q.get("theme", ["dark"])[0]
        theme = theme if theme in build.THEMES else "dark"
        try:
            return build.gh_stats(theme, current_stats(self.headers.get("User-Agent"))).render().encode()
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
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate, max-age=0")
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
