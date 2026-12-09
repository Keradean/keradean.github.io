// Linkseite: Lichtschein am Mauszeiger (.cursor-glow in css/index.css) und Knöpfe, die dem Zeiger leicht folgen,
// beides wie auf der Startseite
// nur mit Maus und ohne "Bewegung reduzieren"
(() => {
  "use strict";

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reduceMotion) return;

  const layer = document.createElement("div");
  layer.className = "links-glow-layer";
  layer.setAttribute("aria-hidden", "true");
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  layer.appendChild(glow);
  document.body.prepend(layer);

  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let running = false;

  // zieht weich hinterher
  const tick = () => {
    x += (tx - x) * 0.25;
    y += (ty - y) * 0.25;
    glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) {
      window.requestAnimationFrame(tick);
    } else {
      running = false;
    }
  };

  document.addEventListener(
    "pointermove",
    (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!glow.classList.contains("is-on")) {
        x = tx;
        y = ty;
        glow.classList.add("is-on");
      }
      if (!running) {
        running = true;
        window.requestAnimationFrame(tick);
      }
    },
    { passive: true }
  );

  document.documentElement.addEventListener("pointerleave", () => glow.classList.remove("is-on"));

  // Knöpfe und Symbole folgen dem Zeiger leicht (wie .btn in js/index.js)
  const pull = (el, maxPull) => {
    const MAGNET = 0.18; // Anteil des Abstands zur Mitte
    const clamp = (v) => Math.max(-maxPull, Math.min(maxPull, v));
    el.addEventListener(
      "pointermove",
      (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${clamp((e.clientX - (r.left + r.width / 2)) * MAGNET)}px`);
        el.style.setProperty("--my", `${clamp((e.clientY - (r.top + r.height / 2)) * MAGNET)}px`);
      },
      { passive: true }
    );
    el.addEventListener("pointerleave", () => {
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    });
  };

  document.querySelectorAll(".links__btn").forEach((el) => pull(el, 7));
  document.querySelectorAll(".links__social a").forEach((el) => pull(el, 5));
})();
