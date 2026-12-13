// Dezentes Feuerwerk in der Silvesternacht: am 1. Januar von 0:00 bis 2:00 Uhr (Uhr des Besuchers).
// Zum Testen auf dem eigenen Rechner: ?feuerwerk (localhost). Mit reduzierter Bewegung bleibt es aus.
(() => {
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  const forced = isLocal && new URLSearchParams(location.search).has("feuerwerk");
  const now = new Date();
  const newYearNight = now.getMonth() === 0 && now.getDate() === 1 && now.getHours() < 2;
  if (!forced && !newYearNight) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Markierung, damit Schnee und Baum (weihnachten.js, weihnachtsbaum.js) in dieser Zeit pausieren; das Skript muss vor ihnen laufen
  document.documentElement.classList.add("feuerwerk");

  const COLORS = ["236,233,226", "217,199,160", "243,192,75"]; // Off-White, Champagner, Gold
  const GRAVITY = 0.00006;

  const start = () => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:50;pointer-events:none";
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    const size = () => {
      const r = window.devicePixelRatio || 1;
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * r; canvas.height = h * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    size();
    window.addEventListener("resize", size);

    const rockets = [];
    const sparks = [];
    let nextLaunch = 400;
    let last = performance.now();

    const launch = () => {
      const x = w * (0.12 + Math.random() * 0.76);
      rockets.push({ x, y: h, vy: -(0.55 + Math.random() * 0.25) * Math.min(1, h / 800 + 0.4), target: h * (0.18 + Math.random() * 0.32), color: COLORS[(Math.random() * COLORS.length) | 0] });
    };

    const burst = (x, y, color) => {
      const count = 46 + ((Math.random() * 24) | 0);
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * 6.283 + Math.random() * 0.2;
        const speed = 0.08 + Math.random() * 0.17;
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, decay: 0.0004 + Math.random() * 0.0004, color });
      }
    };

    const tick = (t) => {
      const dt = Math.min(t - last, 50);
      last = t;
      ctx.clearRect(0, 0, w, h);
      if (!document.hidden) {
        nextLaunch -= dt;
        if (nextLaunch <= 0) {
          launch();
          nextLaunch = 700 + Math.random() * 1400;
        }
        for (let i = rockets.length - 1; i >= 0; i -= 1) {
          const r = rockets[i];
          r.y += r.vy * dt;
          ctx.fillStyle = `rgba(${r.color},0.7)`;
          ctx.fillRect(r.x, r.y, 1.5, 6);
          if (r.y <= r.target) {
            burst(r.x, r.y, r.color);
            rockets.splice(i, 1);
          }
        }
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i];
          s.vy += GRAVITY * dt;
          s.vx *= 0.995;
          s.x += s.vx * dt; s.y += s.vy * dt;
          s.life -= s.decay * dt;
          if (s.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.fillStyle = `rgba(${s.color},${(s.life * 0.9).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.2 + s.life * 0.8, 0, 6.283);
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
