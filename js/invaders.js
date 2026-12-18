/* Spiel auf der 404-Seite: Die Zahl 404 greift an, man schießt sie ab.
   Eigener Code, ohne Bilder und ohne externe Quellen. Farben kommen aus den CSS-Variablen der Seite.
   Steuerung: Leertaste und Pfeiltasten, am Handy die drei Tasten unter dem Spielfeld. */
(() => {
  "use strict";

  const canvas = document.getElementById("spiel");
  const startButton = document.getElementById("spiel-start");
  const actions = document.getElementById("spiel-aktionen");
  const status = document.getElementById("spiel-status");
  if (!canvas || !startButton || !canvas.getContext) return;

  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  // Logische Spielgröße: mindestens 400 x 300, sonst passend zur Fläche. Das Feld füllt die Seite unter dem Menü.
  let W = 480;
  let H = 320;
  let SHIP_Y = H - 24;
  const layout = () => {
    const r = canvas.getBoundingClientRect();
    const cssW = Math.max(1, r.width);
    const cssH = Math.max(1, r.height);
    const s = Math.max((cssW < 700 ? 400 : 560) / cssW, (cssW < 700 ? 300 : 380) / cssH);
    W = Math.round(cssW * s);
    H = Math.round(cssH * s);
    // Auf Touch-Geräten liegen die Tasten über dem unteren Rand, das Schiff steht darüber
    const reserve = window.matchMedia("(pointer: coarse)").matches ? 90 * (H / cssH) : 0;
    SHIP_Y = Math.round(H - 24 - reserve);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  };
  layout();

  const css = getComputedStyle(document.documentElement);
  const color = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  const FG = color("--fg", "#dfe5eb");
  const ACCENT = color("--accent", "#d9c7a0");
  const MUTE = color("--mute", "#8a9099");

  // ===== Bilder aus Punkten =====
  const ALIEN = [
    ["00111100", "01111110", "11011011", "11111111", "01111110", "00100100", "01000010", "10000001"],
    ["00111100", "01111110", "11011011", "11111111", "01111110", "00100100", "00011000", "00100100"],
  ];
  const SHIP = ["0000110000", "0001111000", "0111111110", "1111111111", "1111111111"];
  const DIGITS = {
    4: ["10010", "10010", "10010", "11111", "00010", "00010", "00010"],
    0: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  };

  const drawSprite = (rows, x, y, cell) => {
    for (let r = 0; r < rows.length; r += 1) {
      for (let c = 0; c < rows[r].length; c += 1) {
        if (rows[r][c] === "1") ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
      }
    }
  };

  // ===== Zustand =====
  const ALIEN_W = 16;
  const ALIEN_H = 16;
  const GAP_X = 22;
  const GAP_Y = 20;
  const SHIP_W = 20;
  const SHIP_H = 10;

  let state = "bereit"; // bereit, laeuft, vorbei
  let aliens = [];
  let shots = [];
  let enemyShots = [];
  let ship;
  let dir;
  let drop;
  let score;
  let lives;
  let wave;
  let frameTick;
  let enemyTimer;
  let shotCooldown;
  let invulnerable;
  let total;
  let last = 0;
  let raf = 0;
  let message = "";
  let messageTimer = 0;
  const keys = { left: false, right: false, fire: false };

  const spawnWave = () => {
    aliens = [];
    const pattern = ["4", "0", "4"];
    const cols = pattern.length * 5 + (pattern.length - 1);
    const startX = (W - cols * GAP_X) / 2 + (GAP_X - ALIEN_W) / 2;
    const startY = Math.max(34, Math.round(H * 0.13)) + Math.min(wave - 1, 3) * 6;
    pattern.forEach((digit, d) => {
      DIGITS[digit].forEach((row, r) => {
        [...row].forEach((cell, c) => {
          if (cell === "1") aliens.push({ x: startX + (d * 6 + c) * GAP_X, y: startY + r * GAP_Y, alive: true });
        });
      });
    });
    total = aliens.length;
    dir = 1;
    drop = 0;
    enemyShots = [];
    shots = [];
  };

  const updateStatus = () => {
    status.textContent = `Punkte ${score}, Leben ${lives}, Welle ${wave}`;
  };

  const reset = () => {
    ship = { x: W / 2 - SHIP_W / 2 };
    score = 0;
    lives = 3;
    wave = 1;
    frameTick = 0;
    enemyTimer = 1.2;
    shotCooldown = 0;
    invulnerable = 0;
    message = "";
    spawnWave();
    updateStatus();
  };

  const say = (text, seconds) => {
    message = text;
    messageTimer = seconds;
  };

  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // ===== Ablauf =====
  const step = (dt) => {
    // Schiff
    const move = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    ship.x = Math.max(4, Math.min(W - SHIP_W - 4, ship.x + move * 230 * dt));
    shotCooldown -= dt;
    if (keys.fire && shotCooldown <= 0 && shots.length < 3) {
      shots.push({ x: ship.x + SHIP_W / 2 - 1, y: SHIP_Y - 6, w: 2, h: 8 });
      shotCooldown = 0.32;
    }
    invulnerable = Math.max(0, invulnerable - dt);

    // Schüsse
    shots.forEach((s) => (s.y -= 330 * dt));
    shots = shots.filter((s) => s.y + s.h > 0);
    enemyShots.forEach((s) => (s.y += (130 + wave * 12) * dt));
    enemyShots = enemyShots.filter((s) => s.y < H);

    // Schwarm: wird schneller, je weniger übrig sind
    const alive = aliens.filter((a) => a.alive);
    const speed = (26 + wave * 6) + (1 - alive.length / total) * 70;
    const minX = Math.min(...alive.map((a) => a.x));
    const maxX = Math.max(...alive.map((a) => a.x + ALIEN_W));
    let dx = dir * speed * dt;
    if ((dir > 0 && maxX + dx > W - 6) || (dir < 0 && minX + dx < 6)) {
      dir = -dir;
      dx = 0;
      aliens.forEach((a) => (a.y += 9));
    }
    aliens.forEach((a) => (a.x += dx));
    frameTick += dt * (2 + (1 - alive.length / total) * 4);

    // Treffer: eigene Schüsse gegen die Zahl
    shots.forEach((s) => {
      for (const a of alive) {
        if (a.alive && overlap(s, { x: a.x, y: a.y, w: ALIEN_W, h: ALIEN_H })) {
          a.alive = false;
          s.y = -20;
          score += 10;
          updateStatus();
          break;
        }
      }
    });
    aliens = aliens.filter((a) => a.alive);

    // Gegner schießen (nur der unterste je Spalte)
    enemyTimer -= dt;
    if (enemyTimer <= 0 && aliens.length) {
      const bottoms = new Map();
      aliens.forEach((a) => {
        const key = Math.round(a.x / GAP_X);
        if (!bottoms.has(key) || bottoms.get(key).y < a.y) bottoms.set(key, a);
      });
      const list = [...bottoms.values()];
      const a = list[Math.floor(Math.random() * list.length)];
      enemyShots.push({ x: a.x + ALIEN_W / 2 - 1, y: a.y + ALIEN_H, w: 2, h: 8 });
      enemyTimer = Math.max(0.35, 1.1 - wave * 0.1) * (0.6 + Math.random() * 0.8);
    }

    // Treffer: Gegner gegen das Schiff
    const box = { x: ship.x, y: SHIP_Y, w: SHIP_W, h: SHIP_H };
    if (!invulnerable) {
      const hit = enemyShots.find((s) => overlap(s, box));
      if (hit) {
        enemyShots = enemyShots.filter((s) => s !== hit);
        lives -= 1;
        invulnerable = 1.4;
        updateStatus();
        if (lives <= 0) return endGame("Die 404 hat gewonnen.");
      }
    }
    if (aliens.some((a) => a.y + ALIEN_H >= SHIP_Y - 2)) return endGame("Die 404 ist gelandet.");

    // Welle geschafft
    if (!aliens.length) {
      wave += 1;
      spawnWave();
      updateStatus();
      say(`Welle ${wave}`, 1.4);
    }
    messageTimer = Math.max(0, messageTimer - dt);
  };

  const endGame = (text) => {
    state = "vorbei";
    say(text, 999);
    startButton.textContent = "Nochmal spielen";
    actions.hidden = false;
    status.textContent = `${text} Punkte ${score}, erreichte Welle ${wave}.`;
  };

  // ===== Zeichnen =====
  const text = (t, x, y, size, fill) => {
    ctx.fillStyle = fill;
    ctx.font = `500 ${size}px Oswald, "Arial Narrow", Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(t, x, y);
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = FG;
    const frame = Math.floor(frameTick) % 2;
    aliens.forEach((a) => drawSprite(ALIEN[frame], a.x, a.y, 2));

    ctx.fillStyle = ACCENT;
    shots.forEach((s) => ctx.fillRect(s.x, s.y, s.w, s.h));
    ctx.fillStyle = FG;
    enemyShots.forEach((s) => ctx.fillRect(s.x, s.y, s.w, s.h));

    if (state === "laeuft" && (!invulnerable || Math.floor(invulnerable * 10) % 2 === 0)) {
      ctx.fillStyle = ACCENT;
      drawSprite(SHIP, ship.x, SHIP_Y, 2);
    }

    // Anzeige: Punkte links, Leben rechts
    ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = MUTE;
    ctx.textAlign = "left";
    ctx.fillText(`PUNKTE ${score}`, 10, 18);
    ctx.textAlign = "right";
    ctx.fillText(`LEBEN ${lives}`, W - 10, 18);

    const textY = Math.max(34, Math.round(H * 0.13)) + 7 * GAP_Y + 40;
    if (state === "bereit") {
      text("Seite nicht gefunden.", W / 2, textY, 30, FG);
      text("Schieß die 404 ab. Leertaste oder Knopf startet.", W / 2, textY + 26, 15, MUTE);
    } else if (message && messageTimer > 0) {
      text(message, W / 2, textY, state === "vorbei" ? 30 : 24, ACCENT);
    }
  };

  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (state === "laeuft") step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  };

  // ===== Start und Pause =====
  const start = () => {
    reset();
    state = "laeuft";
    actions.hidden = true;
  };

  startButton.addEventListener("click", start);

  // Leertaste startet (und startet neu), solange kein anderes Bedienelement den Fokus hat
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || state === "laeuft") return;
    const el = document.activeElement;
    if (el && el !== document.body && el !== document.documentElement) return;
    const r = canvas.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return; // Feld nicht im Bild: Leertaste scrollt wie gewohnt
    e.preventDefault();
    start();
  });

  const pauseWhenAway = () => {
    // Läuft das Spiel, aber der Tab ist weg oder das Feld nicht sichtbar, wird die Zeit angehalten
    keys.left = keys.right = keys.fire = false;
  };
  document.addEventListener("visibilitychange", pauseWhenAway);
  window.addEventListener("blur", pauseWhenAway);

  // ===== Tastatur =====
  const map = { ArrowLeft: "left", ArrowRight: "right", Space: "fire" };
  const onKey = (down) => (e) => {
    const key = map[e.code];
    if (!key || state !== "laeuft") return;
    keys[key] = down;
    e.preventDefault(); // sonst scrollt die Seite oder die Leertaste drückt den fokussierten Knopf
  };
  window.addEventListener("keydown", onKey(true));
  window.addEventListener("keyup", onKey(false));

  // ===== Tasten am Handy =====
  document.querySelectorAll("[data-spiel]").forEach((btn) => {
    const key = btn.dataset.spiel;
    const set = (v) => (e) => {
      keys[key] = v;
      if (v) e.preventDefault();
    };
    btn.addEventListener("pointerdown", set(true));
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, set(false)));
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
  });

  window.addEventListener("resize", () => {
    layout();
    if (state !== "laeuft") {
      reset();
      return;
    }
    ship.x = Math.max(4, Math.min(W - SHIP_W - 4, ship.x));
    const over = Math.max(0, Math.max(...aliens.map((a) => a.x + ALIEN_W)) - (W - 6));
    aliens.forEach((a) => (a.x -= over));
  });

  // Tippen auf das Feld startet am Handy
  canvas.addEventListener("pointerdown", () => {
    if (state !== "laeuft") start();
  });

  // Läuft nur, solange das Spielfeld im Bild ist
  reset();
  state = "bereit";
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      const visible = entries[0].isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      } else if (!visible && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        keys.left = keys.right = keys.fire = false;
      }
    }, { threshold: 0.2 }).observe(canvas);
  } else {
    raf = requestAnimationFrame(loop);
  }
})();
