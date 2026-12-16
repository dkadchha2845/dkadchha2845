"""Text -> SVG outline paths, so the README art renders in the site's real fonts.

GitHub shows README images as <img>, and an SVG inside <img> cannot load web
fonts. So every word is shaped with HarfBuzz (real kerning) and drawn as
outlines from the font files with fontTools.
"""
from __future__ import annotations

import os
import urllib.request

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get("FONT_CACHE") or os.path.join(HERE, ".cache", "fonts")   # FONT_CACHE: e.g. /tmp on Vercel
REPO = os.path.dirname(os.path.dirname(HERE))

# The same files the live site loads (Fontshare + Google Fonts), plus local ones.
FONT_SOURCES = {
    "ClashDisplay-500.ttf": "https://cdn.fontshare.com/wf/2GQIT54GKQY3JRFTSHS4ARTRNRQISSAA/3CIP5EBHRRHE5FVQU3VFROPUERNDSTDF/JTSL5QESUXATU47LCPUNHZQBDDIWDOSW.ttf",
    "ClashDisplay-600.ttf": "https://cdn.fontshare.com/wf/FPDAZ2S6SW4QMSRIIKNNGTPM6VIXYMKO/5HNPQ453FRLIQWV2FNOBUU3FKTDZQVSG/Z3MGHFHX6DCTLQ55LJYRJ5MDCZPMFZU6.ttf",
    "Gambarino-400.ttf": "https://cdn.fontshare.com/wf/ZINX7PW4XMYISLZAZKYY4QHYYHYNPKAV/Z54IGKTR4PBLA5KTYL3IDQZHFQPJJVNZ/6KBHT5NXCZVM6GHTPKGIR6DXZLQAYIFK.ttf",
    "SpaceMono-400.ttf": "https://fonts.gstatic.com/s/spacemono/v17/i7dPIFZifjKcF5UAWdDRUEY.ttf",
    "SpaceMono-700.ttf": "https://fonts.gstatic.com/s/spacemono/v17/i7dMIFZifjKcF5UAWdDRaPpZYFI.ttf",
    "Satoshi-Regular.ttf": "https://cdn.fontshare.com/wf/TTX2Z3BF3P6Y5BQT3IV2VNOK6FL22KUT/7QYRJOI3JIMYHGY6CH7SOIFRQLZOLNJ6/KFIAZD4RUMEZIYV6FQ3T3GP5PDBDB6JY.ttf",
    "Satoshi-Medium.ttf": "https://cdn.fontshare.com/wf/P2LQKHE6KA6ZP4AAGN72KDWMHH6ZH3TA/ZC32TK2P7FPS5GFTL46EU6KQJA24ZYDB/7AHDUZ4A7LFLVFUIFSARGIWCRQJHISQP.ttf",
    "InstrumentSerif-Italic.ttf": os.path.join(REPO, "fonts", "InstrumentSerif-Italic.ttf"),
}


def font_path(name: str) -> str:
    """Return a cached copy of a font, fetching it on first use."""
    os.makedirs(CACHE, exist_ok=True)
    dest = os.path.join(CACHE, name)
    if os.path.exists(dest):
        return dest
    src = FONT_SOURCES[name]
    if src.startswith("http"):
        print(f"  fetching {name}")
        with urllib.request.urlopen(src) as r, open(dest, "wb") as f:
            f.write(r.read())
    else:
        if not os.path.exists(src):
            raise SystemExit(f"Missing font {name}: install it or place it in {CACHE}")
        with open(src, "rb") as s, open(dest, "wb") as f:
            f.write(s.read())
    return dest


def num(v: float) -> str:
    s = f"{v:.1f}"
    if s.endswith(".0"):
        s = s[:-2]
    return "0" if s == "-0" else s


class Face:
    def __init__(self, name: str):
        path = name if os.path.isabs(name) else font_path(name)
        self.name = name
        self.tt = TTFont(path)
        self.upem = self.tt["head"].unitsPerEm
        self.glyphs = self.tt.getGlyphSet()
        self.order = self.tt.getGlyphOrder()
        self.cmap = self.tt.getBestCmap()
        with open(path, "rb") as f:
            self.hb = hb.Font(hb.Face(f.read()))
        os2 = self.tt["OS/2"]
        self.cap = (getattr(os2, "sCapHeight", 0) or int(self.upem * 0.7)) / self.upem
        if ord("H") in self.cmap:  # trust the drawn H over the header (display fonts often lie)
            from fontTools.pens.boundsPen import BoundsPen
            bp = BoundsPen(self.glyphs)
            self.glyphs[self.cmap[ord("H")]].draw(bp)
            if bp.bounds:
                self.cap = bp.bounds[3] / self.upem
        self.xh = (getattr(os2, "sxHeight", 0) or int(self.upem * 0.5)) / self.upem

    def shape(self, text: str, size: float, track: float = 0.0):
        """Glyphs as (gid, x, dy) plus the run width. track is letter-spacing in em."""
        for ch in text:
            if ch != " " and ord(ch) not in self.cmap:
                raise ValueError(f"{self.name} has no glyph for {ch!r} in {text!r}")
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.hb, buf, {"kern": True, "liga": True})
        k = size / self.upem
        x, out = 0.0, []
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            out.append((info.codepoint, x + pos.x_offset * k, -pos.y_offset * k, info.cluster))
            x += pos.x_advance * k + track * size
        width = x - (track * size if out else 0)
        return out, width

    def width(self, text: str, size: float, track: float = 0.0) -> float:
        return self.shape(text, size, track)[1]

    def glyph_d(self, gid: int, x: float, y: float, size: float) -> str:
        k = size / self.upem
        pen = SVGPathPen(self.glyphs, ntos=num)
        self.glyphs[self.order[gid]].draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
        return pen.getCommands()

    # ---- emitters -------------------------------------------------------
    def _origin(self, text, x, size, track, anchor):
        glyphs, w = self.shape(text, size, track)
        if anchor == "middle":
            x -= w / 2
        elif anchor == "end":
            x -= w
        return glyphs, w, x

    def path(self, text, x, y, size, track=0.0, anchor="start", **attrs):
        """Whole run as one <path>. Returns (svg, width)."""
        glyphs, w, x0 = self._origin(text, x, size, track, anchor)
        d = "".join(self.glyph_d(g, x0 + gx, y + gy, size) for g, gx, gy, _ in glyphs)
        return f"<path d=\"{d}\"{attr_str(attrs)}/>", w

    def chars(self, text, x, y, size, track=0.0, anchor="start", each=None, **attrs):
        """One <path> per visible glyph, so each letter can be animated.

        each(i, ch) -> dict of extra attributes for the i-th visible glyph.
        Returns (svg, width, boxes) where boxes are (x0, x1) per visible glyph.
        """
        glyphs, w, x0 = self._origin(text, x, size, track, anchor)
        parts, boxes, i = [], [], 0
        for gi, (g, gx, gy, cl) in enumerate(glyphs):
            d = self.glyph_d(g, x0 + gx, y + gy, size)
            if not d:
                continue
            nxt = glyphs[gi + 1][1] if gi + 1 < len(glyphs) else w
            extra = dict(attrs)
            if each:
                extra.update(each(i, text[cl]))
            parts.append(f"<path d=\"{d}\"{attr_str(extra)}/>")
            boxes.append((x0 + gx, x0 + nxt))
            i += 1
        return "".join(parts), w, boxes


def attr_str(attrs: dict) -> str:
    out = []
    for k, v in attrs.items():
        if v is None:
            continue
        k = {"cls": "class"}.get(k, k).replace("_", "-")
        out.append(f' {k}="{v}"')
    return "".join(out)


def wrap(face: Face, text: str, size: float, max_w: float, track: float = 0.0):
    """Greedy word wrap measured with real advances."""
    lines, cur = [], ""
    for word in text.split(" "):
        trial = f"{cur} {word}".strip()
        if cur and face.width(trial, size, track) > max_w:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines


def flow(segments, max_w):
    """Wrap mixed runs. segments: [(face, size, text, attrs)].

    Returns lines; each line is a list of (face, size, text, attrs, x_offset).
    Words of one segment stay in one run per line, so kerning is kept.
    """
    words = []  # (seg_index, word)
    for si, (_, _, text, _) in enumerate(segments):
        for wd in text.split(" "):
            if wd:
                words.append((si, wd))

    def measure(line_words):
        runs = []
        for si, wd in line_words:
            if runs and runs[-1][0] == si:
                runs[-1][1].append(wd)
            else:
                runs.append([si, [wd]])
        x, out = 0.0, []
        for idx, (si, wds) in enumerate(runs):
            face, size, _, attrs = segments[si]
            txt = " ".join(wds)
            if idx > 0:
                x += face.width(" ", size) if " " in face.cmap.values() or 32 in face.cmap else size * 0.25
            out.append((face, size, txt, attrs, x))
            x += face.width(txt, size)
        return out, x

    lines, cur = [], []
    for item in words:
        trial = cur + [item]
        if cur and measure(trial)[1] > max_w:
            lines.append(measure(cur)[0])
            cur = [item]
        else:
            cur = trial
    if cur:
        lines.append(measure(cur)[0])
    return lines
