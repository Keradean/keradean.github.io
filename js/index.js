(() => {
  const root = document.documentElement;

  // ===== Einblenden beim Scrollen =====
  // Liste muss zur Liste in css/index.css passen
  const REVEAL = [
    ".reveal",
    ".section__head > .label",
    ".prose > *",
    ".cards > li",
    ".timeline > li",
    ".steps > li",
    ".faq details",
    ".more",
    ".contact__lead",
    ".contact__actions",
    ".contact__links",
    ".packages__note",
  ].join(",");
  const revealItems = document.querySelectorAll(REVEAL);

  // Karten nacheinander einblenden
  revealItems.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.matches(REVEAL));
    const i = siblings.indexOf(el);
    if (i > 0) el.style.setProperty("--delay", `${Math.min(i, 4) * 60}ms`);
  });

  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -4% 0px", threshold: 0.05 }
    );

    revealItems.forEach((el) => revealObserver.observe(el));
  }

  // ===== Aktiver Link in der Navigation =====
  const navLinks = [...document.querySelectorAll(".nav__links a[href^='#']")];
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    const setActive = (id) => {
      navLinks.forEach((link) => {
        if (link.getAttribute("href") === `#${id}`) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    const navObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      // aktiv, sobald der Abschnitt die Bildschirmmitte erreicht
      { rootMargin: "-50% 0px -50% 0px" }
    );

    sections.forEach((section) => navObserver.observe(section));
  }

  // ===== Lesefortschritt =====
  const bar = document.querySelector(".progress__bar");

  if (bar) {
    let ticking = false;

    const update = () => {
      const max = root.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      bar.style.transform = `scaleX(${progress})`;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
  }

  // ===== Lichtschein am Mauszeiger =====
  // nur mit Maus und ohne "Bewegung reduzieren"
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const hero = document.querySelector(".hero");

  if (hero && finePointer && !calm) {
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    hero.prepend(glow);

    let x = 0, y = 0, tx = 0, ty = 0, running = false;

    const tick = () => {
      // zieht weich hinterher
      x += (tx - x) * 0.25;
      y += (ty - y) * 0.25;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) {
        window.requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    hero.addEventListener(
      "pointermove",
      (e) => {
        const box = hero.getBoundingClientRect();
        tx = e.clientX - box.left;
        ty = e.clientY - box.top;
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

    hero.addEventListener("pointerleave", () => glow.classList.remove("is-on"));
  }

  // ===== Monogramm mit Tiefe =====
  // jeder Buchstabe bewegt sich unterschiedlich stark (data-depth)
  const layers = hero ? [...hero.querySelectorAll(".mark__layer")] : [];

  if (layers.length && finePointer && !calm) {
    const strength = 60; // max. Verschiebung
    let nx = 0, ny = 0, cx = 0, cy = 0, moving = false;

    const drift = () => {
      cx += (nx - cx) * 0.08;
      cy += (ny - cy) * 0.08;
      layers.forEach((layer) => {
        const depth = Number(layer.dataset.depth) || 0;
        layer.style.transform = `translate(${cx * depth * strength}px, ${cy * depth * strength}px)`;
      });
      if (Math.abs(nx - cx) > 0.001 || Math.abs(ny - cy) > 0.001) {
        window.requestAnimationFrame(drift);
      } else {
        moving = false;
      }
    };

    const start = () => {
      if (!moving) {
        moving = true;
        window.requestAnimationFrame(drift);
      }
    };

    hero.addEventListener(
      "pointermove",
      (e) => {
        const box = hero.getBoundingClientRect();
        // -1 bis 1, Mitte = 0
        nx = ((e.clientX - box.left) / box.width - 0.5) * 2;
        ny = ((e.clientY - box.top) / box.height - 0.5) * 2;
        start();
      },
      { passive: true }
    );

    hero.addEventListener("pointerleave", () => {
      nx = 0;
      ny = 0;
      start();
    });
  }

  // ===== Hero-Monogramm zeichnet sich neu, wenn man zum Anfang zurückscrollt =====
  // wie beim Laden: erst die Umrisse, dann die Füllung
  const heroMark = hero ? hero.querySelector(".hero__mark") : null;

  if (heroMark && !calm && "IntersectionObserver" in window) {
    const markPaths = [...heroMark.querySelectorAll("path")];
    let wasAway = false;

    const redrawMark = () => {
      markPaths.forEach((path) => (path.style.animation = "none"));
      void heroMark.getBoundingClientRect(); // Animation neu starten
      markPaths.forEach((path) => (path.style.animation = ""));
    };

    new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio === 0) {
          wasAway = true;
        } else if (wasAway && entry.intersectionRatio >= 0.4) {
          wasAway = false;
          redrawMark();
        }
      },
      { threshold: [0, 0.4] }
    ).observe(heroMark);
  }

  // ===== Preise hochzählen =====
  // ohne JS steht der echte Preis im HTML
  const counters = document.querySelectorAll(".count[data-to]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (counters.length && "IntersectionObserver" in window && !reduceMotion) {
    const format = new Intl.NumberFormat("de-DE");
    const easeOut = (t) => 1 - Math.pow(1 - t, 4);

    const duration = 700;
    const groupEnds = new Map(); // wann die letzte Zahl je Gruppe fertig ist

    const run = (el, delay) => {
      const target = Number(el.dataset.to);
      let start = null;

      const step = (now) => {
        if (start === null) start = now + delay;
        const t = Math.min(Math.max((now - start) / duration, 0), 1);
        el.textContent = format.format(Math.round(target * easeOut(t)));
        if (t < 1) {
          window.requestAnimationFrame(step);
        } else {
          el.classList.add("is-done");
        }
      };
      window.requestAnimationFrame(step);
    };

    const countObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          countObserver.unobserve(el);
          // eine Zahl nach der anderen
          const group = el.closest("ol, .care") || el;
          const now = performance.now();
          const startAt = Math.max(now, groupEnds.get(group) || 0);
          groupEnds.set(group, startAt + duration);
          run(el, startAt - now);
        }
      },
      { threshold: 0.6 }
    );

    counters.forEach((el) => {
      el.textContent = "0";
      countObserver.observe(el);
    });
  }

  // ===== E-Mail-Adresse kopieren =====
  // für Leute ohne Mailprogramm, Icon erscheint nur mit JS
  const copyButtons = document.querySelectorAll(".copy-mail[data-copy]");

  // Fallback für ältere Browser
  const legacyCopy = (node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    }
  };

  copyButtons.forEach((btn) => {
    const status = btn.parentElement.querySelector(".copy-mail__status");
    const mail = btn.parentElement.querySelector(".contact__mail-text");
    let timer;
    btn.hidden = false;

    btn.addEventListener("click", async () => {
      let ok = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(btn.dataset.copy);
          ok = true;
        } catch {
          ok = false;
        }
      }
      if (!ok && mail) ok = legacyCopy(mail);

      if (status) {
        status.textContent = ok
          ? btn.dataset.copied || "Kopiert"
          : btn.dataset.failed || "Markiert, bitte Strg+C";
      }
      btn.classList.toggle("is-copied", ok);

      clearTimeout(timer);
      timer = setTimeout(() => {
        if (status) status.textContent = "";
        btn.classList.remove("is-copied");
      }, 2500);
    });
  });
  // ===== Kopfleiste wird beim Scrollen etwas dunkler =====
  const header = document.querySelector(".site-header");

  if (header) {
    const onHeaderScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
    window.addEventListener("scroll", onHeaderScroll, { passive: true });
    onHeaderScroll();
  }

  // ===== Label "Ab sofort verfügbar" fliegt beim Scrollen in die Kopfleiste =====
  // Nur ab 900 px Breite, dort gibt es den Chip in der Leiste
  const FLY_MS = 750;
  const heroLabel = document.querySelector(".hero__label");
  const chip = document.querySelector(".nav__status");
  const wide = window.matchMedia("(min-width: 900px)");

  if (header && heroLabel && chip) {
    let docked = false;
    let token = 0;
    let ghost = null;
    let pos = null; // {x, y, s} der fliegenden Kopie
    let chipRect = null; // letzte Lage des Chips, solange er offen ist
    const rememberChip = () => {
      if (header.classList.contains("is-scrolled")) {
        const r = chip.getBoundingClientRect();
        if (r.width > 20) chipRect = { left: r.left, top: r.top, width: r.width };
      }
    };
    const ease = (t) => 1 - Math.pow(1 - t, 3);

    const setPos = (p) => {
      pos = p;
      ghost.style.transform = "translate(" + p.x + "px," + p.y + "px) scale(" + p.s + ")";
    };

    const fly = (forward) => {
      const my = ++token;
      const w0 = heroLabel.offsetWidth;
      const h0 = heroLabel.offsetHeight;
      if (!ghost) {
        ghost = heroLabel.cloneNode(true);
        ghost.classList.add("label-ghost");
        ghost.setAttribute("aria-hidden", "true");
        document.body.appendChild(ghost);
      }
      ghost.style.width = w0 + "px";
      ghost.style.height = h0 + "px";
      ghost.style.opacity = "1";
      ghost.hidden = false;

      if (!pos || !ghost.isConnected || ghost.dataset.live !== "1") {
        const r = forward ? heroLabel.getBoundingClientRect() : chipRect || chip.getBoundingClientRect();
        setPos({ x: r.left, y: r.top, s: r.width / w0 });
      }
      ghost.dataset.live = "1";
      if (forward) heroLabel.classList.add("is-docked");
      else header.classList.remove("chip-on");

      const from = { x: pos.x, y: pos.y, s: pos.s };
      const t0 = performance.now();
      const step = (now) => {
        if (my !== token) return;
        const t = Math.min(1, (now - t0) / FLY_MS);
        const e = ease(t);
        if (forward) rememberChip();
        const target = forward ? chipRect || chip.getBoundingClientRect() : heroLabel.getBoundingClientRect();
        const to = { x: target.left, y: target.top, s: target.width / w0 };
        setPos({
          x: from.x + (to.x - from.x) * e,
          y: from.y + (to.y - from.y) * e,
          s: from.s + (to.s - from.s) * e,
        });
        if (forward && t > 0.8) header.classList.add("chip-on");
        ghost.style.opacity = t > 0.8 ? String(1 - (t - 0.8) / 0.2) : "1";
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          ghost.hidden = true;
          ghost.dataset.live = "0";
          if (!forward) heroLabel.classList.remove("is-docked");
        }
      };
      requestAnimationFrame(step);
    };

    const instant = (on) => {
      token++;
      if (ghost) { ghost.hidden = true; ghost.dataset.live = "0"; }
      heroLabel.classList.toggle("is-docked", on);
      header.classList.toggle("chip-on", on);
    };

    const onDock = () => {
      if (docked) rememberChip();
      const want = window.scrollY > 12 && wide.matches;
      if (want === docked) return;
      docked = want;
      if (calm) instant(want);
      else fly(want);
    };

    window.addEventListener("scroll", onDock, { passive: true });
    wide.addEventListener("change", () => { docked = false; instant(false); onDock(); });
    if (window.scrollY > 12 && wide.matches) { docked = true; instant(true); }
  }

  // ===== Logo zeichnet sich neu, wenn man nach oben scrollt =====
  // Werte oben anpassen: wie weit hoch, und wie lange Pause bis zum nächsten Mal
  const LOGO_UP_DISTANCE = 160; // px nach oben, bevor es startet
  const LOGO_COOLDOWN = 2500;   // ms
  const logo = document.querySelector(".nav__logo");

  if (logo && !calm) {
    let lastY = window.scrollY;
    let upDistance = 0;
    let lastRun = -Infinity;

    const redraw = () => {
      logo.classList.remove("is-drawing");
      void logo.getBoundingClientRect(); // Animation neu starten
      logo.classList.add("is-drawing");
      lastRun = performance.now();
    };

    logo.addEventListener("animationend", (e) => {
      if (e.animationName === "fill-in") logo.classList.remove("is-drawing");
    });

    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        const delta = y - lastY;
        lastY = y;
        if (delta < 0) {
          upDistance += -delta;
          // nur wenn man schon ein Stück unten war
          if (upDistance >= LOGO_UP_DISTANCE && y > 200 && performance.now() - lastRun > LOGO_COOLDOWN) {
            redraw();
            upDistance = 0;
          }
        } else {
          upDistance = 0;
        }
      },
      { passive: true }
    );
  }

  // ===== Buttons folgen dem Zeiger leicht, Karten bekommen einen Lichtfleck =====
  // nur mit Maus und ohne "Bewegung reduzieren"
  if (finePointer && !calm) {
    const MAGNET = 0.18; // Anteil des Abstands zur Mitte
    const MAX_PULL = 7;  // px

    document.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener(
        "pointermove",
        (e) => {
          const r = btn.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          const clamp = (v) => Math.max(-MAX_PULL, Math.min(MAX_PULL, v));
          btn.style.setProperty("--mx", `${clamp(dx * MAGNET)}px`);
          btn.style.setProperty("--my", `${clamp(dy * MAGNET)}px`);
        },
        { passive: true }
      );
      btn.addEventListener("pointerleave", () => {
        btn.style.removeProperty("--mx");
        btn.style.removeProperty("--my");
      });
    });

    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener(
        "pointermove",
        (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--px", `${e.clientX - r.left}px`);
          card.style.setProperty("--py", `${e.clientY - r.top}px`);
        },
        { passive: true }
      );
    });
  }

  // ===== Seitenwechsel =====
  // Seite blendet aus, oben läuft ein Balken, dann geht es weiter.
  // Alles andere (Anker, PDF, externe Links, Strg+Klick) bleibt wie im Browser.
  const loader = document.createElement("div");
  loader.className = "page-loader";
  loader.setAttribute("aria-hidden", "true");
  loader.innerHTML = "<span></span>";
  document.body.append(loader);

  // DDC-Logo in der Mitte: zeichnet sich beim Verlassen, blendet auf der neuen Seite aus
  const LEAVE_MS = 600; // so lange läuft die Animation, bevor die nächste Seite geladen wird
  const logoSvg = document.querySelector(".nav__logo svg");
  const veil = document.createElement("div");
  veil.className = "page-logo";
  veil.setAttribute("aria-hidden", "true");
  if (logoSvg) veil.append(logoSvg.cloneNode(true));
  document.body.append(veil);

  let comingFromSite = false;
  try {
    comingFromSite = sessionStorage.getItem("ddc-nav") === "1";
    sessionStorage.removeItem("ddc-nav");
  } catch {
    comingFromSite = false;
  }

  // kam man von einer Seite dieser Website, steht das gefüllte Logo kurz da und blendet aus
  if (comingFromSite && !calm) {
    veil.classList.add("is-entering");
    // Timer statt Animationsframe, damit es auch in Hintergrund-Tabs weiterläuft
    setTimeout(() => veil.classList.remove("is-entering"), 220);
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      root.classList.remove("is-leaving");
      veil.classList.remove("is-entering");
    }
  });

  if (!calm) {
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;

      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (!/^https?:$/.test(url.protocol)) return;
      if (/\.(pdf|zip|png|jpe?g|webp|svg)$/i.test(url.pathname)) return;
      // gleiche Seite, nur anderer Anker
      if (url.pathname === location.pathname && url.search === location.search) return;

      e.preventDefault();
      root.classList.add("is-leaving");
      try {
        sessionStorage.setItem("ddc-nav", "1");
      } catch {
        /* ohne Speicher geht es auch, nur ohne Einblenden */
      }
      setTimeout(() => {
        location.href = url.href;
      }, LEAVE_MS);
    });
  }
})();
