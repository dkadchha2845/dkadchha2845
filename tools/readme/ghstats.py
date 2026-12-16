"""Fetch the public GitHub numbers the profile README's stats panel shows.

    python tools/readme/stats.py     # fetch + redraw the stats panel (what the daily Action runs)

Only public data: public, non-fork repos for stars and languages, and the
contribution calendar as GitHub shows it on the profile. The token comes from
$GITHUB_TOKEN (the Action) or `gh auth token` (local).
"""
import datetime as dt
import json
import os
import re
import subprocess
import urllib.request
from concurrent.futures import ThreadPoolExecutor

API = "https://api.github.com/graphql"
VIEWS = "https://komarev.com/ghpvc/?username={user}"   # the same counter the README's hidden pixel feeds


def token():
    tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if tok:
        return tok
    return subprocess.run(["gh", "auth", "token"], capture_output=True, text=True, check=True).stdout.strip()


def gql(query, tok):
    req = urllib.request.Request(API, data=json.dumps({"query": query}).encode(),
                                 headers={"Authorization": f"bearer {tok}", "User-Agent": "profile-readme-stats"})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = json.load(r)
    if out.get("errors"):
        raise SystemExit(f"GitHub API error: {out['errors']}")
    return out["data"]


CAL = "contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}"


def streaks(days):
    """days: [(date, count)] sorted. Returns (current, cur_start, cur_end), (longest, start, end)."""
    best, run, start = (0, None, None), 0, None
    for d, c in days:
        if c > 0:
            run, start = run + 1, start if run else d
            if run > best[0]:
                best = (run, start, d)
        else:
            run = 0
    # current: today may still be empty, so start counting from yesterday in that case
    i = len(days) - 1
    if i >= 0 and days[i][1] == 0:
        i -= 1
    cur, end = 0, days[i][0] if i >= 0 else None
    while i >= 0 and days[i][1] > 0:
        cur, i = cur + 1, i - 1
    cs = days[i + 1][0] if cur else None
    return (cur, cs, end if cur else None), best


def profile_views(user, prev):
    """Read the view counter. Every answered read counts as a view, so our own reads are tallied and subtracted."""
    reads = prev.get("view_reads", 0)
    try:
        req = urllib.request.Request(VIEWS.format(user=user), headers={"User-Agent": "profile-readme-stats"})
        with urllib.request.urlopen(req, timeout=20) as r:
            svg = r.read().decode("utf-8", "replace")
    except Exception as e:                       # the counter being down never breaks the stats run
        print(f"  views: counter unreachable, kept previous value ({e})")
        return prev.get("views", 0), reads
    reads += 1
    nums = re.findall(r">\s*([\d,]+)\s*</text>", svg)
    if not nums:
        print("  views: could not read the counter, kept previous value")
        return prev.get("views", 0), reads
    return max(int(nums[-1].replace(",", "")) - reads, 0), reads


def read_views(user, camo_ua=None):
    """Live view count, or None if unreachable.

    The counter only adds a view when the request comes from GitHub's image proxy (User-Agent
    "github-camo..."). The live endpoint passes the proxy's own User-Agent through when GitHub's
    proxy is the one loading the stats image, so each real README load counts once; any other
    request only reads the number."""
    ua = camo_ua if camo_ua and camo_ua.startswith("github-camo") else "profile-readme-stats"
    try:
        req = urllib.request.Request(VIEWS.format(user=user), headers={"User-Agent": ua})
        with urllib.request.urlopen(req, timeout=4) as r:
            nums = re.findall(r">\s*([\d,]+)\s*</text>", r.read().decode("utf-8", "replace"))
        return int(nums[-1].replace(",", "")) if nums else None
    except Exception:
        return None


def fetch(user, prev=None, views=True):
    """views=False keeps the previous count (the live endpoint reads views on every load instead)."""
    prev = prev or {}
    tok = token()
    base_q = f"""query{{user(login:"{user}"){{
      createdAt
      repositories(ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false, first:100){{
        totalCount nodes{{stargazerCount languages(first:10, orderBy:{{field:SIZE, direction:DESC}}){{edges{{size node{{name}}}}}}}}}}
      contributionsCollection{{totalCommitContributions {CAL}}}
    }}}}"""

    def history(created):
        now_ = dt.datetime.now(dt.timezone.utc)
        aliases = "".join(
            f'y{y}:contributionsCollection(from:"{max(created, dt.datetime(y, 1, 1, tzinfo=dt.timezone.utc)).isoformat()}",'
            f'to:"{min(now_, dt.datetime(y, 12, 31, 23, 59, 59, tzinfo=dt.timezone.utc)).isoformat()}"){{{CAL}}}'
            for y in range(created.year, now_.year + 1))
        return gql(f'query{{user(login:"{user}"){{{aliases}}}}}', tok)["user"]

    # the yearly history needs the account's start date: with a saved one, ask both questions at once
    known = prev.get("created")
    if known:
        created = dt.datetime.fromisoformat(known + "T00:00:00+00:00")
        with ThreadPoolExecutor(2) as ex:
            fb, fh = ex.submit(gql, base_q, tok), ex.submit(history, created)
            base, hist = fb.result()["user"], fh.result()
        created = dt.datetime.fromisoformat(base["createdAt"].replace("Z", "+00:00"))
    else:
        base = gql(base_q, tok)["user"]
        created = dt.datetime.fromisoformat(base["createdAt"].replace("Z", "+00:00"))
        hist = history(created)
    now = dt.datetime.now(dt.timezone.utc)
    years = range(created.year, now.year + 1)

    every = {}
    for y in years:
        for w in hist[f"y{y}"]["contributionCalendar"]["weeks"]:
            for day in w["contributionDays"]:
                every[day["date"]] = day["contributionCount"]
    days = sorted(every.items())
    (cur, cs, ce), (best, bs, be) = streaks(days)

    cc = base["contributionsCollection"]
    weeks = [[(d["date"], d["contributionCount"], d["contributionLevel"]) for d in w["contributionDays"]]
             for w in cc["contributionCalendar"]["weeks"]]

    sizes = {}
    for r in base["repositories"]["nodes"]:
        for e in r["languages"]["edges"]:
            sizes[e["node"]["name"]] = sizes.get(e["node"]["name"], 0) + e["size"]
    total = sum(sizes.values()) or 1
    langs = [(n, round(100 * s / total, 1)) for n, s in sorted(sizes.items(), key=lambda kv: -kv[1])[:6]]

    views, reads = profile_views(user, prev) if views else (prev.get("views", 0), prev.get("view_reads", 0))
    return {
        "user": user,
        "synced": now.strftime("%Y-%m-%d"),
        "created": created.strftime("%Y-%m-%d"),
        "contributions_year": cc["contributionCalendar"]["totalContributions"],
        "commits_year": cc["totalCommitContributions"],
        "repos": base["repositories"]["totalCount"],
        "stars": sum(r["stargazerCount"] for r in base["repositories"]["nodes"]),
        "contributions_all": sum(every.values()),
        "streak": {"current": cur, "current_start": cs, "current_end": ce,
                   "longest": best, "longest_start": bs, "longest_end": be},
        "weeks": weeks,
        "languages": langs,
        "views": views,
        "view_reads": reads,
    }
