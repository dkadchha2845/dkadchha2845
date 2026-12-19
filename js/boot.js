/* ============================================================
   Loading screen: the DK mark with the name under it, small, in the
   middle. Then the liquid glass (js/flow.js) runs up the window once,
   and what it leaves behind is the page. About a second and a half,
   less on a reload in the same session.

   Reduced motion, a hidden tab or no #boot: no loading screen.
   Every exit is also on a wall clock, so a throttled tab can never
   leave the page covered.
   ============================================================ */
import { getFlow, pose } from "./flow.js?v=2";

/* onOpen: the page is about to show. onNear: most of it is there. onDone: the loading screen is gone. */
export function runBoot({ reduced = false, onOpen = () => {}, onNear = () => {}, onDone = () => {} } = {}) {
  const boot = document.getElementById("boot"), once = (fn) => { let ran = false; return () => { if (!ran) { ran = true; fn(); } }; };
  const open = once(onOpen), near = once(onNear);
  let flow = null;
  const finish = once(() => {
    open(); near();
    if (flow) { flow.hide(); flow.busy = false; flow.el.classList.remove("is-boot"); }
    if (boot) boot.remove();
    try { sessionStorage.setItem("dk-booted", "1"); } catch (e) {}
    onDone();
  });
  if (!boot || reduced || !window.gsap || document.visibilityState === "hidden") { finish(); return; }

  flow = getFlow(); flow.busy = true; flow.el.classList.add("is-boot");
  const logo = boot.querySelector(".boot__logo"), again = document.documentElement.classList.contains("is-rebooted");
  const play = once(() => {
    boot.classList.add("is-named");
    const s = { t: 0 }, IN = again ? 0.35 : 0.6, RUN = 1.05;
    const tl = gsap.timeline({ paused: true })
      .add(open, IN)
      .to(s, {
        t: 1, duration: RUN, ease: "sine.inOut",
        onUpdate() {
          if (s.t <= 0) return;
          const line = flow.draw({ ...pose(s.t, 0.7), slosh: 0.022, time: 2 + s.t * 2.2 });
          boot.style.clipPath = `polygon(0 0,100% 0,${line.reverse().join(",")})`; // the page shows below the glass
        },
      }, IN)
      .add(near, IN + RUN * 0.7);
    // its own clock: while the rest of the page is still being set up, a slow frame holds the motion back instead of skipping it
    let t = 0, last = 0;
    const step = (now) => {
      if (!boot.isConnected) return;
      t += last ? Math.min(34, now - last) / 1000 : 0; last = now;
      tl.time(t);
      if (t < tl.duration()) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  });
  (logo.decode ? logo.decode() : Promise.resolve()).then(play, play);
  setTimeout(play, 2500);   // slow network: go on with what there is
  setTimeout(finish, 6500); // wall clock
}
