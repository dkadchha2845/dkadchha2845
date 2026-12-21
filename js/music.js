/* ============================================================
   Music. The list is data/music.json: title, artist, src, and an
   optional link (the arrow on the card). It is on by default:
   browsers let a page make sound only after the visitor's first
   click, tap or key press, so it waits, showing "on", and starts on
   that first press (unless that press is the one turning it off).
   Turning it off is remembered. Nothing is downloaded until it starts.

     #soundToggle   the speaker in the nav: music on / off
     #player        the round grille in the corner; opens into the card

   While it plays, the music is measured (bass, mid, high: 0..1) and
   shared as window.dkAudio. The dots on the button and the card
   (grille.js) follow it, and so does the field in the hero (main.js).
   ============================================================ */
import { grille, meter as strip } from "./grille.js?v=3";
const KEY = "dk-music";
export const audio = (window.dkAudio = { on: false, bass: 0, mid: 0, high: 0 });

(function music() {
  const box = document.getElementById("player"), toggle = document.getElementById("soundToggle");
  if (!box || !toggle) return;
  const $ = (id) => document.getElementById(id);
  const pill = $("playerPill"), card = $("playerCard"), title = $("trackTitle"), artist = $("trackArtist"), link = $("trackLink");
  const seek = $("trackSeek"), volume = $("trackVolume"), play = $("trackPlay"), list = $("trackList"), note = $("trackNote");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const key = grille($("playerGrille"), audio, { reduced }), dots = strip($("playerMeter")), bars = new Float32Array(24);

  const player = new Audio();
  player.preload = "none";
  let tracks = [], now = 0, level = 0.7, want = false, auto = true, ctx = null, gain = null, meter = null, freq = null, raf = 0, seeking = false, stopping = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; if (s.volume >= 0 && s.volume <= 1) level = s.volume; now = s.track | 0; auto = s.on !== false; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ track: now, volume: level, on: auto })); } catch (e) {} };

  /* ---- the sound ---- */
  function wire() { // on the first press: browsers only allow sound after one
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC(); gain = ctx.createGain(); meter = ctx.createAnalyser();
    gain.gain.value = 0; meter.fftSize = 1024; meter.smoothingTimeConstant = 0.72;
    ctx.createMediaElementSource(player).connect(meter); meter.connect(gain); gain.connect(ctx.destination);
    freq = new Uint8Array(meter.frequencyBinCount);
  }
  const loud = () => level * level; // closer to how loudness is heard
  const fade = (to, s) => {
    if (!gain) { player.volume = to; return; }
    const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(to, t + s);
  };
  function show() {
    const t = tracks[now];
    title.textContent = t.title; artist.textContent = t.artist || "";
    link.hidden = !t.link; if (t.link) link.href = t.link;
    [...list.children].forEach((li, i) => li.firstChild.setAttribute("aria-current", i === now ? "true" : "false"));
    if ("mediaSession" in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist || "" });
  }
  function state() {
    audio.on = want;
    box.classList.toggle("is-on", want); toggle.classList.toggle("is-on", want);
    toggle.setAttribute("aria-pressed", want); toggle.setAttribute("aria-label", want ? "Turn music off" : "Turn music on");
    play.setAttribute("aria-label", want ? "Pause" : "Play"); play.classList.toggle("is-on", want);
    key.wake();
  }
  async function start() {
    if (!tracks.length) return;
    clearTimeout(stopping);
    want = true; note.textContent = ""; state(); disarm();
    if (!auto) { auto = true; save(); }
    wire();
    const src = new URL(tracks[now].src, location.href).href;
    if (player.src !== src) player.src = src;
    if (!raf) raf = requestAnimationFrame(tick);
    try { if (ctx && ctx.state === "suspended") await ctx.resume(); await player.play(); fade(loud(), 0.7); }
    catch (e) {
      if (e && e.name === "AbortError") return;
      if (e && e.name === "NotAllowedError") { arm(); return; } // the browser wants a press first: still on, still waiting
      want = false; state(); note.textContent = "This track could not be played.";
    }
  }
  function stop() {
    want = false; state(); fade(0, 0.35); disarm();
    if (auto) { auto = false; save(); }
    stopping = setTimeout(() => player.pause(), 380);
  }
  function pick(i, go = want) {
    now = (i + tracks.length) % tracks.length;
    player.pause(); player.removeAttribute("src"); seek.value = 0; seek.style.setProperty("--p", "0%");
    show(); save();
    if (go) start();
  }
  player.addEventListener("ended", () => pick(now + 1, true));
  player.addEventListener("error", () => { if (want && player.getAttribute("src")) { want = false; state(); note.textContent = "This track could not be loaded."; } });
  player.addEventListener("timeupdate", () => {
    if (seeking || !player.duration) return;
    const p = (player.currentTime / player.duration) * 100;
    seek.value = p; seek.style.setProperty("--p", p + "%");
  });

  /* ---- on by default: the first press that the browser counts starts it ---- */
  const PRESSES = ["pointerdown", "pointerup", "keydown", "click"];
  let waiting = false;
  function arm() { if (!waiting) { waiting = true; PRESSES.forEach((t) => addEventListener(t, first, true)); } }
  function disarm() { if (waiting) { waiting = false; PRESSES.forEach((t) => removeEventListener(t, first, true)); } }
  function first(e) {
    if (navigator.userActivation && !navigator.userActivation.isActive) return; // a scroll, a touch that is not a tap yet, Esc
    disarm();
    if (!want || (e.target.closest && e.target.closest("#soundToggle, #trackPlay"))) return; // this press turns it off
    start();
  }

  /* ---- what it looks like ---- */
  const band = (lo, hi) => { let s = 0; const n = freq.length / (ctx.sampleRate / 2), a = Math.floor(lo * n), b = Math.max(a + 1, Math.ceil(hi * n)); for (let i = a; i < b; i++) s += freq[i]; return s / (b - a) / 255; };
  const follow = (k, v) => { audio[k] += (v - audio[k]) * (v > audio[k] ? 0.5 : 0.1); }; // quick up, slow down
  function tick() {
    raf = requestAnimationFrame(tick);
    const live = meter && want;
    if (live) {
      meter.getByteFrequencyData(freq);
      follow("bass", Math.max(0, band(35, 130) - 0.35) * 1.5); follow("mid", band(300, 2200)); follow("high", band(3500, 11000));
    } else ["bass", "mid", "high"].forEach((k) => follow(k, 0));
    let most = 0;
    for (let i = 0; i < bars.length; i++) { // an octave every three bars or so, highs lifted to match the lows
      const f = 50 * 1.26 ** i, v = live ? Math.max(0, band(f, f * 1.26) * (0.72 + i * 0.024) - 0.08) : 0;
      bars[i] += (v - bars[i]) * (v > bars[i] ? 0.6 : 0.16); most = Math.max(most, bars[i]);
    }
    if (!reduced && box.classList.contains("is-open")) dots.draw(bars);
    if (!want && most < 0.01 && audio.bass + audio.mid + audio.high < 0.01) {
      cancelAnimationFrame(raf); raf = 0; audio.bass = audio.mid = audio.high = 0; bars.fill(0); dots.draw(bars);
    }
  }

  /* ---- controls ---- */
  const flip = () => (want ? stop() : start());
  toggle.addEventListener("click", flip); play.addEventListener("click", flip);
  $("trackPrev").addEventListener("click", () => (player.currentTime > 4 ? (player.currentTime = 0) : pick(now - 1)));
  $("trackNext").addEventListener("click", () => pick(now + 1));
  seek.addEventListener("input", () => { seeking = true; seek.style.setProperty("--p", seek.value + "%"); });
  seek.addEventListener("change", () => { seeking = false; if (player.duration) player.currentTime = (seek.value / 100) * player.duration; });
  const setVolume = () => { level = volume.value / 100; volume.style.setProperty("--p", volume.value + "%"); box.classList.toggle("is-quiet", level === 0); if (want) fade(loud(), 0.08); };
  volume.value = Math.round(level * 100); setVolume();
  volume.addEventListener("input", setVolume); volume.addEventListener("change", save);
  if ("mediaSession" in navigator) [["play", start], ["pause", stop], ["nexttrack", () => pick(now + 1)], ["previoustrack", () => pick(now - 1)]].forEach(([k, f]) => { try { navigator.mediaSession.setActionHandler(k, f); } catch (e) {} });

  const open = (yes, back = false) => {
    box.classList.toggle("is-open", yes); pill.setAttribute("aria-expanded", yes); card.inert = !yes; pill.inert = yes;
    if (yes) play.focus({ preventScroll: true }); else if (back) pill.focus({ preventScroll: true });
  };
  open(false);
  pill.addEventListener("click", () => open(true));
  $("playerClose").addEventListener("click", () => open(false, true));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("is-open")) open(false, true); });
  document.addEventListener("pointerdown", (e) => { if (box.classList.contains("is-open") && !box.contains(e.target) && !toggle.contains(e.target)) open(false); });

  fetch("/data/music.json").then((r) => r.json()).then((d) => {
    tracks = (d.tracks || []).filter((t) => t && t.title && t.src);
    if (!tracks.length) return;
    now = now >= 0 && now < tracks.length ? now : 0;
    tracks.forEach((t, i) => {
      const li = document.createElement("li"), b = document.createElement("button"), n = document.createElement("i"), s = document.createElement("span");
      b.type = "button"; b.className = "player__track"; n.textContent = String(i + 1).padStart(2, "0"); s.textContent = t.title;
      b.append(n, s); b.addEventListener("click", () => (i === now ? flip() : pick(i, true)));
      li.appendChild(b); list.appendChild(li);
    });
    show();
    if (auto) { want = true; arm(); } // on, waiting for the first press
    state();
    document.documentElement.classList.add("has-music");
  }).catch(() => {});
})();
