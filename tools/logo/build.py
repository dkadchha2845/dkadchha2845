#!/usr/bin/env python3
"""
The DK logo in the site's colours, from the master (dk_logo.png).

Recolours the blue chrome to the signal red (#e52525) and writes
  images/brand/dk-chrome.webp   cropped, for the loading screen
  images/brand/dk-nav.webp      the same, small, for the header
  favicon-*.png                 (repo root)

Run:  pip install numpy opencv-python-headless && python3 tools/logo/build.py
"""
import os
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "images", "brand")

raw = cv2.imread(os.path.join(ROOT, "dk_logo.png"), cv2.IMREAD_UNCHANGED)[370:1702, 254:1798].astype(np.float32)

# ---------------------------------------------------------------- colour
# tone (0 black .. 1 white) -> red chrome. Mids land on #e52525.
STOPS = [(0.00, "040101"), (0.10, "1a0202"), (0.26, "5e0707"), (0.44, "b51414"), (0.60, "e52525"),
         (0.73, "f23c36"), (0.83, "ff8a82"), (0.92, "ffe3df"), (1.00, "ffffff")]


def recolour(bgra):
    t = (bgra[..., 0] * 0.30 + bgra[..., 1] * 0.38 + bgra[..., 2] * 0.32) / 255.0
    xs = [s[0] for s in STOPS]
    out = bgra.copy()
    for ch, i in ((2, 0), (1, 2), (0, 4)):  # BGR <- hex rgb
        out[..., ch] = np.interp(t, xs, [int(s[1][i:i + 2], 16) for s in STOPS])
    return out


def save(name, img, height, q=86):
    h, w = img.shape[:2]; k = height / h
    p = img.copy(); p[..., :3] *= p[..., 3:] / 255                       # premultiplied resize
    p = cv2.resize(p, (round(w * k), height), interpolation=cv2.INTER_AREA)
    a = np.maximum(p[..., 3:], 1) / 255; p[..., :3] /= a
    path = os.path.join(OUT, name)
    cv2.imwrite(path, np.clip(p, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
    print(f"{name:22} {p.shape[1]}x{p.shape[0]}  {os.path.getsize(path) // 1024} KB")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    save("dk-chrome.webp", recolour(raw), 620)
    save("dk-nav.webp", recolour(raw), 176, 92)
    # favicons: the same artwork at the same placement, in red
    full = recolour(cv2.imread(os.path.join(ROOT, "dk_logo.png"), cv2.IMREAD_UNCHANGED).astype(np.float32))
    full[..., :3] *= full[..., 3:] / 255
    for px in (512, 180, 32):
        f = cv2.resize(full, (px, px), interpolation=cv2.INTER_AREA)
        f[..., :3] /= np.maximum(f[..., 3:], 1) / 255
        cv2.imwrite(os.path.join(ROOT, f"favicon-{px}.png"), np.clip(f, 0, 255).astype(np.uint8))
