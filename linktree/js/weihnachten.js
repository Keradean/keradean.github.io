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

  const SVG = "http://www.w3.org/2000/svg";
  const COLORS = ["#E5484D", "#FFC53D", "#3E9BF0", "#4CB56F", "#F76FA5"];

  const twinkle = (root) =>
    root.querySelectorAll(".tw").forEach((el, i) => {
      el.style.animationDelay = `-${(i * 0.55).toFixed(2)}s`; // per Skript, nicht als Inline-Attribut (CSP)
    });

  // Kranz um das Logo, Zeichnung angelehnt an sitechristmastree.com (MIT-Lizenz), hier nachgebaut
  const kranz = () => {
    const avatar = document.querySelector(".links__avatar");
    if (!avatar) return;
    let leaves = "";
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * 2 * Math.PI;
      const x = (100 + 58 * Math.cos(a)).toFixed(1);
      const y = (100 + 58 * Math.sin(a)).toFixed(1);
      const rot = (i * 18 + 90).toFixed(0);
      leaves += `<ellipse cx="${x}" cy="${y}" rx="20" ry="11" transform="rotate(${rot} ${x} ${y})" fill="${i % 2 ? "#2F8F54" : "#4CB56F"}"/>`;
    }
    let berries = "";
    [[154.5, 120, 0], [138, 152, 1], [100, 158, 2], [58, 148, 0], [44, 112, 3], [66, 62, 0], [118, 44, 1], [150, 78, 2]].forEach(([x, y, c], i) => {
      const col = ["#E5484D", "#FFC53D", "#FFF4DC", "#F76FA5"][c];
      berries += `<circle cx="${x}" cy="${y}" r="5.5" fill="${col}"/><circle cx="${x - 1.8}" cy="${y - 1.8}" r="1.5" fill="#fff" opacity="0.75"/>`;
    });
    let sparks = "";
    [[160, 100], [128, 154], [76, 158], [42, 122], [60, 58], [110, 42], [152, 64]].forEach(([x, y]) => {
      sparks += `<circle class="tw" cx="${x}" cy="${y}" r="2.6" fill="#FFF1B0"/>`;
    });
    const bow =
      '<g transform="translate(100 158) scale(1.5)"><path d="M0 0 l-9 14 l7 -3 l2 7 l2 -7 l7 3z" fill="#C73A3F"/>'
      + '<path d="M0 0 q-16 -14 -22 -4 q-3 9 22 4 q25 5 22 -4 q-6 -10 -22 4z" fill="#E5484D"/><circle cx="0" cy="-1" r="4.5" fill="#F0676B"/></g>';
    const wrap = document.createElement("span");
    wrap.className = "xmas-kranz";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = `<svg xmlns="${SVG}" viewBox="0 0 200 200" focusable="false"><g>${leaves}</g>${berries}${sparks}${bow}</svg>`;
    avatar.append(wrap);
    twinkle(wrap);
  };

  // Lichterkette: ein 160 Einheiten breites Stück wird über die Seitenbreite wiederholt
  const lichterkette = () => {
    const bar = document.createElement("div");
    bar.className = "xmas-lichter";
    bar.setAttribute("aria-hidden", "true");
    document.body.prepend(bar);

    const segment = () => {
      let bulbs = "";
      for (let i = 1; i <= 5; i += 1) {
        const t = (i - 0.5) / 5;
        const x = 2 * (1 - t) * t * 80 + t * t * 160; // Punkt auf der quadratischen Kurve (0,6) (80,40) (160,6)
        const y = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 40 + t * t * 6;
        const col = COLORS[i - 1];
        bulbs += `<circle class="tw" cx="${x.toFixed(1)}" cy="${(y + 7).toFixed(1)}" r="9" fill="${col}" opacity="0.28"/>`
          + `<ellipse cx="${x.toFixed(1)}" cy="${(y + 7).toFixed(1)}" rx="3.6" ry="5" fill="${col}"/>`;
      }
      return `<svg xmlns="${SVG}" viewBox="0 0 160 44" preserveAspectRatio="none" focusable="false"><path d="M0 6 Q80 40 160 6" fill="none" stroke="#7d848e" stroke-width="1.2"/>${bulbs}</svg>`;
    };

    const build = () => {
      const count = Math.ceil(window.innerWidth / 160) + 1;
      bar.innerHTML = segment().repeat(count);
      twinkle(bar);
    };
    build();
    let timer;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(build, 150);
    });
  };

  const start = () => {
    const head = document.querySelector(".links__head");
    if (!head) return;
    document.documentElement.classList.add("xmas");

    const gruss = document.createElement("p");
    gruss.className = "links__gruss";
    gruss.textContent = "Frohe Weihnachten und einen guten Rutsch";
    head.append(gruss);

    kranz();
    lichterkette();

    if (reduceMotion || document.documentElement.classList.contains("feuerwerk")) return; // kein Schnee, solange Feuerwerk läuft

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
