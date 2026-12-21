"""The film's score and sound design, synthesised from nothing (no samples), in time with the picture.

    python sound.py CUES.json OUT.wav

CUES.json comes from render.mjs (--cues): every hit, whoosh, keystroke and shutter the picture asks for.
The music is written here on the same grid: 100 BPM, A minor (Am - F - C - G), the drop at 7.2 s.
"""
import json, sys
import numpy as np
import scipy.signal as sg
from scipy.io import wavfile

SR = 48000
RNG = np.random.default_rng(7)
B = 0.6            # a beat
S16 = B / 4        # a sixteenth
cues = json.load(open(sys.argv[1]))
DUR = cues["DUR"]
N = int(SR * DUR) + SR  # a second of room for tails; trimmed at the end

music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); hall = np.zeros((N, 2)); room = np.zeros((N, 2))
kick_times = []

# ------------------------------------------------------------------ helpers
def tt(n): return np.arange(n) / SR
def ns(n): return RNG.standard_normal(n)
def ex(n, rate): return np.exp(-tt(n) * rate)
def sos(kind, f, order=2):
    if kind == "bp": return sg.butter(order, [max(20, f[0]), min(SR / 2 - 100, f[1])], "bandpass", fs=SR, output="sos")
    return sg.butter(order, min(SR / 2 - 100, f), "lowpass" if kind == "lp" else "highpass", fs=SR, output="sos")
def flt(x, kind, f, order=2): return sg.sosfilt(sos(kind, f, order), x)
def place(bus, t, sig, gain=1.0, pan=0.0, send=None, amt=0.0):
    i = int(round(t * SR))
    if i >= len(bus) or i + len(sig) <= 0: return
    if sig.ndim == 1:
        a = (pan + 1) * np.pi / 4
        st = np.stack([sig * np.cos(a), sig * np.sin(a)], 1) * np.sqrt(2) * gain
    else: st = sig * gain
    j0 = max(0, -i); st = st[j0:]; i = max(0, i); n = min(len(st), len(bus) - i)
    bus[i:i + n] += st[:n]
    if send is not None and amt: send[i:i + n] += st[:n] * amt
def sweep(x, fn, kind="band", width=0.7):
    """filter x with a cut-off that moves: fn(seconds) -> Hz (done in the STFT, so it can move freely)"""
    f, t, Z = sg.stft(x, SR, nperseg=1024, noverlap=896)
    C = np.maximum(30.0, fn(t))[None, :]; F = np.maximum(f, 1.0)[:, None]
    if kind == "band": M = np.exp(-0.5 * (np.log2(F / C) / width) ** 2)
    elif kind == "hp": M = 1 / (1 + (C / F) ** 4)
    else: M = 1 / (1 + (F / C) ** 4)
    _, y = sg.istft(Z * M, SR, nperseg=1024, noverlap=896)
    y = y[:len(x)]
    return np.pad(y, (0, len(x) - len(y)))
def saw(freq, n, detune=0.0, phase=0.0):
    ph = (phase + np.cumsum(np.full(n, freq * (1 + detune))) / SR) % 1.0
    return 2 * ph - 1
def sine_glide(f0, f1, n, curve=6.0):
    t = tt(n); f = f1 + (f0 - f1) * np.exp(-t * curve)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def norm(x, peak=1.0): m = np.max(np.abs(x)) or 1; return x / m * peak
def note(name):
    names = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3, "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    n, o = name[:-1], int(name[-1]); return 440.0 * 2 ** ((names[n] + (o - 4) * 12) / 12)

# ------------------------------------------------------------------ drums and instruments
def kick(punch=1.0):
    n = int(0.55 * SR); t = tt(n)
    body = sine_glide(170, 50, n, 30) * np.exp(-t * 8.5)
    click = flt(ns(n) * np.exp(-t * 700), "hp", 2500) * 0.6 * punch
    return np.tanh(1.8 * (body + click)) * 0.95
def clap():
    n = int(0.45 * SR); t = tt(n); x = np.zeros(n)
    for k, d in enumerate([0, 0.011, 0.022]):
        i = int(d * SR); m = n - i; x[i:] += ns(m) * np.exp(-tt(m) * (260 if k < 2 else 14))
    x = flt(x, "bp", (900, 5200)); body = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 28) * 0.5
    return norm(x * 0.9 + body, 0.9)
def hat(open_=False):
    n = int((0.25 if open_ else 0.07) * SR)
    x = flt(ns(n), "hp", 7200, 4) * np.exp(-tt(n) * (16 if open_ else 75))
    return norm(x, 0.7)
def sub808(freq, dur):
    n = int(dur * SR); t = tt(n)
    f = freq * (1 + 0.5 * np.exp(-t * 40))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.004) * np.exp(-t * 1.1)
    x = np.tanh(2.6 * x); x = flt(x, "lp", 420)
    x[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
    return x
def midbass(freq, dur):
    """the 808's growl an octave up, so the bass is heard on small speakers too"""
    n = int(dur * SR); t = tt(n)
    x = saw(freq, n) + saw(freq, n, 0.007) * 0.7
    x = flt(np.tanh(2 * x), "lp", 900) * np.minimum(1, t / 0.006) * np.exp(-t * 1.6)
    x[-int(0.015 * SR):] *= np.linspace(1, 0, int(0.015 * SR))
    return x
def pluck(freq, dur=0.22):
    n = int(dur * SR); t = tt(n)
    x = saw(freq, n) * 0.6 + saw(freq, n, 0.006) * 0.4
    x = sweep(x, lambda s: 600 + 4200 * np.exp(-s * 22), "lp") * np.exp(-t * 11)
    return x
def pad_chord(freqs, dur, cutoff=1100):
    n = int(dur * SR); t = tt(n); x = np.zeros((n, 2))
    for k, f in enumerate(freqs):
        for dt, pan in [(-0.004, -0.7), (0.0, 0.0), (0.005, 0.7)]:
            v = saw(f, n, dt, RNG.random())
            a = (pan + 1) * np.pi / 4; x[:, 0] += v * np.cos(a); x[:, 1] += v * np.sin(a)
    x[:, 0] = flt(x[:, 0], "lp", cutoff); x[:, 1] = flt(x[:, 1], "lp", cutoff)
    env = np.minimum(1, t / 0.35) * np.minimum(1, (dur - t) / 0.3).clip(0)
    return x * env[:, None] / (len(freqs) * 3)

# ------------------------------------------------------------------ sound design
def impact(size=1.0):
    n = int(2.6 * SR); t = tt(n)
    sub = sine_glide(95, 32, n, 2.6) * np.exp(-t * 1.6)
    body = np.sin(2 * np.pi * 58 * t) * np.exp(-t * 4)
    crack = flt(ns(n), "lp", 5000) * np.exp(-t * 26)
    metal = flt(ns(n), "bp", (2200, 6500)) * np.exp(-t * 9) * 0.4
    x = np.tanh(2.2 * (sub * 0.8 + body * 0.7 + crack * 1.1 * size + metal * size))
    return x
def braam(root=55.0, dur=2.6):
    n = int(dur * SR); t = tt(n); x = np.zeros(n)
    for f, g in [(root, 1), (root * 2, 0.8), (root * 1.5 * 1.0, 0.6), (root * 3, 0.35)]:
        for d in (-0.004, 0.0, 0.0045): x += saw(f, n, d, RNG.random()) * g
    x = sweep(x, lambda s: 180 + 2600 * np.exp(-s * 2.2) * np.minimum(1, s / 0.05), "lp")
    x = np.tanh(1.7 * norm(x)) * np.exp(-t * 1.0) * np.minimum(1, t / 0.012)
    return x + np.sin(2 * np.pi * root * t) * np.exp(-t * 1.4) * 0.6
def whoosh(d=0.6, pan=0.0):
    n = int(d * SR); t = tt(n); u = t / d
    x = sweep(ns(n), lambda s: 350 + 4200 * np.sin(np.pi * np.clip(s / d, 0, 1)) ** 1.5, "band", 0.55)
    env = np.sin(np.pi * u) ** 1.6
    a = ((pan * (2 * u - 1)) + 1) * np.pi / 4  # travels across the stereo field
    y = x * env
    return np.stack([y * np.cos(a), y * np.sin(a)], 1) * np.sqrt(2)
def riser(d=1.5):
    n = int(d * SR); t = tt(n); u = t / d
    noise = sweep(ns(n), lambda s: 200 * (40 ** np.clip(s / d, 0, 1)), "hp")
    trem_rate = 4 + 26 * u ** 2; trem = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(trem_rate) / SR)
    tone = (np.sin(2 * np.pi * np.cumsum(220 * (5 ** u)) / SR) + 0.6 * np.sin(2 * np.pi * np.cumsum(330 * (5 ** u)) / SR)) * trem
    return (noise * 0.8 + tone * 0.25) * u ** 2.2
def reverse(d=0.6):
    n = int(2.2 * SR); t = tt(n)
    x = flt(ns(n), "hp", 900) * np.exp(-t * 2.4) + flt(ns(n), "lp", 400) * np.exp(-t * 3) * 0.5
    x = x[::-1][-int(d * SR):]
    return x * np.linspace(0.2, 1, len(x)) ** 2
def clack(soft=False):
    n = int(0.09 * SR); t = tt(n); f = 420 + RNG.random() * 380
    click = flt(ns(n), "hp", 3000) * np.exp(-t * 1500)
    thock = flt(ns(n), "bp", (f * 0.7, f * 1.6)) * np.exp(-t * 90) * 1.4 + np.sin(2 * np.pi * f * t) * np.exp(-t * 120) * 0.5
    i = int((0.007 + RNG.random() * 0.006) * SR); bottom = np.zeros(n); bottom[i:] = flt(ns(n - i), "bp", (1500, 5000)) * np.exp(-tt(n - i) * 900) * 0.6
    x = click + thock + bottom
    return norm(x, 0.55 if soft else 0.9)
def shutter():
    n = int(0.16 * SR); x = np.zeros(n)
    for d, g in [(0, 1.0), (0.055, 0.8)]:
        i = int(d * SR); m = n - i; x[i:] += flt(ns(m), "bp", (1800, 9000)) * np.exp(-tt(m) * 700) * g
    whir = flt(ns(n), "bp", (900, 2600)) * np.exp(-((tt(n) - 0.03) / 0.018) ** 2) * 0.35
    thump = np.sin(2 * np.pi * 110 * tt(n)) * np.exp(-tt(n) * 60) * 0.4
    return norm(x + whir + thump, 0.9)
def pop():
    n = int(0.12 * SR); t = tt(n)
    x = sine_glide(1300, 480, n, 45) * np.exp(-t * 38) + flt(ns(n), "hp", 3000) * np.exp(-t * 900) * 0.4
    return norm(x, 0.8)
def tick():
    n = int(0.06 * SR); t = tt(n)
    x = (np.sin(2 * np.pi * 1900 * t) + 0.5 * np.sin(2 * np.pi * 2870 * t)) * np.exp(-t * 140) + flt(ns(n), "hp", 4000) * np.exp(-t * 1200) * 0.5
    return norm(x, 0.7)
def thud():
    n = int(0.3 * SR); t = tt(n)
    return norm(sine_glide(120, 55, n, 25) * np.exp(-t * 14) + flt(ns(n), "lp", 600) * np.exp(-t * 40) * 0.6, 0.9)
def scribble(d=0.6):
    n = int(d * SR); t = tt(n); x = flt(ns(n), "bp", (1800, 7000))
    strokes = np.zeros(n); k = 0.0
    while k < d:
        L = 0.05 + RNG.random() * 0.09; i0, i1 = int(k * SR), min(n, int((k + L) * SR))
        if i1 > i0: strokes[i0:i1] += np.sin(np.linspace(0, np.pi, i1 - i0)) * (0.5 + RNG.random() * 0.5)
        k += L * (0.7 + RNG.random() * 0.4)
    return norm(x * strokes, 0.6)
def glitch(d=0.1):
    n = int(d * SR); x = np.zeros(n); k = 0
    while k < n:
        L = int((0.006 + RNG.random() * 0.018) * SR); f = 200 + RNG.random() * 3000
        seg_ = np.sign(np.sin(2 * np.pi * f * tt(L))) * (0.3 + RNG.random() * 0.7)
        x[k:k + L] = seg_[: n - k]; k += L
    x = np.round(x * 6) / 6
    return x * 0.5
def cut():
    n = int(0.35 * SR); t = tt(n)
    return norm(sine_glide(80, 40, n, 18) * np.exp(-t * 10) + flt(ns(n), "bp", (800, 4000)) * np.exp(-t * 300) * 0.6, 0.9)
def click():
    n = int(0.03 * SR); t = tt(n); return np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 300) * 0.6
def scan(d=0.45):
    n = int(d * SR); t = tt(n); u = t / d
    tone = np.sin(2 * np.pi * np.cumsum(1800 * (4 ** u)) / SR) * 0.3
    data = np.sign(np.sin(2 * np.pi * np.cumsum(60 + 400 * RNG.random(n)) / SR)) * flt(ns(n), "hp", 5000) * 0.15
    return (tone + data) * np.sin(np.pi * u)
def counter(d=0.3):
    n = int(d * SR); x = np.zeros(n); k = 0.0; i = 0
    while k < d:
        j = int(k * SR); tk = tick() * (0.5 + 0.5 * k / d); m = min(len(tk), n - j); x[j:j + m] += tk[:m]
        k += 0.034 - 0.022 * (k / d); i += 1
    return x
def snap():
    n = int(0.05 * SR); return flt(ns(n), "bp", (3500, 11000)) * np.exp(-tt(n) * 220) * 0.8
def drone(d):
    n = int(d * SR); t = tt(n); x = np.zeros((n, 2))
    for f, g in [(55, 1), (55.4, 0.8), (110.3, 0.35), (164.8, 0.18)]:
        v = np.sin(2 * np.pi * f * t + RNG.random() * 6) * g; x[:, 0] += v; x[:, 1] += np.roll(v, 160)
    wind = sweep(ns(n), lambda s: 300 + 250 * np.sin(s * 0.9), "band", 0.9) * 0.5
    x[:, 0] += wind; x[:, 1] += np.roll(wind, 2400)
    env = np.minimum(1, t / 2.0) * np.minimum(1, (d - t) / 0.08).clip(0)
    return x * env[:, None] * 0.35

def swell(d):
    """air rising out of nothing, under the first words"""
    n = int(d * SR); t = tt(n); u = t / d
    x = sweep(ns(n), lambda s: 400 + 2600 * np.clip(s / d, 0, 1) ** 2, "band", 0.8) * u ** 1.6
    return x + np.sin(2 * np.pi * 110 * t) * u ** 2 * 0.15
def data(d=0.3):
    """a computer thinking: fast square blips at random pitches, for every decode of ASCII into words"""
    n = int(d * SR); x = np.zeros(n); k = 0
    while k < n:
        L = int((0.012 + RNG.random() * 0.03) * SR); f = 600 + RNG.random() * 3400
        x[k:k + L] = (np.sign(np.sin(2 * np.pi * f * tt(L))) * np.exp(-tt(L) * 30) * (0.4 + 0.6 * RNG.random()))[: n - k]
        k += L + int(RNG.random() * 0.012 * SR)
    return flt(x, "bp", (500, 7000)) * 0.6
def iris(g=1.0):
    """aperture blades: a quick mechanical ratchet and a whir"""
    n = int(0.22 * SR); x = np.zeros(n)
    for j in range(7):
        i = int((0.012 + j * 0.018) * SR); m = n - i; x[i:] += flt(ns(m), "bp", (2500, 9000)) * np.exp(-tt(m) * 900) * (0.6 + 0.4 * RNG.random())
    whir = flt(ns(n), "bp", (700, 1800)) * np.sin(np.pi * np.clip(tt(n) / 0.15, 0, 1)) * 0.25
    return norm(x + whir, 0.8)
def swarm(d=0.5):
    """thousands of characters rushing in: grains that get denser and higher until they lock"""
    n = int(d * SR); x = np.zeros(n); k = 0.0
    while k < d:
        u = k / d; i = int(k * SR); L = int(0.01 * SR); f = 800 + 5000 * u * u
        g = np.sin(2 * np.pi * f * tt(L)) * np.exp(-tt(L) * 400) * (0.3 + 0.7 * u)
        x[i:i + L] += g[: max(0, min(L, n - i))]; k += 0.02 * (1 - 0.9 * u) * (0.5 + RNG.random())
    return x + flt(ns(n), "hp", 3000) * np.linspace(0, 0.35, n) ** 2
def ping(f=2350):
    n = int(0.5 * SR); t = tt(n)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 9) * 0.5 + flt(ns(n), "hp", 6000) * np.exp(-t * 600) * 0.3
def enter():
    """the Return key, heavier than a letter"""
    n = int(0.2 * SR); t = tt(n)
    key = np.zeros(n); k_ = clack(); key[: len(k_)] = k_
    return norm(key + np.sin(2 * np.pi * 140 * t) * np.exp(-t * 35) * 0.9 + flt(ns(n), "lp", 900) * np.exp(-t * 60) * 0.5, 1.0)
def trace(d=0.35):
    """electricity running round a button's outline"""
    n = int(d * SR); t = tt(n); u = t / d
    zap = np.sin(2 * np.pi * np.cumsum(300 * (14 ** u)) / SR) * 0.4 + flt(ns(n), "hp", 4000) * 0.3 * (0.5 + 0.5 * np.sin(2 * np.pi * 60 * t))
    return zap * np.sin(np.pi * u) ** 0.5
def hover():
    """the pointer arriving on a button: a short rising blip"""
    n = int(0.12 * SR); t = tt(n)
    return np.sin(2 * np.pi * np.cumsum(700 + 900 * t / 0.12) / SR) * np.exp(-t * 22) * 0.5
def mouse():
    """a real mouse button: press, then release"""
    n = int(0.12 * SR); x = np.zeros(n)
    for d0, g in [(0, 1.0), (0.07, 0.6)]:
        i = int(d0 * SR); m = n - i; x[i:] += (flt(ns(m), "bp", (2000, 8000)) * np.exp(-tt(m) * 1400) + np.sin(2 * np.pi * 900 * tt(m)) * np.exp(-tt(m) * 300) * 0.4) * g
    return norm(x, 0.9)
def dissolve(d=1.6):
    """the picture falling back into characters: grains thinning out and dropping in pitch"""
    n = int(d * SR); x = np.zeros(n); k = 0.0
    while k < d:
        u = k / d; i = int(k * SR); L = int(0.015 * SR); f = 3000 - 2500 * u
        g = np.sign(np.sin(2 * np.pi * f * tt(L))) * np.exp(-tt(L) * 250) * (1 - u) * (0.4 + 0.6 * RNG.random())
        x[i:i + L] += g[: max(0, min(L, n - i))]; k += 0.006 + 0.05 * u * RNG.random()
    return flt(x, "bp", (300, 9000)) * 0.5

# ------------------------------------------------------------------ the sound design, cue by cue
GAIN = {"boom": 1.0, "hit": 0.85, "cut": 0.55, "whoosh": 0.55, "swish": 0.4, "riser": 0.5, "reverse": 0.7, "clack": 0.42, "type": 0.26,
        "shutter": 0.5, "pop": 0.4, "tick": 0.32, "thud": 0.55, "scribble": 0.2, "glitch": 0.35, "click": 0.25, "scan": 0.3,
        "counter": 0.38, "snap": 0.22, "drone": 0.8, "end": 0.9, "swell": 0.35, "data": 0.22, "iris": 0.4, "swarm": 0.45, "ping": 0.3,
        "enter": 0.55, "trace": 0.3, "hover": 0.35, "mouse": 0.6, "dissolve": 0.4}
for c in cues["cues"]:
    k, t, g, d, pan = c["k"], c["t"], c.get("g", 1.0) * GAIN.get(c["k"], 0.5), c.get("d", 0.5), c.get("pan", 0.0)
    if k == "boom":
        place(sfx, t, impact(1.2), g, send=hall, amt=0.35); place(sfx, t, braam(55.0), g * 0.55, send=hall, amt=0.3)
    elif k == "hit": place(sfx, t, impact(0.8), g, send=hall, amt=0.25)
    elif k == "cut": place(sfx, t, cut(), g, send=room, amt=0.3)
    elif k == "whoosh": place(sfx, t, whoosh(d, pan or 0.6), g, send=hall, amt=0.2)
    elif k == "swish": place(sfx, t, whoosh(0.22, -0.5), g)
    elif k == "riser": place(sfx, t, riser(d), g, send=hall, amt=0.2)
    elif k == "reverse": place(sfx, t, reverse(d), g)
    elif k == "clack": place(sfx, t, clack(), g, pan=(RNG.random() - 0.5) * 0.4, send=room, amt=0.15)
    elif k == "type": place(sfx, t, clack(True), g, pan=(RNG.random() - 0.5) * 0.6)
    elif k == "shutter": place(sfx, t, shutter(), g, pan=(RNG.random() - 0.5) * 0.3, send=room, amt=0.2)
    elif k == "pop": place(sfx, t, pop(), g, pan=pan, send=room, amt=0.2)
    elif k == "tick": place(sfx, t, tick(), g, pan=(RNG.random() - 0.5) * 0.5)
    elif k == "thud": place(sfx, t, thud(), g, send=room, amt=0.2)
    elif k == "scribble": place(sfx, t, scribble(d), g, pan=-0.15)
    elif k == "glitch": place(sfx, t, glitch(d), g, pan=(RNG.random() - 0.5))
    elif k == "click": place(sfx, t, click(), g)
    elif k == "scan": place(sfx, t, scan(d), g)
    elif k == "counter": place(sfx, t, counter(d), g)
    elif k == "snap": place(sfx, t, snap(), g, pan=(RNG.random() - 0.5) * 0.8)
    elif k == "drone": place(music, t, drone(d), g, send=hall, amt=0.3)
    elif k == "swell": place(sfx, t, swell(d), g, send=hall, amt=0.4)
    elif k == "data": place(sfx, t, data(d), g, pan=pan or (RNG.random() - 0.5) * 0.6)
    elif k == "iris": place(sfx, t, iris(), g, send=room, amt=0.2)
    elif k == "swarm": place(sfx, t, swarm(d), g, send=hall, amt=0.3)
    elif k == "ping": place(sfx, t, ping(2350 if RNG.random() < 0.5 else 3100), g, pan=(RNG.random() - 0.5) * 0.8, send=hall, amt=0.35)
    elif k == "enter": place(sfx, t, enter(), g, send=room, amt=0.2)
    elif k == "trace": place(sfx, t, trace(d), g, pan=pan or -0.5)
    elif k == "hover": place(sfx, t, hover(), g, pan=pan)
    elif k == "mouse": place(sfx, t, mouse(), g, pan=pan, send=room, amt=0.15)
    elif k == "dissolve": place(sfx, t, dissolve(d), g, send=hall, amt=0.4)
    elif k == "end":
        place(sfx, t, impact(0.6), g * 0.8, send=hall, amt=0.5)
        place(music, t, pad_chord([note("A2"), note("E3"), note("A3"), note("C4")], DUR - t + 0.6, 900), 0.9, send=hall, amt=0.5)
        place(music, t, sub808(55.0, DUR - t + 0.5), 0.55)

# ------------------------------------------------------------------ the music
PROG = [("A", ["A2", "C3", "E3", "A3"], 55.0, ["A3", "C4", "E4", "A4", "E4", "C4", "A3", "E4"]),
        ("F", ["F2", "A2", "C3", "F3"], 43.65, ["F3", "A3", "C4", "F4", "C4", "A3", "F3", "C4"]),
        ("C", ["C3", "E3", "G3", "C4"], 65.41, ["C4", "E4", "G4", "C5", "G4", "E4", "C4", "G4"]),
        ("G", ["G2", "B2", "D3", "G3"], 49.0, ["G3", "B3", "D4", "G4", "D4", "B3", "G3", "D4"])]
BAR = 4 * B
def section(t0, t1, kick_on=True, clap_on=True, hats="8", bass=True, pad=True, arp=False, energy=1.0, four=False):
    nb = int(round((t1 - t0) / BAR + 0.49))
    for b in range(nb):
        bt = t0 + b * BAR
        if bt >= t1 - 1e-6: break
        idx = int(round((bt - 7.2) / BAR)) % 4; _, chord, root, arpn = PROG[idx]
        end = min(t1, bt + BAR)
        steps = [s for s in range(16) if bt + s * S16 < end - 1e-6]
        if pad: place(music, bt, pad_chord([note(n) for n in chord], end - bt + 0.05, 1900 + 700 * energy), 2.1 * energy, send=hall, amt=0.35)
        ks = [0, 4, 8, 12] if four else ([0, 6, 10] + ([14] if b % 2 else []))
        for s in steps:
            st = bt + s * S16
            if kick_on and s in ks: place(music, st, kick(), 0.95 * energy); kick_times.append(st)
            if clap_on and s in (4, 12): place(music, st, clap(), 0.8 * energy, send=room, amt=0.35)
            if hats == "8" and s % 2 == 0: place(music, st, hat(), 0.3 * energy * (1.0 if s % 4 == 2 else 0.6), pan=0.25)
            if hats == "16": place(music, st, hat(s % 8 == 6), 0.27 * energy * (1.0 if s % 2 == 0 else 0.55), pan=0.25)
            if arp: place(music, st, pluck(note(arpn[s % 8]) * (2 if b % 2 and s >= 8 else 1)), 0.34 * energy, pan=(-0.45 if s % 2 else 0.45), send=hall, amt=0.4)
        if hats in ("8", "16") and b % 2 == 1:  # a trap roll at the end of every other bar
            for r in range(3): place(music, bt + 14 * S16 + r * S16 * 2 / 3, hat(), 0.16 * energy, pan=-0.2)
        if bass:
            hits = [s for s in ks if s in steps]
            for j, s in enumerate(hits):
                st = bt + s * S16; nxt = (hits[j + 1] if j + 1 < len(hits) else 16)
                place(music, st, sub808(root, (nxt - s) * S16 + 0.02), 0.42 * energy)
                place(music, st, midbass(root * 2, (nxt - s) * S16 + 0.02), 0.3 * energy)
def roll(t0, t1, start_div=2, end_div=8, gain=0.5):
    t = t0
    while t < t1 - 1e-6:
        u = (t - t0) / (t1 - t0); div = start_div * (end_div / start_div) ** u
        place(music, t, clap(), gain * (0.35 + 0.65 * u), send=room, amt=0.3); t += B / div

T0 = cues["T0"]
# open: the clock, then nothing
for k in range(1, 11): place(music, k * B, tick(), 0.18, pan=0.3 * (1 if k % 2 else -1), send=hall, amt=0.3)
place(music, 0.6, pad_chord([note("A2"), note("C3"), note("E3")], 5.9, 1100), 1.1, send=hall, amt=0.5)
# the name, then the site and the work
section(T0["name"], T0["site"], energy=1.0)
section(T0["site"], T0["work"], hats="16", arp=True, energy=1.0)
section(T0["work"], T0["stats"], hats="16", arp=True, energy=1.05)
# archive (the first film's, from the print pile): the beat under the prints, then it falls away under a roll
A = T0["archive"]
section(A, A + 4.2, clap_on=True, hats="8", arp=True, energy=0.85)
section(A + 4.2, T0["what"], kick_on=False, clap_on=False, hats="16", bass=False, energy=0.8)
roll(A + 4.2, T0["what"] - 0.05, 2, 8, 0.45)
# what I do: the heaviest part
section(T0["what"], T0["montage"], hats="16", energy=1.15)
for k in range(4): place(music, T0["what"] + k * 1.8, braam(55.0 if k % 2 == 0 else 43.65, 1.8), 0.38, send=hall, amt=0.25)
# montage: four to the floor, a snare roll that keeps speeding up, then a breath
section(T0["montage"], T0["finale"] - 0.3, hats="16", four=True, energy=1.1, pad=True)
roll(T0["montage"], T0["finale"] - 0.3, 4, 16, 0.5)
# finale, up to the click
section(T0["finale"], T0["finale"] + 4.8, hats="16", arp=True, energy=1.2)

# ------------------------------------------------------------------ mix
# the kick pushes the bass and pads down a little (sidechain)
duck = np.zeros(N)
for kt in kick_times:
    i = int(kt * SR); n = min(int(0.3 * SR), N - i)
    if n > 0: duck[i:i + n] = np.maximum(duck[i:i + n], np.exp(-tt(n) * 12))
music *= (1 - 0.35 * duck)[:, None]
# silence before the drops
for a, b in [(6.6, 7.2), (T0["finale"] - 0.3, T0["finale"])]:
    i0, i1 = int(a * SR), int(b * SR); fade = int(0.03 * SR)
    music[i0:i1] *= 0.0; music[i0 - fade:i0] *= np.linspace(1, 0, fade)[:, None]
def reverb(x, rt, lp):
    n = int(rt * SR); t = tt(n); ir = np.stack([ns(n), ns(n)], 1) * np.exp(-t * 6.9 / rt)[:, None]
    ir[:, 0] = flt(ir[:, 0], "lp", lp); ir[:, 1] = flt(ir[:, 1], "lp", lp); ir /= np.sqrt((ir ** 2).sum(0))
    out = np.stack([sg.fftconvolve(x[:, i], ir[:, i])[: len(x)] for i in range(2)], 1)
    return out
def shelf(x, f=75, keep=0.45):
    """turn the very bottom down, so the sub does not swallow the clacks, shutters and pads"""
    return np.stack([x[:, i] - (1 - keep) * flt(x[:, i], "lp", f) for i in range(2)], 1)
mix = shelf(music, 110, 0.5) * 0.85 + shelf(sfx, 70, 0.55) + reverb(hall, 2.6, 6000) * 0.55 + reverb(room, 0.6, 9000) * 0.9
mix = np.stack([flt(mix[:, i], "hp", 28) for i in range(2)], 1)
for a, b in [(7.11, 7.2), (T0["finale"] - 0.07, T0["finale"])]:
    i0, i1, fd = int(a * SR), int(b * SR), int(0.012 * SR)
    mix[i0 - fd:i0] *= np.linspace(1, 0, fd)[:, None]; mix[i0:i1] = 0
# master: set the level like the references (about -15 dBFS RMS where it plays), then a soft knee on the peaks only
mix = mix[: int(DUR * SR)]
f = int(1.2 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
loud = np.sqrt((mix ** 2).mean(1)); active = loud > 1e-4
mix *= 10 ** (-15.0 / 20) / np.sqrt((mix[active] ** 2).mean())
a_ = np.abs(mix); knee = 0.78
mix = np.where(a_ > knee, np.sign(mix) * (knee + (1 - knee) * np.tanh((a_ - knee) / (1 - knee))), mix) * 0.95
wavfile.write(sys.argv[2], SR, (mix * 32767).astype(np.int16))
rms = 20 * np.log10(np.sqrt((mix ** 2).mean()))
print(f"wrote {sys.argv[2]}: {len(mix) / SR:.2f}s, rms {rms:.1f} dBFS, {len(cues['cues'])} cues, {len(kick_times)} kicks")
