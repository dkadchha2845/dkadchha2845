// Renders tools/film/film.html frame by frame in headless Chrome and saves JPEGs.
//   node tools/film/render.mjs --url http://localhost:4175/tools/film/film.html --out DIR [--from 0] [--to 46.8] [--fps 60] [--times 1,2.5] [--cues FILE]
// The page must be served over http (fonts and images load relative to it).
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("url"), OUT = arg("out"), FPS = +arg("fps", 60), FROM = +arg("from", 0), TO = arg("to"), TIMES = arg("times"), CUES = arg("cues");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
mkdirSync(OUT, { recursive: true });

const dir = mkdtempSync(join(tmpdir(), "film-"));
const p = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--window-size=1920,1080", "--hide-scrollbars", "--force-device-scale-factor=1", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const port = await new Promise((ok) => { let b = ""; p.stderr.on("data", (d) => { b += d; const m = b.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); });
const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map(), errors = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value).join(" ")); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } };
const send = (method, params = {}) => new Promise((ok) => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
const js = async (code) => { const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };

try {
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: URL });
  await js(`new Promise((ok, no) => { const s = Date.now(); (function w() { if (window.READY) ok(1); else if (Date.now() - s > 60000) no(new Error("not ready")); else setTimeout(w, 50); })(); })`);
  if (CUES) writeFileSync(CUES, JSON.stringify({ fps: FPS, ...(await js("window.FILM")), cues: await js("window.CUES") }, null, 1));
  const dur = await js("window.FILM.DUR");
  const list = TIMES ? TIMES.split(",").map(Number) : [];
  if (!TIMES) { const end = TO ? +TO : dur; for (let f = Math.round(FROM * FPS); f < Math.round(end * FPS); f++) list.push(f / FPS); }
  const t0 = Date.now();
  for (const t of list) {
    await js(`renderFrame(${t})`);
    const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 93, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
    const name = TIMES ? `t_${t.toFixed(2).padStart(6, "0")}.jpg` : `f_${String(Math.round(t * FPS)).padStart(5, "0")}.jpg`;
    writeFileSync(join(OUT, name), Buffer.from(r.result.data, "base64"));
  }
  console.log(`rendered ${list.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s` + (errors.length ? `\nerrors: ${errors.join(" | ")}` : ""));
} catch (e) { console.log("FAILED", e.message, errors.join(" | ")); process.exitCode = 1; }
finally { const gone = new Promise((r) => p.once("exit", r)); p.kill(); await gone; ws.close(); rmSync(dir, { recursive: true, force: true }); }
