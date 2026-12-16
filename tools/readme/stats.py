"""Refresh the GitHub stats panel: fetch the numbers, save github-profile/stats.json,
redraw github-profile/assets/stats-{dark,light}.svg. The README is not touched (its
stats image URL is stable), so the daily Action only commits these three files.

    python tools/readme/stats.py            # fetch fresh numbers (needs gh auth or $GITHUB_TOKEN)
    python tools/readme/stats.py --offline  # redraw from the saved stats.json
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build      # noqa: E402
import ghstats    # noqa: E402


def main():
    prev = json.load(open(build.STATS_JSON)) if os.path.exists(build.STATS_JSON) else {}
    # views are counted live by api/github-stats.py on every load; reading them here would add a view a day
    s = prev if "--offline" in sys.argv else ghstats.fetch(build.USER, prev, views=False)
    os.makedirs(build.ASSETS, exist_ok=True)
    with open(build.STATS_JSON, "w") as f:
        json.dump(s, f, indent=1)
        f.write("\n")
    for theme in build.THEMES:
        build.write("stats", build.gh_stats(theme, s))
    sk = s["streak"]
    print(f"  {s['contributions_year']} contributions/yr · {s['commits_year']} commits · {s['repos']} repos · "
          f"{s['stars']} stars · {s['views']} views · streak {sk['current']} (best {sk['longest']}) · synced {s['synced']}")


if __name__ == "__main__":
    main()
