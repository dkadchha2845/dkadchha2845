#!/usr/bin/env python3
"""Build the GitHub profile README for github.com/dkadchha2845.

Every panel is an animated SVG drawn in the portfolio's own system: warm black
#0c0c0a, cream ink, orange #ff4d00, Clash Display headlines, Space Mono labels,
Gambarino for the voice, Satoshi for reading, Instrument Serif for the DK. mark.
Each panel is written twice, dark and light, and the README picks one with
<picture> so it follows the viewer's GitHub theme.

    python3 tools/readme/build.py      # -> github-profile/README.md + assets/

The motion mirrors the site: preloader curtain, char-split headline rises, the
orange particle wave, the marquee, line-mask reveals, odometer numbers, outline
to fill contact title, and the drifting photo reel. All of it is CSS inside the
SVG (GitHub allows that in <img>) and it stops under prefers-reduced-motion.
"""
from __future__ import annotations

import datetime as _dt
import hashlib
import json
import base64
import io
import math
import os

from PIL import Image, ImageOps

from svgtext import REPO, Face, flow, num, wrap

OUT = os.path.join(REPO, "github-profile")
ASSETS = os.path.join(OUT, "assets")
PREVIEW = os.path.join(os.path.dirname(os.path.abspath(__file__)), "preview.html")
# The portfolio repo is also the profile repo: it is named after the username, so its
# root README.md is what github.com/<user> shows. Panels are served from github-profile/assets/.
USER = "dkadchha2845"
RAW = f"https://raw.githubusercontent.com/{USER}/{USER}/main/github-profile/assets/"
SITE = "https://www.dhrumilkadchha.in"
VIEWS_PIXEL = f"https://komarev.com/ghpvc/?username={USER}"   # counts profile views; read back by ghstats.py
GH = f"https://github.com/{USER}"

W = 1200
PAD = 64
EASE = "cubic-bezier(.22,1,.36,1)"
EASE_IO = "cubic-bezier(.76,0,.24,1)"

THEMES = {
    "dark": dict(
        bg="#0c0c0a", soft="#131310", ink="#eae6dd", dim="#8f8c83", acc="#ff4d00", acc_t="#ff4d00",
        line="#eae6dd", line_o=0.14, soft_o=0.08, curtain="#080807", on_acc="#0c0c0a",
        green="#79f25e", glow=0.16, dots=1.0, card_o=0.028,
    ),
    "light": dict(
        bg="#f3f0e9", soft="#ebe7de", ink="#0c0c0a", dim="#66625a", acc="#ff4d00", acc_t="#e04400",
        line="#0c0c0a", line_o=0.16, soft_o=0.08, curtain="#e3ded3", on_acc="#0c0c0a",
        green="#1f9e46", glow=0.12, dots=0.85, card_o=0.035,
    ),
}

CLASH = Face("ClashDisplay-600.ttf")
CLASH5 = Face("ClashDisplay-500.ttf")
GAMB = Face("Gambarino-400.ttf")
MONO = Face("SpaceMono-400.ttf")
MONOB = Face("SpaceMono-700.ttf")
SANS = Face("Satoshi-Regular.ttf")
SANSM = Face("Satoshi-Medium.ttf")
SERIF = Face("InstrumentSerif-Italic.ttf")


# ---------------------------------------------------------------- document
def an(name, dur, delay=0.0, ease=EASE, tail="both"):
    return f"animation:{name} {dur}s {ease} {delay:.2f}s {tail}"


def tb(origin="50% 50%"):
    return f"transform-box:fill-box;transform-origin:{origin}"


def st(*parts):
    return ";".join(p for p in parts if p)


class Doc:
    def __init__(self, w, h, theme, title, desc):
        self.w, self.h, self.theme, self.t = w, h, theme, THEMES[theme]
        self.title, self.desc = title, desc
        self.defs, self.body, self.css = [], [], []
        self.kfs = {}
        self.boxed = False      # True: clip to a rounded box and draw its hairline frame
        self.n = 0

    def uid(self, p="c"):
        self.n += 1
        return f"{p}{self.n}"

    def kf(self, name, body):
        self.kfs[name] = body
        return name

    def add(self, *s):
        self.body.extend(s)

    def clip_circle(self, cx, cy, r):
        cid = self.uid("k")
        self.defs.append(f'<clipPath id="{cid}"><circle cx="{num(cx)}" cy="{num(cy)}" r="{num(r)}"/></clipPath>')
        return cid

    def clip(self, x, y, w, h):
        cid = self.uid("k")
        self.defs.append(f'<clipPath id="{cid}"><rect x="{num(x)}" y="{num(y)}" width="{num(w)}" height="{num(h)}"/></clipPath>')
        return cid

    # shared keyframes
    def rise(self, px):
        return self.kf(f"r{int(px)}", f"from{{transform:translateY({int(px)}px)}}")

    def fadeup(self, px=24):
        return self.kf(f"u{int(px)}", f"from{{opacity:0;transform:translateY({int(px)}px)}}")

    def fade(self):
        return self.kf("fd", "from{opacity:0}")

    def growx(self):
        return self.kf("gx", "from{transform:scaleX(0)}")

    def line(self, x1, y1, x2, y2, soft=False, extra=""):
        t = self.t
        o = t["soft_o"] if soft else t["line_o"]
        return (f'<path d="M{num(x1)} {num(y1)}H{num(x2)}" stroke="{t["line"]}" stroke-opacity="{o}"'
                f' stroke-width="1"{extra}/>' if y1 == y2 else
                f'<path d="M{num(x1)} {num(y1)}V{num(y2)}" stroke="{t["line"]}" stroke-opacity="{o}" stroke-width="1"{extra}/>')

    def render(self):
        css = (
            "".join(self.css)
            + "".join(f"@keyframes {k}{{{v}}}" for k, v in self.kfs.items())
            + "@media (prefers-reduced-motion:reduce){*{animation:none!important}}"
        )
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" role="img" aria-labelledby="t d">'
            f"<title id=\"t\">{esc(self.title)}</title><desc id=\"d\">{esc(self.desc)}</desc>"
            f"<style>{css}</style><defs>{''.join(self.defs)}{self._box_defs()}</defs>{self._body()}</svg>"
        )

    def _box_defs(self):
        return f'<clipPath id="boxclip"><path d="{box_path(self.w, self.h, True, True, 0)}"/></clipPath>' if self.boxed else ""

    def _body(self):
        body = "".join(self.body)
        if not self.boxed:
            return body
        t = self.t
        return (f'<g clip-path="url(#boxclip)">{body}</g>'
                f'<path d="{box_path(self.w, self.h, True, True, 0.5)}" fill="none" stroke="{t["line"]}" stroke-opacity="{t["line_o"] * 1.8}"/>')


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def plate(d, top=False, bottom=False):
    """Panel background. top/bottom round those corners, for the first/last panel of a framed section."""
    t = d.t
    if not (top or bottom):
        d.add(f'<rect width="{d.w}" height="{d.h}" fill="{t["bg"]}"/>')
        return
    d.add(f'<path d="{box_path(d.w, d.h, top, bottom, 0)}" fill="{t["bg"]}"/>')


FR = 24          # frame corner radius


def box_path(w, h, top, bottom, inset):
    """Closed outline of a panel with optionally rounded top and/or bottom corners."""
    i, r = inset, FR - inset
    p = f"M{num(i)} {num(h - i - r) if bottom else num(h)}"
    if top:
        p += f"V{num(i + r)}A{num(r)} {num(r)} 0 0 1 {num(i + r)} {num(i)}H{num(w - i - r)}A{num(r)} {num(r)} 0 0 1 {num(w - i)} {num(i + r)}"
    else:
        p += f"V0H{num(w - i)}"
    if bottom:
        p += f"V{num(h - i - r)}A{num(r)} {num(r)} 0 0 1 {num(w - i - r)} {num(h - i)}H{num(i + r)}A{num(r)} {num(r)} 0 0 1 {num(i)} {num(h - i - r)}"
    else:
        p += f"V{num(h)}H{num(i)}"
    return p + "Z"


def frame(d, top=False, bottom=False):
    """Hairline edge of a framed section; side lines run through middle panels so the box reads as one."""
    t, w, h, r = d.t, d.w, d.h, FR - 0.5
    if top and bottom:
        dd = box_path(w, h, True, True, 0.5)
    elif top:
        dd = f"M0.5 {h}V{FR}A{r} {r} 0 0 1 {FR} 0.5H{num(w - FR)}A{r} {r} 0 0 1 {num(w - .5)} {FR}V{h}"
    elif bottom:
        dd = f"M0.5 0V{num(h - FR)}A{r} {r} 0 0 0 {FR} {num(h - .5)}H{num(w - FR)}A{r} {r} 0 0 0 {num(w - .5)} {num(h - FR)}V0"
    else:
        dd = f"M0.5 0V{h}M{num(w - .5)} 0V{h}"
    d.add(f'<path d="{dd}" fill="none" stroke="{t["line"]}" stroke-opacity="{t["line_o"] * 1.8}"/>')


def brackets(d, inset=22, arm=16):
    """Spec-sheet crop marks, as on the work covers."""
    t, w, h, i, a = d.t, d.w, d.h, inset, arm
    p = (f"M{i} {i + a}V{i}H{i + a}M{w - i - a} {i}H{w - i}V{i + a}"
         f"M{w - i} {h - i - a}V{h - i}H{w - i - a}M{i + a} {h - i}H{i}V{h - i - a}")
    d.add(f'<path d="{p}" fill="none" stroke="{t["dim"]}" stroke-opacity=".55" stroke-width="1"/>')


# ---------------------------------------------------------------- glyph art
def star4(cx, cy, r):
    """The marquee's ✦."""
    return (f"M{num(cx)} {num(cy - r)}Q{num(cx)} {num(cy)} {num(cx + r)} {num(cy)}"
            f"Q{num(cx)} {num(cy)} {num(cx)} {num(cy + r)}Q{num(cx)} {num(cy)} {num(cx - r)} {num(cy)}"
            f"Q{num(cx)} {num(cy)} {num(cx)} {num(cy - r)}Z")


def star5(cx, cy, r):
    pts = []
    for i in range(10):
        rr = r if i % 2 == 0 else r * 0.45
        a = -math.pi / 2 + i * math.pi / 5
        pts.append(f"{num(cx + rr * math.cos(a))} {num(cy + rr * math.sin(a))}")
    return "M" + "L".join(pts) + "Z"


def arrow_ne(cx, cy, s):
    return (f"M{num(cx - s)} {num(cy + s)}L{num(cx + s)} {num(cy - s)}"
            f"M{num(cx - s * 0.35)} {num(cy - s)}H{num(cx + s)}V{num(cy + s * 0.35)}")


def arrow_e(cx, cy, s):
    return (f"M{num(cx - s)} {num(cy)}H{num(cx + s)}"
            f"M{num(cx + s * 0.4)} {num(cy - s * 0.6)}L{num(cx + s)} {num(cy)}L{num(cx + s * 0.4)} {num(cy + s * 0.6)}")


def arrow_loop(d, cx, cy, s, color, delay=0.0, kind="ne", width=1.8):
    """Arrow that blurs out along its direction, then grows back from the centre of its circle.

    Blur is a cross-fade between a sharp copy and a pre-blurred copy (static SVG filter), so it
    works in every browser, including ones without CSS filter support on SVG elements.
    """
    if "arrowblur" not in d.kfs:
        d.defs.append('<filter id="ablur" x="-60%" y="-60%" width="220%" height="220%">'
                      '<feGaussianBlur stdDeviation="1.4"/></filter>')
        d.kfs["arrowblur"] = "from{}"
    k = 1.7 if kind == "ne" else 2.0
    dx, dy = (s * k, -s * k) if kind == "ne" else (s * k, 0)
    ein, eout = "cubic-bezier(.5,0,.75,0)", "cubic-bezier(.16,1,.3,1)"
    key = f"{kind}{int(s * 10)}"
    move = d.kf(f"ag{key}",
                f"0%,58%{{transform:translate(0,0) scale(1);opacity:1;animation-timing-function:{ein}}}"
                f"72%{{transform:translate({num(dx)}px,{num(dy)}px) scale(1);opacity:0}}"
                f"72.5%{{transform:translate(0,0) scale(.3);opacity:0;animation-timing-function:{eout}}}"
                f"94%,100%{{transform:translate(0,0) scale(1);opacity:1}}")
    sharp = d.kf("as",
                 f"0%,58%{{opacity:1;animation-timing-function:{ein}}}66%,76%{{opacity:0;animation-timing-function:{eout}}}92%,100%{{opacity:1}}")
    soft = d.kf("ab",
                f"0%,58%{{opacity:0;animation-timing-function:{ein}}}66%,76%{{opacity:1;animation-timing-function:{eout}}}92%,100%{{opacity:0}}")
    p = arrow_ne(cx, cy, s) if kind == "ne" else arrow_e(cx, cy, s)
    stroke = (f'd="{p}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" '
              f'stroke-linejoin="round"')
    loop = lambda name: an(name, 4.2, delay, "linear", "infinite")
    return (f'<g style="{st(loop(move), tb("50% 50%"))}">'
            f'<path {stroke} filter="url(#ablur)" style="opacity:0;{loop(soft)}"/>'
            f'<path {stroke} style="{loop(sharp)}"/></g>')


def label(d, x, y, text, delay=0.0, size=16):
    """'01 / MANIFESTO' with the orange lead-in rule (.about__index)."""
    t = d.t
    cap = MONO.cap * size
    ly = y - cap / 2
    rule = (f'<path d="M{num(x)} {num(ly)}H{num(x + 40)}" stroke="{t["acc"]}" stroke-width="1.5" '
            f'style="{st(an(d.growx(), 0.9, delay), tb("0 50%"))}"/>')
    txt, w = MONO.path(text.upper(), x + 54, y, size, 0.14, fill=t["dim"],
                       style=an(d.fadeup(10), 0.9, delay + 0.15))
    return rule + txt, 54 + w


def odometer(d, face, text, x, y, size, color, delay=0.0, track=0.0):
    """Rolls each digit up into place (the preloader count, as numbers)."""
    glyphs, w = face.shape(text, size, track)
    defs = d.__dict__.setdefault("_odo", {})   # digit shapes shared by every counter in the panel
    lh = size * 1.0
    out = []
    cap = face.cap * size
    cid = d.clip(x - 10, y - cap - size * 0.12, w + 40, cap + size * 0.3)
    k = 0
    for gi, (gid, gx, gy, cl) in enumerate(glyphs):
        ch = text[cl]
        nx = glyphs[gi + 1][1] if gi + 1 < len(glyphs) else w
        cx = x + (gx + nx) / 2
        if ch.isdigit():
            target = int(ch)
            seq = [(target + 1 + j) % 10 for j in range(10)]  # one full turn, ending on target
            col = []
            for j, dg in enumerate(seq):
                key = (face.name, size, dg)
                if key not in defs:
                    did = d.uid("g")
                    dgw = face.width(str(dg), size)
                    dd = face.glyph_d(face.shape(str(dg), size)[0][0][0], -dgw / 2, 0, size)
                    d.defs.append(f'<path id="{did}" d="{dd}"/>')
                    defs[key] = did
                yy = y - (len(seq) - 1 - j) * lh
                col.append(f'<use href="#{defs[key]}" xlink:href="#{defs[key]}" x="{num(cx)}" y="{num(yy)}"/>')
            dist = (len(seq) - 1) * lh
            name = d.rise(dist)
            out.append(f'<g fill="{color}" style="{an(name, 1.9 + 0.12 * k, delay + 0.06 * k, "cubic-bezier(.16,1,.3,1)")}">{"".join(col)}</g>')
            k += 1
        else:
            dd = face.glyph_d(gid, x + gx, y + gy, size)
            out.append(f'<path d="{dd}" fill="{color}" style="{an(d.fadeup(size * 0.5), 0.9, delay + 0.5)}"/>')
    return f'<g clip-path="url(#{cid})">{"".join(out)}</g>', w


RES = 1.4  # raster density vs. the SVG canvas (README shows panels at ~0.7x, so ~2x on retina)


def jpeg_uri(path, size, q=80):
    size = (round(size[0] * RES / 2), round(size[1] * RES / 2))
    im = Image.open(path).convert("RGB")
    im = ImageOps.fit(im, size, Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=q, optimize=True, progressive=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


# ---------------------------------------------------------------- panels
FONTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")


NAME_FONT = "Rolih Regular.otf"   # licensed per-user; kept out of git (see .gitignore)


def name_face():
    """The wordmark face: tools/readme/fonts/NAME_FONT, else Clash Display."""
    path = os.path.join(FONTS_DIR, NAME_FONT)
    if os.path.isfile(path):
        return Face(path), 0.0
    print(f"  ! {NAME_FONT} not in tools/readme/fonts/ - using Clash Display for the name")
    return CLASH, -0.015



NAME, NAME_TRACK = name_face()

# Intro timeline: no curtain. The page colour is there from frame 0; the name
# rises in place while the glow blooms and the wave flows in from the left.
T_CHAR, D_CHAR, STAGGER = 0.05, 0.7, 0.035
T_BG = 0.1                        # glow + wave start
T_META = 0.45                     # role / place lines

ROLES = [["Full-Stack Developer (SDE)", "Generative AI Engineer"],
         ["AI/ML & Agentic AI Engineer", "Product Designer"]]
PLACE = ["Bengaluru, India", "IST · UTC+05:30"]


def hero(theme):
    word = "DHRUMIL KADCHHA"
    S = (W - 2 * PAD) / NAME.width(word, 100, NAME_TRACK) * 100
    cap = NAME.cap * S
    meta_y, meta_lh, ms = 70, 28, 17
    yb = meta_y + meta_lh + 62 + cap          # name baseline
    H = int(yb + 70)                           # the wave fills what's under the name
    d = Doc(W, H, theme, "Dhrumil Kadchha",
            "Full-Stack Developer (SDE), Generative AI Engineer, AI/ML and Agentic AI Engineer, Product Designer. "
            "Bengaluru, India.")
    t = d.t
    d.boxed = True
    plate(d)

    # cursor-glow bloom, drifting
    d.defs.append(f'<radialGradient id="glow"><stop offset="0" stop-color="{t["acc"]}" stop-opacity="{t["glow"]}"/>'
                  f'<stop offset="1" stop-color="{t["acc"]}" stop-opacity="0"/></radialGradient>')
    drift = d.kf("drift", "from{transform:translate(-60px,16px)}to{transform:translate(50px,-24px)}")
    bloom = d.kf("bloom", "from{opacity:0;transform:scale(.7)}")
    d.add(f'<g style="{st(an(bloom, 1.6, T_BG), tb("50% 50%"))}">'
          f'<ellipse cx="840" cy="{num(yb - cap * 0.3)}" rx="470" ry="{num(H * 0.5)}" fill="url(#glow)" '
          f'style="{an(drift, 9, 0, "ease-in-out", "infinite alternate")}"/></g>')

    # orange particle wave (the WebGL hero, as a dot field) rising behind the name
    rows, period, bands = 11, 2.6, 12
    y_top, y_bot = yb - cap * 0.9, H + 30
    dots = [[] for _ in range(bands)]
    for r in range(rows):
        f = r / (rows - 1)
        y = y_top + (y_bot - y_top) * f ** 1.5
        gap = 13 + 18 * f
        rad = 0.8 + 1.5 * f
        amp = 3 + 14 * f
        d.kf(f"w{r}", f"from{{transform:translateY({num(-amp)}px)}}to{{transform:translateY({num(amp)}px)}}")
        d.css.append(f".w{r}{{animation:w{r} {period}s ease-in-out infinite alternate}}")
        n = int(W / gap) + 3
        for c in range(n):
            x = W / 2 + (c - n // 2) * gap
            ridge = 70 * (1 - f) ** 0.8 * math.exp(-((x - 820) / 250) ** 2)
            yy = y - ridge - 30 * (x / W) * (1 - f)
            o = (0.2 + 0.7 * f) * (0.3 + 0.7 * min(1.0, x / 640 + f * 0.8)) * t["dots"]
            if o < 0.05:
                continue
            ph = (x / W) * 2 * math.pi * 1.5 + f * 2 * math.pi * 0.85
            delay = -(ph % (2 * math.pi)) / (2 * math.pi) * period * 2
            b = min(bands - 1, max(0, int(x / W * bands)))
            dots[b].append(f'<circle class="w{r}" cx="{num(x)}" cy="{num(yy)}" r="{num(rad)}" fill-opacity="{o:.2f}" style="animation-delay:{delay:.2f}s"/>')
    # the wave flows in left to right: each vertical band fades up a beat after the last
    flow = d.kf("flow", "from{opacity:0;transform:translateY(26px)}")
    d.add(f'<g fill="{t["acc"]}">' + "".join(
        f'<g style="{an(flow, 1.3, T_BG + b * 0.07)}">{"".join(band)}</g>' for b, band in enumerate(dots) if band) + "</g>")

    # meta row: roles on the left, place on the right
    fd = d.fadeup(-12)
    for li, pair in enumerate(ROLES):
        x, parts = PAD, []
        yy = meta_y + li * meta_lh
        for pi, role in enumerate(pair):
            if pi:
                sep, sw = MONO.path("/", x + 14, yy, ms, fill=t["acc"])
                parts.append(sep)
                x += 14 + sw + 14
            p, w = MONO.path(role.upper(), x, yy, ms, 0.1, fill=t["dim"])
            parts.append(p)
            x += w
        d.add(f'<g style="{an(fd, 0.9, T_META + li * 0.08)}">{"".join(parts)}</g>')
    for li, s in enumerate(PLACE):
        p, _ = MONO.path(s.upper(), W - PAD, meta_y + li * meta_lh, ms, 0.1, "end", fill=t["dim"])
        d.add(f'<g style="{an(fd, 0.9, T_META + 0.05 + li * 0.08)}">{p}</g>')

    # the name: one line, fit to the measure, char-split rise inside a line mask
    cid = d.clip(0, yb - cap - 0.12 * S, W, cap + 0.24 * S)
    rise = d.rise(cap * 1.25)
    glyphs, _, _ = NAME.chars(word, PAD, yb, S, NAME_TRACK,
                              each=lambda i, ch: {"style": an(rise, D_CHAR, T_CHAR + i * STAGGER)},
                              fill=t["ink"])
    d.add(f'<g clip-path="url(#{cid})">{glyphs}</g>')
    return d


def marquee(theme, items, name, outline=False, reverse=False, speed=58, size=40, accent_words=(), heading=None):
    SH = 112
    top = 164 if heading else 0
    H = top + SH
    d = Doc(W, H, theme, heading[0] if heading else name, " · ".join(items))
    t = d.t
    d.boxed = True
    plate(d)
    if heading:
        lab, title, meta = heading
        lp, _ = label(d, PAD, 64, lab, 0.1)
        cid = d.clip(0, 72, W, 60)
        tp, _ = GAMB.path(title, PAD, 116, 38, fill=t["ink"])
        d.add(lp, f'<g clip-path="url(#{cid})"><g style="{an(d.rise(50), 1, 0.25)}">{tp}</g></g>')
        for i, m in enumerate(meta):
            mp, _ = MONO.path(m, W - PAD, 92 + i * 24, 13, 0.14, "end",
                              fill=t["acc_t"] if i == 0 else t["dim"], style=an(d.fadeup(12), 0.9, 0.4 + i * 0.08))
            d.add(mp)
    base = top + SH / 2 + CLASH.cap * size / 2
    gap = 34
    parts, x = [], 0.0
    for it in items:
        is_acc = it in accent_words
        face = GAMB if is_acc else CLASH
        txt = it if is_acc else it.upper()
        sz = size * 1.12 if is_acc else size
        if outline and not is_acc:
            p, w = face.path(txt, x, base, sz, 0.02, fill="none", stroke=t["ink"], stroke_width="1.1")
        else:
            p, w = face.path(txt, x, base, sz, 0.02 if not is_acc else 0, fill=t["acc"] if is_acc else t["ink"])
        parts.append(p)
        x += w + gap
        parts.append(f'<path d="{star4(x + 9, top + SH / 2, 10)}" fill="{t["acc"]}"/>')
        x += 18 + gap
    gw = x
    group = "".join(parts)
    copies = math.ceil(W / gw) + 1
    tiles = "".join(f'<g transform="translate({num(i * gw)} 0)">{group}</g>' for i in range(copies))
    mv = d.kf("mq" + ("r" if reverse else ""),
              f"from{{transform:translateX({num(-gw) if reverse else 0}px)}}to{{transform:translateX({0 if reverse else num(-gw)}px)}}")
    strip = f'<g style="{an(mv, round(gw / speed, 2), 0, "linear", "infinite")}">{tiles}</g>'
    d.add(strip)
    if heading:
        d.add(d.line(1, top + 0.5, W - 1, top + 0.5))
    return d


def chip_width(text):
    return int(22 + MONOB.width(text, 14, 0.14) + 16 + 40 + 6)


def chip_group(d, text, idx, kind="ne", ox=0.0, oy=0.0):
    """The pill button (label + orange arrow circle), 52 tall, drawn at (ox, oy)."""
    t, H = d.t, 52
    Wc = chip_width(text)
    txt, _ = MONOB.path(text, ox + 22, oy + H / 2 + MONOB.cap * 14 / 2, 14, 0.14, fill=t["ink"])
    cx, cy = ox + Wc - 6 - 20, oy + H / 2
    cid = d.clip_circle(cx, cy, 19)
    return (f'<rect x="{num(ox + .5)}" y="{num(oy + .5)}" width="{Wc - 1}" height="{H - 1}" rx="{H / 2 - .5}" fill="{t["bg"]}" stroke="{t["line"]}" stroke-opacity="{t["line_o"] * 1.8}"/>'
            + txt + f'<circle cx="{num(cx)}" cy="{num(cy)}" r="20" fill="{t["acc"]}"/>'
            f'<g clip-path="url(#{cid})">{arrow_loop(d, cx, cy, 5.5, t["on_acc"], 1.2 + idx * 0.35, kind)}</g>')


def chip(theme, text, idx, kind="ne"):
    d = Doc(chip_width(text), 52, theme, text, f"{text} link")
    d.add(chip_group(d, text, idx, kind))
    return d


def work_more(theme):
    """Foot of the work box: the centred 'View all repositories' button."""
    H = 132
    d = Doc(W, H, theme, "View all repositories", "View all repositories on GitHub")
    plate(d, bottom=True)
    frame(d, bottom=True)
    text = "VIEW ALL REPOSITORIES"
    d.add(f'<g style="{an(d.fadeup(12), 0.9, 0.2)}">{chip_group(d, text, 5, "ne", (W - chip_width(text)) / 2, 30)}</g>')
    return d


def about(theme):
    d0 = Doc(W, 10, theme, "", "")
    t = d0.t
    # measure the manifesto first
    col_x, col_w = 468, W - 468 - PAD
    size, lh = 40, 50
    segs = [
        (GAMB, size, "I'm a designer who believes the best interfaces feel inevitable — and a photographer who "
                     "knows the best frames are never planned. Two crafts, one obsession:", {"fill": t["ink"]}),
        (GAMB, size, "noticing what others miss.", {"fill": t["acc"]}),
    ]
    lines = flow(segs, col_w)
    top = 134
    first = top + GAMB.cap * size + 6
    y_text_end = first + (len(lines) - 1) * lh
    body = ("I design products end to end, then build them: interfaces, design systems and the full stack "
            "behind them. Lately that means agentic AI, RAG, and tools that explain their own numbers.")
    blines = wrap(SANS, body, 20, col_w - 20)
    y_body = y_text_end + 92
    y_meta = y_body + (len(blines) - 1) * 31 + 74
    img_h = 460
    H = int(max(y_meta + 64, top + img_h + 74) + 54)

    d = Doc(W, H, theme, "01 / Manifesto",
            "I'm a designer who believes the best interfaces feel inevitable, and a photographer who knows the best "
            "frames are never planned. Two crafts, one obsession: noticing what others miss.")
    t = d.t
    plate(d)
    brackets(d)
    lab, _ = label(d, PAD, 84, "01 / Manifesto", 0.1)
    d.add(lab)

    # portrait with the clip-path curtain + settle
    img_w = int(img_h * 3 / 4)
    uri = jpeg_uri(os.path.join(REPO, "images/about/portrait.jpg"), (img_w * 2, img_h * 2), 70)
    pcid = d.clip(PAD, top, img_w, img_h)
    settle = d.kf("settle", "from{transform:scale(1.18)}")
    breathe = d.kf("breathe", "from{transform:scale(1)}to{transform:scale(1.045)}")
    curtain = d.kf("curt", "from{transform:scaleY(1)}to{transform:scaleY(0)}")
    d.add(f'<g clip-path="url(#{pcid})"><g style="{st(an(breathe, 14, 2.2, "ease-in-out", "infinite alternate"), tb())}">'
          f'<g style="{st(an(settle, 1.8, 0.2), tb())}">'
          f'<image href="{uri}" x="{PAD}" y="{top}" width="{img_w}" height="{img_h}" preserveAspectRatio="xMidYMid slice"/></g></g></g>'
          f'<rect x="{PAD - 2}" y="{top - 2}" width="{img_w + 4}" height="{img_h + 4}" fill="{t["bg"]}" style="transform:scaleY(0);{st(an(curtain, 1.3, 0.2, EASE_IO), tb("50% 100%"))}"/>')
    cap, _ = SANS.path("Dhrumil Kadchha · Bengaluru · 2026", PAD, top + img_h + 34, 16, fill=t["dim"],
                       style=an(d.fadeup(10), 0.9, 1.1))
    d.add(cap)

    # manifesto: line-mask reveals
    for i, line in enumerate(lines):
        yb = first + i * lh
        cid = d.clip(col_x - 6, yb - GAMB.cap * size - 12, col_w + 40, lh + 6)
        parts = [face.path(txt, col_x + xo, yb, sz, **attrs)[0] for face, sz, txt, attrs, xo in line]
        d.add(f'<g clip-path="url(#{cid})"><g style="{an(d.rise(lh + 8), 1.1, 0.3 + i * 0.09)}">{"".join(parts)}</g></g>')

    # what I do
    wl, _ = MONO.path("WHAT I DO", col_x, y_body - 38, 13, 0.14, fill=t["dim"])
    bparts = [SANS.path(b, col_x, y_body + i * 31, 20, fill=t["dim"])[0] for i, b in enumerate(blines)]
    d.add(f'<g style="{an(d.fadeup(20), 1, 0.3 + len(lines) * 0.09 + 0.1)}">{wl}{"".join(bparts)}</g>')

    # meta row
    meta = [("BASED IN", "Bengaluru, India"), ("FOCUS", "Product · Code · Lens"), ("NOW", "B.Tech CSE ’27, DSU")]
    d.add(d.line(col_x, y_meta - 46, W - PAD, y_meta - 46, extra=f' style="{st(an(d.growx(), 1.2, 0.9), tb("0 50%"))}"'))
    cw = col_w / 3
    for i, (k, v) in enumerate(meta):
        x = col_x + i * cw
        a, _ = MONO.path(k, x, y_meta - 6, 13, 0.14, fill=t["dim"])
        b, _ = GAMB.path(v, x, y_meta + 26, 21, fill=t["ink"])
        d.add(f'<g style="{an(d.fadeup(18), 1, 1.0 + i * 0.1)}">{a}{b}</g>')
    return d


STATS = [("10K+", "Students on Blends"), ("20+", "Colleges onboarded"),
         ("2025", "NASA Space Apps|Global Nominee"), ("60", "Frames in the archive")]


def stats(theme):
    H = 236
    d = Doc(W, H, theme, "By the numbers",
            "10K+ students on Blends. 20+ colleges onboarded. NASA Space Apps 2025 Global Nominee. 60 frames in the archive.")
    t = d.t
    plate(d)
    x0, x1, y0, y1 = PAD, W - PAD, 34, H - 34
    cw = (x1 - x0) / 4
    d.add(f'<rect x="{x0 + .5}" y="{y0 + .5}" width="{x1 - x0 - 1}" height="{y1 - y0 - 1}" fill="none" stroke="{t["line"]}" stroke-opacity="{t["line_o"]}"/>')
    for i in range(1, 4):
        d.add(d.line(x0 + i * cw, y0, x0 + i * cw, y1))
    for i, (n, lab) in enumerate(STATS):
        cx = x0 + i * cw + 30
        od, w = odometer(d, CLASH, n, cx, y0 + 92, 62, t["acc"], 0.25 + i * 0.14, -0.02)
        d.add(od)
        if i == 2:
            spin = d.kf("tw", "0%,80%{transform:rotate(0) scale(1)}90%{transform:rotate(72deg) scale(1.25)}100%{transform:rotate(144deg) scale(1)}")
            d.add(f'<path d="{star5(cx + w + 22, y0 + 72, 11)}" fill="{t["acc"]}" style="{st(an(spin, 5, 2.4, "ease-in-out", "infinite"), tb())}"/>')
        for j, ln in enumerate(lab.split("|")):
            p, _ = MONO.path(ln.upper(), cx, y0 + 134 + j * 22, 13, 0.1, fill=t["dim"],
                             style=an(d.fadeup(12), 0.9, 0.7 + i * 0.14))
            d.add(p)
    return d


def section_head(theme, lab, title, meta, sub, desc, framed=False):
    S = 196
    cap = CLASH.cap * S
    yb = 100 + 34 + cap
    H = int(yb + 58)
    d = Doc(W, H, theme, lab, desc)
    t = d.t
    plate(d, top=framed)
    if framed:
        frame(d, top=True)
    else:
        brackets(d)
    lp, _ = label(d, PAD, 84, lab, 0.1)
    d.add(lp)
    cid = d.clip(0, yb - cap - 0.06 * S, W, cap + 0.12 * S)
    rise = d.rise(S)
    g, tw, _ = CLASH.chars(title, PAD - 6, yb, S, -0.015,
                           each=lambda i, ch: {"style": an(rise, 1.15, 0.25 + i * 0.06)}, fill=t["ink"])
    d.add(f'<g clip-path="url(#{cid})">{g}</g>')
    top = yb - cap
    for i, m in enumerate(meta):
        p, _ = MONO.path(m, W - PAD, top + 14 + i * 24, 14, 0.14, "end",
                         fill=t["acc_t"] if i == 0 else t["dim"], style=an(d.fadeup(12), 0.9, 0.6 + i * 0.08))
        d.add(p)
    sl = sub
    for i, s in enumerate(sl):
        yy = yb - (len(sl) - 1 - i) * 34
        cid = d.clip(W - PAD - 470, yy - 26, 480, 36)
        p, _ = GAMB.path(s, W - PAD, yy, 26, anchor="end", fill=t["ink"])
        d.add(f'<g clip-path="url(#{cid})"><g style="{an(d.rise(38), 1, 0.7 + i * 0.08)}">{p}</g></g>')
    if not framed:
        d.add(d.line(PAD, H - 0.5, W - PAD, H - 0.5, extra=f' style="{st(an(d.growx(), 1.4, 0.4), tb("0 50%"))}"'))
    return d


PROJECTS = [
    dict(id="blends-website", num="001", title="Blends", desc="Designing a campus event discovery platform from the ground up.",
         tags=["Product", "Web", "System"], href=f"{SITE}/#work"),
    dict(id="traffic-ai", num="002", title="Traffic AI", desc="Orchestrating city traffic with autonomous agentic AI.",
         tags=["AI", "Dashboard", "DataViz"], href=f"{GH}/Traffic.AI"),
    dict(id="meteor-madness", num="003", title="Meteor Madness", desc="Simulating asteroid impacts with real NASA data.",
         tags=["DataViz", "Simulation", "NASA"], href=f"{GH}/Meteor-Madness-NASA-Space-Apps-2025-NULL-and-Void",
         badge="Global Nominee"),
    dict(id="blends-app", num="004", title="Blends App", desc="Prototyping the campus event experience, screen by screen.",
         tags=["Mobile", "Prototype", "iOS"], href=f"{SITE}/#work"),
]


def work_card(theme, p, idx):
    Wc, H = 600, 604
    d = Doc(Wc, H, theme, f"{p['num']} {p['title']}", f"{p['title']}: {p['desc']}")
    t = d.t
    plate(d)
    m = 24
    iw, ih = Wc - 2 * m, int((Wc - 2 * m) * 10 / 16)
    uri = jpeg_uri(os.path.join(REPO, f"images/work/{p['id']}-wide.jpg"), (iw * 2, ih * 2), 80)
    base = 0.15 + idx * 0.12
    cid = d.clip(m, m, iw, ih)
    settle = d.kf("zoom", "from{transform:scale(1.08)}")
    curtain = d.kf("curt", "from{transform:scaleY(1)}to{transform:scaleY(0)}")
    d.defs.append('<linearGradient id="sheen" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>'
                  '<stop offset=".5" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>')
    sweep = d.kf("sweep", f"0%,70%{{transform:translateX(-260px) skewX(-18deg)}}100%{{transform:translateX({iw + 260}px) skewX(-18deg)}}")
    d.add(f'<g clip-path="url(#{cid})"><g style="{st(an(settle, 1.6, base + 0.1), tb())}">'
          f'<image href="{uri}" x="{m}" y="{m}" width="{iw}" height="{ih}" preserveAspectRatio="xMidYMid slice"/></g>'
          f'<rect x="{m - 200}" y="{m}" width="200" height="{ih}" fill="url(#sheen)" style="{an(sweep, 7, 3 + idx * 0.6, "ease-in-out", "infinite")}"/></g>'
          f'<rect x="{m - 2}" y="{m - 2}" width="{iw + 4}" height="{ih + 4}" fill="{t["bg"]}" style="transform:scaleY(0);{st(an(curtain, 1.1, base, EASE_IO), tb("50% 0%"))}"/>')
    d.add(f'<rect x="{m + .5}" y="{m + .5}" width="{iw - 1}" height="{ih - 1}" fill="none" stroke="{t["line"]}" stroke-opacity="{t["soft_o"]}"/>')
    if p.get("badge"):
        bt = f"{p['badge'].upper()}"
        bw = MONO.width(bt, 12, 0.1) + 52
        bx, by = m + 18, m + 18
        btxt, _ = MONO.path(bt, bx + 36, by + 20.5, 12, 0.1, fill=t["acc"])
        d.add(f'<g style="{an(d.fadeup(10), 0.8, base + 1.0)}"><rect x="{bx}" y="{by}" width="{num(bw)}" height="30" rx="15" fill="#0c0c0a" fill-opacity=".85" stroke="{t["acc"]}"/>'
              f'<path d="{star5(bx + 19, by + 15, 7)}" fill="{t["acc"]}"/>{btxt}</g>')

    y = m + ih + 26
    d.add(d.line(m, y, Wc - m, y, extra=f' style="{st(an(d.growx(), 1.1, base + 0.5), tb("0 50%"))}"'))
    title, _ = GAMB.path(p["title"], m, y + 58, 40, -0.015, fill=t["ink"])
    nm, _ = MONO.path(p["num"], Wc - m, y + 30, 14, 0.14, "end", fill=t["acc_t"])
    dl = wrap(SANS, p["desc"], 19, iw - 60)
    desc = "".join(SANS.path(s, m, y + 96 + i * 28, 19, fill=t["dim"])[0] for i, s in enumerate(dl))
    tags, tx = [], m
    ty = y + 96 + 28 + 32
    for tg in p["tags"]:
        tw = MONO.width(tg.upper(), 12, 0.1) + 28
        tt, _ = MONO.path(tg.upper(), tx + 14, ty + 20, 12, 0.1, fill=t["dim"])
        tags.append(f'<rect x="{num(tx + .5)}" y="{ty + .5}" width="{num(tw - 1)}" height="29" rx="14.5" fill="none" stroke="{t["line"]}" stroke-opacity="{t["line_o"]}"/>{tt}')
        tx += tw + 8
    acx = Wc - m - 20
    acid = d.clip_circle(acx, ty + 15, 18.5)
    arrow = (f'<circle cx="{acx}" cy="{ty + 15}" r="19.5" fill="none" stroke="{t["acc"]}"/>'
             f'<g clip-path="url(#{acid})">{arrow_loop(d, acx, ty + 15, 5, t["acc"], 2 + idx * 0.4, "ne", 1.6)}</g>')
    d.add(f'<g style="{an(d.fadeup(18), 1, base + 0.6)}">{title}{nm}</g>',
          f'<g style="{an(d.fadeup(18), 1, base + 0.72)}">{desc}</g>',
          f'<g style="{an(d.fadeup(14), 1, base + 0.84)}">{"".join(tags)}{arrow}</g>')
    d.h = H = int(ty + 30 + m + 6)
    d.body[0] = f'<rect width="{Wc}" height="{H}" fill="{t["bg"]}"/>'
    return d


REPOS = [
    dict(name="AegisAI", repo="AegisAI", kicker="Agentic AI · Public safety",
         desc="A digital investigator, not a scam classifier. Give it an SMS, a URL, an APK, audio or a live "
              "call, and a graph of specialised agents investigates it, correlates it against a "
              "fraud-intelligence graph and explains the risk, with a source for every claim.",
         facts=[("Loop", "Investigate → correlate → score → explain"), ("Agents", "LangGraph + a NetworkX intel graph"),
                ("Tests", "84 passing, audited in the open")],
         tags=["Python", "LangGraph", "FastAPI", "Next.js"]),
    dict(name="Traffic.AI", repo="Traffic.AI", kicker="Multi-agent AI · Smart city",
         desc="A traffic command center for Bengaluru: live WebSocket telemetry across 9+ junctions, "
              "emergency green-wave corridors for ambulances, and a RAG assistant over the city's "
              "traffic history.",
         facts=[("Vision", "YOLOv8 vehicle and queue detection"), ("Forecast", "30-minute congestion projections"),
                ("Assistant", "RAG over traffic history")],
         tags=["React", "FastAPI", "Supabase", "YOLOv8"]),
    dict(name="FinWise", repo="FinWise", kicker="LLM · Explainable fintech",
         desc="Upload a bank statement, get plain-English answers about your money. The LLM explains but "
              "never calculates: analytics compute every number, and a verifier checks each amount "
              "before you see it.",
         facts=[("Categoriser", "97.2% accuracy, 49% fewer tokens"), ("Q&A", "Accuracy 25% → 90% with typed tools"),
                ("Anomalies", "15 of 15 planted anomalies found")],
         tags=["FastAPI", "React", "LLM", "Tool calling"]),
]


def repo_slug(r):
    return "repo-" + "".join(c if c.isalnum() else "-" for c in r["repo"].lower())


def repo_card(theme, r, idx):
    t = THEMES[theme]
    x0, x1 = PAD, W - PAD
    ip = 44
    L, R = x0 + ip, x0 + ip + 560 + 64
    rw = x1 - ip - R
    y0 = 18
    head_y = y0 + 58
    name_y = head_y + 66
    dl = wrap(SANS, r["desc"], 18, 560)
    desc_top = name_y + 44
    desc_end = desc_top + (len(dl) - 1) * 28
    fact_top = head_y + 26
    fh = 66
    facts_end = fact_top + len(r["facts"]) * fh
    tag_y = max(desc_end + 34, facts_end + 10)
    y1 = tag_y + 30 + 36
    H = int(y1 + 18)
    d = Doc(W, H, theme, r["name"], f"{r['name']}: {r['desc']}")
    plate(d)
    frame(d)
    base = 0.1
    d.defs.append(f'<radialGradient id="cg" cx="1" cy="0" r="1"><stop offset="0" stop-color="{t["acc"]}" stop-opacity=".09"/>'
                  f'<stop offset=".55" stop-color="{t["acc"]}" stop-opacity="0"/></radialGradient>')
    d.add(f'<g style="{an(d.fade(), 1, base)}"><rect x="{x0 + .5}" y="{y0 + .5}" width="{x1 - x0 - 1}" height="{num(y1 - y0 - 1)}" rx="22" '
          f'fill="url(#cg)" stroke="{t["line"]}" stroke-opacity="{t["line_o"] * 1.6}"/></g>')
    n, nw = MONO.path(f"{idx + 1:03d}", L, head_y, 13, 0.14, fill=t["dim"])
    k, _ = MONO.path(r["kicker"].upper(), L + nw + 22, head_y, 13, 0.14, fill=t["acc_t"])
    nm, _ = GAMB.path(r["name"], L, name_y, 56, -0.01, fill=t["ink"])
    cid = d.clip(L - 4, name_y - 56, 620, 74)
    desc = "".join(SANS.path(ln, L, desc_top + i * 28, 18, fill=t["dim"])[0] for i, ln in enumerate(dl))
    d.add(f'<g style="{an(d.fadeup(12), 0.9, base + 0.15)}">{n}{k}</g>',
          f'<g clip-path="url(#{cid})"><g style="{an(d.rise(70), 1.1, base + 0.2)}">{nm}</g></g>',
          f'<g style="{an(d.fadeup(14), 0.9, base + 0.35)}">{desc}</g>')
    for i, (fl, fv) in enumerate(r["facts"]):
        fy = fact_top + i * fh
        lp, _ = MONO.path(fl.upper(), R, fy + 24, 12, 0.14, fill=t["dim"])
        vp, _ = SANS.path(fv, R, fy + 50, 18, fill=t["ink"])
        d.add(d.line(R, fy + .5, R + rw, fy + .5, extra=f' style="{st(an(d.growx(), 1.1, base + 0.3 + i * 0.1), tb("0 50%"))}"'),
              f'<g style="{an(d.fadeup(10), 0.9, base + 0.4 + i * 0.1)}">{lp}{vp}</g>')
    tx, tags = L, []
    for tg in r["tags"]:
        tw = MONO.width(tg.upper(), 12, 0.1) + 28
        tt, _ = MONO.path(tg.upper(), tx + 14, tag_y + 20, 12, 0.1, fill=t["dim"])
        tags.append(f'<rect x="{num(tx + .5)}" y="{tag_y + .5}" width="{num(tw - 1)}" height="29" rx="14.5" fill="none" stroke="{t["line"]}" stroke-opacity="{t["line_o"] * 1.4}"/>{tt}')
        tx += tw + 8
    acx, acy = x1 - ip - 20, tag_y + 15
    vt, _ = MONOB.path("VIEW REPO", acx - 20 - 14, acy + MONOB.cap * 6, 12, 0.14, "end", fill=t["ink"])
    acid = d.clip_circle(acx, acy, 19)
    arrow = (f'<circle cx="{acx}" cy="{acy}" r="20" fill="{t["acc"]}"/>'
             f'<g clip-path="url(#{acid})">{arrow_loop(d, acx, acy, 5.5, t["on_acc"], 1.6 + idx * 0.3)}</g>')
    d.add(f'<g style="{an(d.fadeup(10), 0.9, base + 0.55)}">{"".join(tags)}{vt}{arrow}</g>')
    return d


LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dk-logo.png")   # chrome DK mark
REEL = ["p001", "p014", "p027", "p033", "p047", "p008", "p021", "p039"]


def archive(theme):
    """03 / Photo archives: a centred 'Captures' title, an endless reel of real frames, and the way in."""
    lab_y = 84
    TS = 64                                    # 'Captures' size, Gambarino like the repo names
    cap = GAMB.cap * TS
    title_y = lab_y + 30 + cap
    fh = 236                                   # frame height
    fy = title_y + 62                          # reel top (holes sit 22px above)
    btn_y = fy + fh + 12 + 8 + 36
    foot_y = btn_y + 52 + 40                    # footer hairline (the README's sign-off lives here now)
    foot_text_y = foot_y + 44
    H = int(foot_text_y + 38)
    d = Doc(W, H, theme, "04 / Photo archives",
            "Captures: 60 frames from the photo archive, three ways to view (Orbit, Scatter, Flow). Enter the archive.")
    t = d.t
    d.boxed = True
    plate(d)
    # soft bloom behind the title
    d.defs.append(f'<radialGradient id="ag"><stop offset="0" stop-color="{t["acc"]}" stop-opacity="{t["glow"] * 0.8}"/>'
                  f'<stop offset="1" stop-color="{t["acc"]}" stop-opacity="0"/></radialGradient>')
    d.add(f'<ellipse cx="{PAD + 160}" cy="{num(title_y - cap / 2)}" rx="420" ry="120" fill="url(#ag)" style="{an(d.fade(), 1.6, 0.1)}"/>')
    lp, _ = label(d, PAD, lab_y, "04 / Photo archives", 0.1)
    d.add(lp)

    # title, left-aligned under the label, letters rising in a line mask
    tw = GAMB.width("Captures", TS, -0.01)
    cid = d.clip(0, title_y - cap - 0.3 * TS, W, cap + 0.55 * TS)
    rise = d.rise(TS)
    glyphs, _, _ = GAMB.chars("Captures", PAD - 2, title_y, TS, -0.01,
                              each=lambda i, ch: {"style": an(rise, 1.0, 0.2 + i * 0.045)}, fill=t["ink"])
    d.add(f'<g clip-path="url(#{cid})">{glyphs}</g>')

    # the reel: every frame defined once, two copies scrolling end to end so the loop never shows a seam
    frames, x = [], 0.0
    for pid in REEL:
        path = os.path.join(REPO, f"images/archive/thumb/{pid}.jpg")
        im = Image.open(path)
        fw = round(fh * im.width / im.height)
        frames.append((x, fw, jpeg_uri(path, (fw * 2, fh * 2), 74)))
        x += fw + 16
    total = x
    for i, (fx, fw, uri) in enumerate(frames):
        d.defs.append(f'<image id="f{i}" href="{uri}" width="{fw}" height="{fh}" preserveAspectRatio="xMidYMid slice"/>')
    copies = math.ceil(W / total) + 1
    reel = [f'<use href="#f{i}" xlink:href="#f{i}" x="{num(c * total + fx)}" y="{num(fy)}"/>'
            for c in range(copies) for i, (fx, fw, uri) in enumerate(frames)]
    hg = total / round(total / 22)            # hole pitch that divides the loop exactly: no jump on repeat
    holes = [f'<rect x="{num(k * hg + 4)}" y="{num(hy)}" width="11" height="8" rx="2"/>'
             for k in range(int(copies * total / hg) + 1) for hy in (fy - 22, fy + fh + 12)]
    mv = d.kf("reel", f"from{{transform:translateX(0)}}to{{transform:translateX({num(-total)}px)}}")
    d.defs.append(f'<linearGradient id="rf" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>'
                  f'<stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
                  f'<mask id="rm" maskUnits="userSpaceOnUse" x="0" y="{num(fy - 30)}" width="{W}" height="{fh + 60}">'
                  f'<rect x="0" y="{num(fy - 30)}" width="{W}" height="{fh + 60}" fill="url(#rf)"/></mask>')
    # frames rest muted; as each one slides through the centre it comes up to full colour
    # (an <img> SVG gets no hover, so the centre of the reel stands in for the pointer)
    ry0, rh = fy - 30, fh + 60
    d.defs.append(f'<filter id="ds" filterUnits="userSpaceOnUse" x="0" y="{num(ry0)}" width="{W}" height="{rh}">'
                  f'<feColorMatrix type="saturate" values=".18"/>'
                  f'<feComponentTransfer><feFuncR type="linear" slope=".86"/><feFuncG type="linear" slope=".86"/>'
                  f'<feFuncB type="linear" slope=".86"/></feComponentTransfer></filter>'
                  f'<linearGradient id="sg" x1="0" x2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/>'
                  f'<stop offset=".42" stop-color="#fff"/><stop offset=".58" stop-color="#fff"/>'
                  f'<stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient>'
                  f'<mask id="sm" maskUnits="userSpaceOnUse" x="0" y="{num(ry0)}" width="{W}" height="{rh}">'
                  f'<rect x="0" y="{num(ry0)}" width="{W}" height="{rh}" fill="url(#sg)"/></mask>')
    move = an(mv, round(total / 38, 1), 0, "linear", "infinite")
    d.add(f'<g mask="url(#rm)"><g style="{an(d.fadeup(30), 1.4, 0.45)}">'
          f'<g fill="{t["ink"]}" fill-opacity=".16"><g style="{move}">{"".join(holes)}</g></g>'
          f'<g filter="url(#ds)"><g style="{move}">{"".join(reel)}</g></g>'
          f'<g mask="url(#sm)"><g style="{move}">{"".join(reel)}</g></g></g></g>')

    # the way in, centred under the reel
    text = "ENTER THE ARCHIVE"
    d.add(f'<g style="{an(d.fadeup(12), 0.9, 0.8)}">{chip_group(d, text, 6, "ne", (W - chip_width(text)) / 2, btn_y)}</g>')

    # footer: sign-off on the left, the chrome DK mark on the right
    d.add(d.line(PAD, foot_y, W - PAD, foot_y, extra=f' style="{st(an(d.growx(), 1.2, 0.9), tb("0 50%"))}"'))
    left, _ = SANS.path("© 2026 Dhrumil Kadchha — Bengaluru, India", PAD, foot_text_y, 15, fill=t["dim"])
    lh = 44
    with Image.open(LOGO) as im:
        lw = lh * im.width / im.height
    with open(LOGO, "rb") as f:
        uri = "data:image/png;base64," + base64.b64encode(f.read()).decode()
    ly = foot_text_y - SANS.cap * 15 / 2 - lh / 2
    logo = (f'<image href="{uri}" x="{num(W - PAD - lw)}" y="{num(ly)}" '
            f'width="{num(lw)}" height="{lh}"/>')
    d.add(f'<g style="{an(d.fade(), 1, 1.1)}">{left}{logo}</g>')
    return d


def contact(theme):
    d0 = THEMES[theme]
    S = 118
    cap = CLASH.cap * S
    l1 = 80 + 58 + cap
    l2 = l1 + 0.95 * S
    l3 = l2 + 0.95 * S
    pill_y = l3 + 66
    grid_y = pill_y + 76 + 64
    grid_h = 176
    foot_y = grid_y + grid_h + 54
    H = int(foot_y + 84)
    d = Doc(W, H, theme, "04 / Contact",
            "Let's create together. dhrumilkadchha@gmail.com. Open for freelance and collaborations. "
            "Instagram @photos.labyrinth, LinkedIn, X. Bengaluru, IST (UTC+05:30).")
    t = d.t
    plate(d)
    d.boxed = True
    lp, _ = label(d, PAD, 84, "04 / Contact", 0.1)
    d.add(lp)

    fill_in = d.kf("fi", "from{fill-opacity:0;stroke-opacity:1}to{fill-opacity:1;stroke-opacity:0}")
    rise = d.rise(S)
    k = 0
    for word, yb in (("LET'S", l1), ("TOGETHER", l3)):
        cid = d.clip(0, yb - cap - 0.08 * S, W, cap + 0.16 * S)
        off = k

        def each(i, ch, off=off):
            return {"style": f"{an(rise, 1.1, 0.25 + (off + i) * 0.05)},{an(fill_in, 0.7, 1.0 + (off + i) * 0.07, 'ease')}"}

        g, _, boxes = CLASH.chars(word, W / 2, yb, S, -0.015, "middle", each=each, fill=t["ink"],
                                  stroke=t["ink"], stroke_width="1.4", stroke_opacity="0")
        k += len(boxes)
        d.add(f'<g clip-path="url(#{cid})">{g}</g>')
    ss = S * 0.86
    cid = d.clip(0, l2 - GAMB.cap * ss * 1.4, W, ss * 1.5)
    cr, _ = GAMB.path("create", W / 2, l2, ss, -0.01, "middle", fill=t["acc"])
    d.add(f'<g clip-path="url(#{cid})"><g style="{an(d.rise(ss * 1.2), 1.2, 0.55)}">{cr}</g></g>')

    # email pill: orange fill rises, text flips to dark
    mail = "dhrumilkadchha@gmail.com"
    mw = GAMB.width(mail, 25, 0.04)
    pw, ph = mw + 120, 76
    px, py = W / 2 - pw / 2, pill_y
    ty = py + ph / 2 + GAMB.xh * 25 / 2 + 3
    ink_txt, _ = GAMB.path(mail, W / 2, ty, 25, 0.04, "middle", fill=t["ink"])
    dark_txt, _ = GAMB.path(mail, W / 2, ty, 25, 0.04, "middle", fill=t["on_acc"])
    pcid = d.uid("pk")
    d.defs.append(f'<clipPath id="{pcid}"><rect x="{num(px)}" y="{py}" width="{num(pw)}" height="{ph}" rx="{ph / 2}"/></clipPath>')
    fillup = d.kf("fu", "from{transform:scaleY(0)}")
    out = d.kf("fo", "from{opacity:1}to{opacity:0}")
    sheen = d.kf("psh", f"0%,78%{{transform:translateX(-180px) skewX(-20deg)}}100%{{transform:translateX({num(pw + 180)}px) skewX(-20deg)}}")
    d.add(f'<g style="{an(d.fadeup(20), 1, 0.9)}"><g clip-path="url(#{pcid})">'
          f'<rect x="{num(px)}" y="{py}" width="{num(pw)}" height="{ph}" fill="{t["acc"]}" style="{st(an(fillup, 0.9, 1.9, EASE_IO), tb("50% 100%"))}"/>'
          f'<g style="opacity:0;{an(out, 0.5, 2.1, "ease")}">{ink_txt}</g>'
          f'<g style="{an(d.fade(), 0.5, 2.1, "ease")}">{dark_txt}</g>'
          f'<rect x="{num(px - 140)}" y="{py}" width="120" height="{ph}" fill="#fff" fill-opacity=".22" style="{an(sheen, 6, 3.5, "ease-in-out", "infinite")}"/></g>'
          f'<rect x="{num(px + .5)}" y="{py + .5}" width="{num(pw - 1)}" height="{ph - 1}" rx="{ph / 2 - .5}" fill="none" stroke="{t["ink"]}" stroke-opacity=".9" style="opacity:0;{an(out, 0.6, 2.0, "ease")}"/></g>')

    # detail grid
    gx0, gx1 = PAD, W - PAD
    cw = (gx1 - gx0) / 4
    d.add(f'<g style="{an(d.fade(), 1, 1.2)}"><rect x="{gx0 + .5}" y="{grid_y + .5}" width="{gx1 - gx0 - 1}" height="{grid_h - 1}" fill="none" stroke="{t["line"]}" stroke-opacity="{t["line_o"]}"/>'
          + "".join(d.line(gx0 + i * cw, grid_y, gx0 + i * cw, grid_y + grid_h) for i in range(1, 4)) + "</g>")
    cells = [
        ("Contact", ["dhrumilkadchha", "@gmail.com"], "Bengaluru, India · Worldwide"),
        ("Availability", ["Open for freelance", "& collaborations"], "Product · Brand · Photography"),
        ("Socials", ["Instagram · LinkedIn", "X (Twitter)"], "@photos.labyrinth"),
        ("Local time", ["IST · UTC+05:30"], "Usually replies within 48h"),
    ]
    pulse = d.kf("pulse", "0%{transform:scale(1);opacity:.6}100%{transform:scale(3.2);opacity:0}")
    for i, (h, vals, sub) in enumerate(cells):
        cx = gx0 + i * cw + 26
        hy = grid_y + 44
        parts = [f'<path d="M{num(cx)} {hy - 4.5}h18" stroke="{t["acc"]}" stroke-width="1.5"/>',
                 MONO.path(h.upper(), cx + 28, hy, 13, 0.14, fill=t["dim"])[0]]
        vx = cx
        if h == "Availability":
            parts.append(f'<circle cx="{num(cx + 4)}" cy="{hy + 32}" r="4.5" fill="{t["green"]}"/>'
                         f'<circle cx="{num(cx + 4)}" cy="{hy + 32}" r="4.5" fill="{t["green"]}" style="{st(an(pulse, 2, 0, "ease-out", "infinite"), tb())}"/>')
            vx = cx + 18
        for j, v in enumerate(vals):
            parts.append(GAMB.path(v, vx, hy + 40 + j * 26, 21, fill=t["ink"])[0])
        parts.append(SANS.path(sub, cx, grid_y + grid_h - 26, 15, fill=t["dim"])[0])
        d.add(f'<g style="{an(d.fadeup(16), 0.9, 1.3 + i * 0.1)}">{"".join(parts)}</g>')

    # foot
    d.add(d.line(PAD, foot_y, W - PAD, foot_y))
    fy = foot_y + 40
    left, _ = SANS.path("© 2026 Dhrumil Kadchha — Bengaluru, India", PAD, fy, 15, fill=t["dim"])
    dk, dkw = SERIF.path("DK", W / 2 - 14, fy + 4, 30, fill=t["ink"])
    dot, _ = SERIF.path(".", W / 2 - 14 + dkw + 1, fy + 4, 30, fill=t["acc"])
    right, _ = MONO.path("DHRUMILKADCHHA.IN", W - PAD, fy, 13, 0.14, "end", fill=t["dim"])
    d.add(f'<g style="{an(d.fade(), 1, 1.6)}">{left}{dk}{dot}{right}</g>')
    return d


# ---------------------------------------------------------------- README
# ---------------------------------------------------------------- GitHub stats
STATS_JSON = os.path.join(OUT, "stats.json")


def fmt_day(iso, year=True):
    d = _dt.date.fromisoformat(iso)
    return f"{d.day} {d.strftime('%b').upper()}" + (f" {d.year}" if year else "")


def fmt_range(a, b):
    if not a:
        return "—"
    da, db = _dt.date.fromisoformat(a), _dt.date.fromisoformat(b)
    if da == db:
        return fmt_day(a)
    if da.year == db.year:
        return f"{fmt_day(a, False)} – {fmt_day(b, False)} {db.year}"
    return f"{fmt_day(a)} – {fmt_day(b)}"


def gh_stats(theme, s):
    """03 / GitHub stats: rolling counters, the contribution graph with a light sweeping across it,
    a streak ring and a language bar. Data from github-profile/stats.json (refreshed daily)."""
    sk = s["streak"]
    y0 = 164                                   # under the heading
    y1 = y0 + 176                              # under the counters
    weeks = s["weeks"][-53:]
    gap = 4
    pitch = (W - 2 * PAD + gap) / 53
    cell = pitch - gap
    hm_head = y1 + 52
    months_y = y1 + 90
    gy = y1 + 106
    gy2 = gy + 7 * pitch - gap
    y2 = gy2 + 48                              # under the graph
    H = int(y2 + 296)
    desc = (f"{s['contributions_year']:,} contributions and {s['commits_year']:,} commits in the last year, "
            f"{s['repos']} public repositories, {s['stars']} stars, {s['views']:,} profile views. "
            f"{s['contributions_all']:,} contributions in total; current streak {sk['current']} days, "
            f"longest {sk['longest']} days. Languages: " + ", ".join(f"{n} {p}%" for n, p in s["languages"]) + ".")
    d = Doc(W, H, theme, "03 / GitHub stats", desc)
    t = d.t
    d.boxed = True
    plate(d)
    d.defs.append(f'<radialGradient id="sgl" cx="1" cy="0" r="1"><stop offset="0" stop-color="{t["acc"]}" stop-opacity="{t["glow"] * 0.9}"/>'
                  f'<stop offset=".55" stop-color="{t["acc"]}" stop-opacity="0"/></radialGradient>')
    d.add(f'<rect width="{W}" height="{H}" fill="url(#sgl)" style="{an(d.fade(), 1.6, 0.1)}"/>')

    # heading
    lp, _ = label(d, PAD, 64, "03 / GitHub stats", 0.1)
    cid = d.clip(0, 72, W, 60)
    tp, _ = GAMB.path("The work, in numbers.", PAD, 116, 38, fill=t["ink"])
    d.add(lp, f'<g clip-path="url(#{cid})"><g style="{an(d.rise(50), 1, 0.25)}">{tp}</g></g>')
    m1, w1 = MONO.path("LIVE FROM GITHUB", W - PAD, 92, 13, 0.14, "end", fill=t["acc_t"])
    m2, _ = MONO.path(f"SYNCED {fmt_day(s['synced'])}", W - PAD, 116, 13, 0.14, "end", fill=t["dim"])
    ping = d.kf("ping", "0%{opacity:.7;transform:scale(1)}70%,100%{opacity:0;transform:scale(3.2)}")
    dx, dy = W - PAD - w1 - 16, 92 - 4.5
    d.add(f'<g style="{an(d.fadeup(12), 0.9, 0.4)}">{m1}'
          f'<circle cx="{num(dx)}" cy="{dy}" r="4" fill="{t["acc"]}"/>'
          f'<circle cx="{num(dx)}" cy="{dy}" r="4" fill="{t["acc"]}" style="{st(an(ping, 2.2, 1.2, "ease-out", "infinite"), tb())}"/></g>'
          f'<g style="{an(d.fadeup(12), 0.9, 0.48)}">{m2}</g>')
    d.add(d.line(0, y0, W, y0, extra=f' style="{st(an(d.growx(), 1.2, 0.3), tb("0 50%"))}"'))

    # counters, rolling into place
    cols = [(f"{s['contributions_year']:,}", "CONTRIBUTIONS", "LAST 12 MONTHS"),
            (f"{s['commits_year']:,}", "COMMITS", "LAST 12 MONTHS"),
            (f"{s['repos']:,}", "REPOSITORIES", "PUBLIC"),
            (f"{s['stars']:,}", "STARS EARNED", "ACROSS REPOS"),
            (f"{s['views']:,}", "PROFILE VIEWS", "ALL TIME")]
    cw = (W - 2 * PAD) / len(cols)
    NS = 60
    ny = y0 + 48 + CLASH.cap * NS
    gy_ = d.kf("gy", "from{transform:scaleY(0)}")
    for i, (val, lab, sub) in enumerate(cols):
        x = PAD + i * cw + (0 if i == 0 else 28)
        if i:
            sx = PAD + i * cw
            d.add(f'<path d="M{num(sx)} {y0 + 40}V{y1 - 40}" stroke="{t["line"]}" stroke-opacity="{t["line_o"]}" '
                  f'style="{st(an(gy_, 1, 0.5 + i * 0.06), tb("50% 0"))}"/>')
        num_svg, _ = odometer(d, CLASH, val, x, ny, NS, t["acc"] if i == 0 else t["ink"], 0.45 + i * 0.09)
        l1, _ = MONO.path(lab, x, ny + 38, 12, 0.14, fill=t["ink"])
        l2, _ = MONO.path(sub, x, ny + 58, 11, 0.14, fill=t["dim"])
        d.add(num_svg, f'<g style="{an(d.fadeup(10), 0.9, 0.9 + i * 0.07)}">{l1}{l2}</g>')
    d.add(d.line(0, y1, W, y1, extra=f' style="{st(an(d.growx(), 1.2, 0.6), tb("0 50%"))}"'))

    # contribution graph
    hl, _ = label(d, PAD, hm_head, "Contribution graph · last 12 months", 0.9, size=13)
    d.add(hl)
    tones = {"NONE": (t["ink"], 0.07), "FIRST_QUARTILE": (t["acc"], 0.3), "SECOND_QUARTILE": (t["acc"], 0.52),
             "THIRD_QUARTILE": (t["acc"], 0.76), "FOURTH_QUARTILE": (t["acc"], 1.0)}
    mp, mw = MONO.path("MORE", W - PAD, hm_head, 11, 0.14, "end", fill=t["dim"])
    lx = W - PAD - mw - 10 - 5 * 18
    lg = "".join(f'<rect x="{num(lx + k * 18)}" y="{hm_head - 12}" width="14" height="14" rx="3.5" fill="{c}" fill-opacity="{o}"/>'
                 for k, (c, o) in enumerate(tones.values()))
    lsp, _ = MONO.path("LESS", lx - 10, hm_head, 11, 0.14, "end", fill=t["dim"])
    d.add(f'<g style="{an(d.fadeup(10), 0.9, 1.0)}">{lsp}{lg}{mp}</g>')

    hp = d.kf("hp", "from{opacity:0;transform:scale(.15)}")
    d.css.append(f".h{{animation:{hp} .7s {EASE} both;transform-box:fill-box;transform-origin:50% 50%}}")
    d.css.append("".join(f".w{i}{{animation-delay:{1.0 + i * 0.016:.3f}s}}" for i in range(len(weeks))))
    cells, mask, months, last_m, last_x = [], [], [], None, -99
    for wi, wk in enumerate(weeks):
        x = PAD + wi * pitch
        for date, count, level in wk:
            row = (_dt.date.fromisoformat(date).weekday() + 1) % 7      # Sunday first, like GitHub
            y = gy + row * pitch
            c, o = tones.get(level, tones["NONE"])
            cells.append(f'<rect class="h w{wi}" x="{num(x)}" y="{num(y)}" width="{num(cell)}" height="{num(cell)}" rx="3.5" fill="{c}" fill-opacity="{o}"/>')
            mask.append(f"M{num(x)} {num(y)}h{num(cell)}v{num(cell)}h{num(-cell)}z")
        m = _dt.date.fromisoformat(wk[0][0]).month
        if m != last_m and x - last_x > pitch * 3:
            if last_m is not None or wk[0][0][8:] <= "07":
                mt, _ = MONO.path(_dt.date(2000, m, 1).strftime("%b").upper(), x, months_y, 11, 0.12, fill=t["dim"])
                months.append(mt)
                last_x = x
        last_m = m
    d.add(f'<g style="{an(d.fade(), 1, 1.0)}">{"".join(months)}</g>', "".join(cells))
    # a light sweeping across the graph every few seconds, only where there are cells
    d.defs.append(f'<mask id="hm" maskUnits="userSpaceOnUse" x="0" y="{num(gy - 4)}" width="{W}" height="{num(gy2 - gy + 8)}">'
                  f'<path d="{"".join(mask)}" fill="#fff"/></mask>'
                  f'<linearGradient id="shg" x1="0" x2="1"><stop offset="0" stop-color="{t["acc"]}" stop-opacity="0"/>'
                  f'<stop offset=".5" stop-color="{t["acc"]}" stop-opacity="{0.55 if theme == "dark" else 0.42}"/>'
                  f'<stop offset="1" stop-color="{t["acc"]}" stop-opacity="0"/></linearGradient>')
    sw = d.kf("sweep", f"0%{{transform:translateX(0)}}60%,100%{{transform:translateX({W + 320}px)}}")
    d.add(f'<g mask="url(#hm)"><rect x="-280" y="{num(gy - 4)}" width="240" height="{num(gy2 - gy + 8)}" fill="url(#shg)" '
          f'style="{an(sw, 6.5, 2.4, "linear", "infinite")}"/></g>')
    # today: a ring that keeps pinging
    td, _, _ = weeks[-1][-1]
    tx = PAD + (len(weeks) - 1) * pitch
    ty = gy + ((_dt.date.fromisoformat(td).weekday() + 1) % 7) * pitch
    d.add(f'<rect x="{num(tx)}" y="{num(ty)}" width="{num(cell)}" height="{num(cell)}" rx="3.5" fill="none" stroke="{t["acc"]}" '
          f'stroke-width="1.5" style="{st(an(d.kf("tping", "0%{opacity:.9;transform:scale(1)}80%,100%{opacity:0;transform:scale(1.9)}"), 2.4, 2.0, "ease-out", "infinite"), tb())}"/>')
    d.add(d.line(0, y2, W, y2, extra=f' style="{st(an(d.growx(), 1.2, 1.2), tb("0 50%"))}"'))

    # streaks: total, current (ring), longest
    d.add(f'<path d="M{W / 2} {y2 + 36}V{H - 36}" stroke="{t["line"]}" stroke-opacity="{t["line_o"]}" style="{st(an(gy_, 1, 1.3), tb("50% 0"))}"/>')
    sw_ = W / 2 - 40 - PAD
    yc = y2 + 126
    R = 60
    BS = 50
    by = yc + CLASH.cap * BS / 2
    ly = yc + R + 40
    trio = [(PAD + sw_ / 6, f"{s['contributions_all']:,}", "TOTAL CONTRIBUTIONS", f"SINCE {fmt_day(s['created'])}", False),
            (PAD + sw_ / 2, f"{sk['current']:,}", "CURRENT STREAK", fmt_range(sk["current_start"], sk["current_end"]), True),
            (PAD + sw_ * 5 / 6, f"{sk['longest']:,}", "LONGEST STREAK", fmt_range(sk["longest_start"], sk["longest_end"]), False)]
    for i, (cx, val, lab, sub, ring) in enumerate(trio):
        delay = 1.4 + i * 0.12
        if ring:
            C = 2 * math.pi * R
            frac = min(sk["current"] / sk["longest"], 1) if sk["longest"] else 0
            off = C * (1 - frac)
            rk = d.kf(f"ring{int(off)}", f"from{{stroke-dashoffset:{num(C)}}}")
            tw = d.kf("tw", "0%,100%{transform:scale(.75) rotate(0)}50%{transform:scale(1.1) rotate(45deg)}")
            d.add(f'<circle cx="{num(cx)}" cy="{num(yc)}" r="{R}" fill="none" stroke="{t["ink"]}" stroke-opacity=".1" stroke-width="7"/>'
                  f'<circle cx="{num(cx)}" cy="{num(yc)}" r="{R}" fill="none" stroke="{t["acc"]}" stroke-width="7" stroke-linecap="round" '
                  f'stroke-dasharray="{num(C)}" stroke-dashoffset="{num(off)}" transform="rotate(-90 {num(cx)} {num(yc)})" '
                  f'style="{an(rk, 1.8, delay + 0.2, "cubic-bezier(.16,1,.3,1)")}"/>'
                  f'<circle cx="{num(cx)}" cy="{num(yc - R)}" r="14" fill="{t["bg"]}"/>'
                  f'<path d="{star4(cx, yc - R, 10)}" fill="{t["acc"]}" style="{st(an(tw, 3.2, 0, "ease-in-out", "infinite"), tb())}"/>')
        nw = CLASH.width(val, BS)
        ns, _ = odometer(d, CLASH, val, cx - nw / 2, by, BS, t["acc"] if ring else t["ink"], delay)
        l1, _ = MONO.path(lab, cx, ly, 11, 0.12, "middle", fill=t["acc_t"] if ring else t["ink"])
        l2, _ = MONO.path(sub, cx, ly + 20, 11, 0.1, "middle", fill=t["dim"])
        d.add(ns, f'<g style="{an(d.fadeup(10), 0.9, delay + 0.4)}">{l1}{l2}</g>')

    # languages
    x0, x1 = W / 2 + 48, W - PAD
    ll, _ = label(d, x0, y2 + 64, "Most used languages", 1.4, size=13)
    rp, _ = MONO.path(f"{s['repos']} PUBLIC REPOS", x1, y2 + 64, 11, 0.14, "end", fill=t["dim"])
    d.add(ll, f'<g style="{an(d.fadeup(10), 0.9, 1.6)}">{rp}</g>')
    langs = s["languages"]
    shades = [(t["acc"], 1), (t["acc"], 0.62), (t["acc"], 0.36), (t["ink"], 0.62), (t["ink"], 0.36), (t["ink"], 0.18)]
    tot = sum(p for _, p in langs) or 1
    bw, bh, bgap, bar_y = x1 - x0, 14, 3, y2 + 92
    bcid = d.uid("k")
    d.defs.append(f'<clipPath id="{bcid}"><rect x="{num(x0)}" y="{bar_y}" width="{num(bw)}" height="{bh}" rx="{bh / 2}"/></clipPath>')
    segs, bx = [], x0
    for i, (n, p) in enumerate(langs):
        sw2 = bw * p / tot
        c, o = shades[i]
        segs.append(f'<rect x="{num(bx)}" y="{bar_y}" width="{num(max(sw2 - (bgap if i < len(langs) - 1 else 0), 1))}" height="{bh}" fill="{c}" fill-opacity="{o}"/>')
        bx += sw2
    d.add(f'<g clip-path="url(#{bcid})"><g style="{st(an(d.growx(), 1.6, 1.6, "cubic-bezier(.16,1,.3,1)"), tb("0 50%"))}">{"".join(segs)}</g></g>')
    colw = bw / 2
    for i, (n, p) in enumerate(langs):
        cx_ = x0 + (i % 2) * (colw + 12)
        ry = bar_y + 64 + (i // 2) * 40
        c, o = shades[i]
        nm, _ = SANSM.path(n, cx_ + 18, ry, 17, fill=t["ink"])
        pc, _ = MONO.path(f"{p:.1f}%", cx_ + colw - 12 - (0 if i % 2 else 12), ry, 13, 0.06, "end", fill=t["dim"])
        d.add(f'<g style="{an(d.fadeup(10), 0.9, 1.9 + i * 0.07)}"><circle cx="{num(cx_ + 5)}" cy="{num(ry - 6)}" r="5" fill="{c}" fill-opacity="{o}"/>{nm}{pc}</g>')
    return d


GHSTATS = None
VERSIONS = {}   # "<name>-<theme>" -> short content hash, appended to image URLs so every change is a new URL


def write(name, doc):
    path = os.path.join(ASSETS, f"{name}-{doc.theme}.svg")
    svg = doc.render()
    with open(path, "w") as f:
        f.write(svg)
    VERSIONS[f"{name}-{doc.theme}"] = hashlib.sha1(svg.encode()).hexdigest()[:8]
    return os.path.getsize(path)


TOOLKIT = ["Python", "TypeScript", "JavaScript", "React", "Next.js", "FastAPI", "Tailwind CSS", "Three.js", "GSAP",
           "Framer Motion", "LangGraph", "LangChain", "PyTorch", "Transformers", "scikit-learn", "YOLOv8",
           "Supabase", "PostgreSQL", "Redis", "Celery", "Figma"]


def build():
    os.makedirs(ASSETS, exist_ok=True)
    for f in os.listdir(ASSETS):          # drop panels that no longer exist
        if f.endswith(".svg"):
            os.remove(os.path.join(ASSETS, f))
    # one main marquee: solid Clash and orange Gambarino, alternating
    main_terms = ["Product Design", "Generative AI", "Full-Stack", "Agentic AI", "UX Research", "Machine Learning",
                  "Design Systems", "RAG", "Photography", "LLMs", "Interaction", "Multi-Agent Systems",
                  "Computer Vision", "Fine-Tuning", "Deep Learning", "NLP"]
    chips = [("PORTFOLIO", f"{SITE}/", "ne"), ("LINKEDIN", "https://www.linkedin.com/in/dhrumilkadchha/", "ne"),
             ("INSTAGRAM", "https://www.instagram.com/photos.labyrinth/", "ne"), ("X", "https://x.com/dhrumil_kadchha", "ne"),
             ("EMAIL", "mailto:dhrumilkadchha@gmail.com", "e")]
    sizes = {}
    global GHSTATS
    GHSTATS = json.load(open(STATS_JSON)) if os.path.exists(STATS_JSON) else None
    for theme in THEMES:
        jobs = [("hero", hero(theme)),
                ("marquee", marquee(theme, main_terms, "Disciplines", speed=62, accent_words=main_terms[1::2])),
                ("work", section_head(theme, "01 / Selected work", "WORK", ["03 REPOSITORIES", "AI · FULL-STACK"],
                                      ["Built end to end, tested,", "and honest about the numbers."],
                                      "Selected work: AegisAI, Traffic.AI, FinWise.", framed=True)),
                ("work-more", work_more(theme)),
                ("toolkit", marquee(theme, TOOLKIT, "Tech stack", outline=True, reverse=True, speed=46, size=34,
                                    heading=("02 / Tech stack", "The stack behind the work.",
                                             ["LANGUAGES · FRAMEWORKS", "AI/ML · DATA · MOTION"]))),
                ("archive", archive(theme)),
                ]
        if GHSTATS:
            jobs.append(("stats", gh_stats(theme, GHSTATS)))
        jobs += [(f"chip-{c[0].lower()}", chip(theme, c[0], i, c[2])) for i, c in enumerate(chips)]
        jobs += [(repo_slug(r), repo_card(theme, r, i)) for i, r in enumerate(REPOS)]
        for name, doc in jobs:
            sizes[f"{name}-{theme}"] = write(name, doc)

    for local in (False, True):
        base = "../../github-profile/assets/" if local else RAW
        md = readme(base, chips)
        if local:
            html = preview_html(md)
            with open(PREVIEW, "w") as f:
                f.write(html)
        else:
            with open(os.path.join(REPO, "README.md"), "w") as f:
                f.write(md)
    total = sum(sizes.values())
    for k, v in sorted(sizes.items()):
        print(f"  {k:34s} {v / 1024:7.1f} KB")
    print(f"  total {total / 1024:.0f} KB -> {ASSETS}")


def pic(base, name, alt, width=None, height=None, align=None, versioned=True):
    size = (f' width="{width}"' if width else "") + (f' height="{height}"' if height else "") + (f' align="{align}"' if align else "")
    def url(theme):   # ?v=<hash> busts the browser's 5-minute cache whenever the panel changes
        v = VERSIONS.get(f"{name}-{theme}") if versioned else None
        return f"{base}{name}-{theme}.svg" + (f"?v={v}" if v else "")
    return (f'<picture><source media="(prefers-color-scheme: dark)" srcset="{url("dark")}">'
            f'<source media="(prefers-color-scheme: light)" srcset="{url("light")}">'
            f'<img src="{url("dark")}" alt="{esc(alt)}"{size}></picture>')


ALT = {"LINKEDIN": "LinkedIn", "X": "X (Twitter)"}
DESCRIPTION = ("Full-stack developer and AI engineer in Bengaluru, final-year B.Tech CSE at DSU. "
               "I build agentic AI and LLM-powered products end to end, and design the interfaces people use them through.")


def readme(base, chips):
    L = []
    a = L.append
    a("<!-- Generated by tools/readme/build.py. Edit the generator, not this file; see DEVELOPMENT.md. -->")
    a(f'<a href="{SITE}/">{pic(base, "hero", "Dhrumil Kadchha: Full-Stack Developer (SDE), Generative AI Engineer, AI/ML and Agentic AI Engineer, Product Designer", "100%")}</a>')
    a("")
    a(DESCRIPTION + (f'<img src="{VIEWS_PIXEL}" width="1" height="1" alt="">' if GHSTATS else ""))
    a("")
    a('<p align="center">' + "&nbsp;".join(
        f'<a href="{href}">{pic(base, "chip-" + n.lower(), ALT.get(n, n.title()), height=40)}</a>' for n, href, _ in chips) + "</p>")
    a("")
    a(pic(base, "marquee", ", ".join(["Product design", "generative AI", "full-stack", "agentic AI", "UX research", "machine learning", "design systems", "RAG", "photography", "LLMs", "interaction", "multi-agent systems", "computer vision", "fine-tuning", "deep learning", "NLP"]), "100%"))
    a("")
    # the work box: panels on one line, top-aligned, so they stack flush with no gaps
    box = [f'<a href="{GH}?tab=repositories">{pic(base, "work", "01 / Selected work", "100%", align="top")}</a>']
    box += [f'<a href="{GH}/{r["repo"]}">{pic(base, repo_slug(r), r["name"] + ": " + r["desc"], "100%", align="top")}</a>' for r in REPOS]
    box += [f'<a href="{GH}?tab=repositories">{pic(base, "work-more", "View all repositories", "100%", align="top")}</a>']
    a("".join(box))
    a("")
    a(pic(base, "toolkit", "02 / Tech stack: " + ", ".join(TOOLKIT), "100%"))
    a("")
    if GHSTATS:   # stable URL: the daily Action redraws this panel without touching the README
        a(f'<a href="{GH}">{pic(base, "stats", "03 / GitHub stats: contributions, commits, repositories, stars and profile views; contribution graph; streaks; most used languages", "100%", versioned=False)}</a>')
        a("")
    a(f'<a href="{SITE}/archive">{pic(base, "archive", "04 / Photo archives: Captures. Enter the archive. © 2026 Dhrumil Kadchha, Bengaluru, India.", "100%")}</a>')
    a("")
    a("")
    # every full-width section: its own <p>, images top-aligned, so the gap between boxes is
    # always GitHub's 16px paragraph margin (no inline-image descender gap)
    out = []
    for ln in L:
        if 'width="100%"' in ln and not ln.startswith(("<p>", "<p ")):
            ln = "<p>" + ln.replace('width="100%">', 'width="100%" align="top">') + "</p>"
        out.append(ln)
    return "\n".join(out) + "\n"


def preview_html(md):
    """A stand-in for the GitHub profile page, to check both themes locally."""
    return f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>README preview</title><style>
:root{{color-scheme:light dark}}
body{{margin:0;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;background:#fff;color:#1f2328}}
@media (prefers-color-scheme:dark){{body{{background:#0d1117;color:#e6edf3}} .box{{border-color:#30363d!important}}}}
.wrap{{max-width:900px;margin:24px auto;padding:0 16px}}
.box{{border:1px solid #d0d7de;border-radius:6px;padding:24px}}
.box p{{margin:0 0 16px}} .box img{{max-width:100%;box-sizing:content-box}} a{{color:#4493f8}}
.hint{{font-size:12px;opacity:.6;margin-bottom:8px}}
</style></head><body><div class="wrap"><div class="hint">dkadchha2845 / README.md (local preview; follows your OS theme)</div><div class="box">
{md_to_html(md)}
</div></div></body></html>"""


def md_to_html(md):
    out = []
    for block in md.strip().split("\n\n"):
        block = block.strip()
        if block.startswith("<!--"):
            block = block.split("-->", 1)[1].strip()
            if not block:
                continue
        if block.startswith("<p"):
            out.append(block)
        else:
            out.append(f"<p>{block}</p>")
    return "\n".join(out)


if __name__ == "__main__":
    build()
