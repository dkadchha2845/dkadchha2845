"""Resize the photos the film uses into tools/film/assets (run from the repo root)."""
import cv2, os, glob
OUT = "tools/film/assets"; os.makedirs(OUT, exist_ok=True)
def fit(src, dst, long_edge):
    im = cv2.imread(src); h, w = im.shape[:2]; s = min(1.0, long_edge / max(h, w))
    if s < 1: im = cv2.resize(im, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(OUT, dst), im, [cv2.IMWRITE_JPEG_QUALITY, 92])
for f in sorted(glob.glob("images/archive/p*.jpg")):
    n = os.path.basename(f)[:-4]
    fit(f, f"{n}.jpg", 1600)          # big: polaroids, letters, montage
    fit(f, f"{n}-t.jpg", 420)         # small: the grid
for n in ["booth-side", "camera", "festive", "garden", "hand", "night"]:
    fit(f"images/about/{n}.webp", f"{n}.jpg", 1200)
fit("images/about/portrait.jpg", "portrait.jpg", 1400)
for n in ["blends-website", "traffic-ai", "meteor-madness", "blends-app"]:
    fit(f"images/work/{n}.jpg", f"{n}.jpg", 1400)
    fit(f"images/work/{n}-wide.jpg", f"{n}-wide.jpg", 1920)
print(len(os.listdir(OUT)), "files")
