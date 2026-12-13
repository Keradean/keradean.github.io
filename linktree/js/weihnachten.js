// Weihnachtlich, nur vom 1. Dezember bis 6. Januar.
// Zum Testen: ?weihnacht an, ?weihnacht=aus aus (nur auf localhost).
(() => {
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  const param = isLocal ? new URLSearchParams(location.search).get("weihnacht") : null;
  const now = new Date();
  const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
  const active = param === "aus" ? false : param !== null || inSeason;
  if (!active) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const start = () => {
    const head = document.querySelector(".links__head");
    if (!head) return;
    document.documentElement.classList.add("xmas");

    const gruss = document.createElement("p");
    gruss.className = "links__gruss";
    gruss.textContent = "Frohe Weihnachten und einen guten Rutsch";
    head.append(gruss);

    if (reduceMotion) return;

    const canvas = document.createElement("canvas");
    canvas.className = "xmas-snow";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, last = performance.now();
    const flakes = Array.from({ length: 60 }, () => ({
      x: Math.random(), y: Math.random(),
      z: 0.3 + Math.random() * 0.7,
      ph: Math.random() * 6.283,
    }));
    const size = () => {
      const r = window.devicePixelRatio || 1;
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * r; canvas.height = h * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    size();
    window.addEventListener("resize", size);

    const tick = (t) => {
      const dt = Math.min(t - last, 50);
      last = t;
      if (!document.hidden && w) {
        ctx.clearRect(0, 0, w, h);
        for (const f of flakes) {
          f.y += (0.00005 + f.z * 0.00007) * dt;
          f.ph += dt * 0.0009;
          if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
          const x = f.x * w + Math.sin(f.ph) * 14 * f.z;
          ctx.beginPath();
          ctx.arc(x, f.y * h, 0.8 + f.z * 1.7, 0, 6.283);
          ctx.fillStyle = `rgba(240,238,232,${(0.25 + f.z * 0.5).toFixed(2)})`;
          ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
