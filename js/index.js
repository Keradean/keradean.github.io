(() => {
  const root = document.documentElement;

  // Werte, die an mehreren Stellen gelten
  const HEADER_SCROLL_PX = 12; // ab dieser Scrolltiefe gilt die Kopfleiste als gescrollt
  const NAV_FLAG_KEY = "ddc-nav"; // merkt sich einen Seitenwechsel innerhalb der Website
  const ENTER_FADE_MS = 220; // so lange steht das Logo nach einem Seitenwechsel

  // Gemeinsame Abfragen für mehrere Abschnitte
  const FLY_MS = 750;
  const LEAVE_MS = 220; // kurzes Ausblenden, dann geht es sofort weiter (Apple HIG: Menschen nicht auf Animationen warten lassen)
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hero");
  const header = document.querySelector(".site-header");

  // ===== Einblenden beim Scrollen =====
  // Liste muss zur Liste in css/index.css passen
  const initReveal = () => {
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
    root.classList.add("reveal-on"); // erst jetzt versteckt das CSS die Elemente (css/index.css, Einblenden beim Scrollen)

    // Karten nacheinander einblenden
    revealItems.forEach((el) => {
      const siblings = [...el.parentElement.children].filter((c) => c.matches(REVEAL));
      const i = siblings.indexOf(el);
      if (i > 0) el.style.setProperty("--delay", `${Math.min(i, 5) * 90}ms`);
    });

    if (!("IntersectionObserver" in window)) {
      revealItems.forEach((el) => el.classList.add("is-visible"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
            } else if (entry.boundingClientRect.top > 0) {
              // unten aus dem Bild gescrollt (man scrollt hoch): zurücksetzen, beim nächsten Mal steigt es wieder auf.
              // Oben herausgescrollte Elemente bleiben sichtbar.
              entry.target.classList.remove("is-visible");
            }
          }
        },
        { rootMargin: "0px 0px -4% 0px", threshold: 0.05 }
      );

      revealItems.forEach((el) => revealObserver.observe(el));
    }
  };

  // ===== Aktiver Link in der Navigation =====
  const initNavHighlight = () => {
    const navLinks = [...document.querySelectorAll(".nav__links a[href^='#']")];
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    if (!("IntersectionObserver" in window) || !sections.length) return;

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
  };

  // ===== Lesefortschritt =====
  const initProgress = () => {
    const bar = document.querySelector(".progress__bar");

    if (!bar) return;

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
  };

  // ===== Lichtschein am Mauszeiger =====
  // nur mit Maus und ohne "Bewegung reduzieren"
  const initCursorGlow = () => {
    if (!hero || !finePointer || prefersReducedMotion) return;

    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    // eigene Ebene mit weichem Auslaufen am unteren Rand, kein harter Schnitt zum Kenntnisse-Band
    const glowLayer = document.createElement("div");
    glowLayer.className = "cursor-glow-layer";
    glowLayer.setAttribute("aria-hidden", "true");
    glowLayer.appendChild(glow);
    hero.prepend(glowLayer);

    let x = 0, y = 0, tx = 0, ty = 0, running = false;
    let cx = 0, cy = 0; // letzte Mausposition im Fenster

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
        cx = e.clientX;
        cy = e.clientY;
        const box = hero.getBoundingClientRect();
        tx = cx - box.left;
        ty = cy - box.top;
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

    // Beim Scrollen ohne Mausbewegung bleibt der Schein an der Maus (Hero wandert, Maus nicht)
    window.addEventListener(
      "scroll",
      () => {
        if (!glow.classList.contains("is-on")) return;
        const box = hero.getBoundingClientRect();
        tx = cx - box.left;
        ty = cy - box.top;
        if (!running) {
          running = true;
          window.requestAnimationFrame(tick);
        }
      },
      { passive: true }
    );
  };

  // ===== Monogramm mit Tiefe =====
  // jeder Buchstabe bewegt sich unterschiedlich stark (data-depth)
  const initMonogramDepth = () => {
    const layers = hero ? [...hero.querySelectorAll(".mark__layer")] : [];

    if (!layers.length || !finePointer || prefersReducedMotion) return;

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
  };

  // ===== Hero-Monogramm zeichnet sich neu, wenn man zum Anfang zurückscrollt =====
  // wie beim Laden: erst die Umrisse, dann die Füllung
  const initMarkRedraw = () => {
    const heroMark = hero ? hero.querySelector(".hero__mark") : null;

    if (!heroMark || prefersReducedMotion || !("IntersectionObserver" in window)) return;

    const markPaths = [...heroMark.querySelectorAll("path")];
    let wasAway = false;

    const redrawMark = () => {
      markPaths.forEach((path) => (path.style.animation = "none"));
      void heroMark.getBoundingClientRect(); // erzwingt Layout, sonst startet die Animation nach dem Zurücksetzen nicht neu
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
  };

  // ===== Preise hochzählen =====
  // ohne JS steht der echte Preis im HTML
  const initPriceCounters = () => {
    const counters = document.querySelectorAll(".count[data-to]");

    if (!counters.length || !("IntersectionObserver" in window) || prefersReducedMotion) return;

    const format = new Intl.NumberFormat(document.documentElement.lang === "en" ? "en-US" : "de-DE");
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
  };

  // ===== E-Mail-Adresse kopieren =====
  // für Leute ohne Mailprogramm, Icon erscheint nur mit JS
  const initCopyMail = () => {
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
  };

  // ===== Kopfleiste wird beim Scrollen etwas dunkler =====
  const initHeaderScrolled = () => {
    if (!header) return;

    const onHeaderScroll = () => header.classList.toggle("is-scrolled", window.scrollY > HEADER_SCROLL_PX);
    window.addEventListener("scroll", onHeaderScroll, { passive: true });
    onHeaderScroll();
  };

  // ===== Label "Ab sofort verfügbar" fliegt beim Scrollen in die Kopfleiste =====
  // Nur ab 1200 px Breite, dort gibt es den Chip in der Leiste.
  // Unterwegs wird die Label-Optik (Mono, Großbuchstaben) weich in die Chip-Optik (Inter) überblendet.
  const initLabelDock = () => {
    const heroLabel = document.querySelector(".hero__label");
    const chip = document.querySelector(".nav__status");
    const wide = window.matchMedia("(min-width: 1200px)");

    if (!header || !heroLabel || !chip) return;

    let docked = false;
    let token = 0;
    let gLabel = null; // fliegende Kopie in Label-Optik
    let gChip = null;  // fliegende Kopie in Chip-Optik
    let pos = null;    // {cx, cy, w}: Mitte und angezeigte Breite
    let chipRect = null; // letzte Lage des Chips, solange er offen ist
    let flying = false;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const clamp01 = (v) => Math.min(1, Math.max(0, v));

    // Ziel des Flugs: rechts neben dem Lebenslauf-Button, in der Endgröße des Chips.
    // Der Chip selbst wächst beim Scrollen erst auf, daher wird sein Platz hier berechnet.
    const cta = document.querySelector(".nav__cta");
    const rememberChip = () => {
      if (!cta || !header.classList.contains("is-scrolled")) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const gap = parseFloat(getComputedStyle(chip.parentElement).columnGap) || 0;
      const cs = getComputedStyle(chip);
      // scrollWidth enthält den gerade laufenden Innenabstand, der wird durch den Endwert (2 × 0,8 rem) ersetzt
      const fw = chip.scrollWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1.6 * rem + 2;
      const c = cta.getBoundingClientRect();
      chipRect = { left: c.left - gap - fw, top: c.top + c.height / 2 - 1.125 * rem, width: fw, height: 2.25 * rem };
    };
    const centerOf = (r) => ({ cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width });

    const build = () => {
      if (gLabel) return;
      gLabel = heroLabel.cloneNode(true);
      gLabel.classList.add("label-ghost");
      gChip = document.createElement("span");
      gChip.className = "label-ghost chip-ghost";
      gChip.innerHTML = '<span class="dot" aria-hidden="true"></span>' + chip.textContent.trim();
      [gLabel, gChip].forEach((g) => {
        g.setAttribute("aria-hidden", "true");
        document.body.appendChild(g);
      });
    };

    const draw = (p, t, forward) => {
      pos = p;
      const w0 = heroLabel.offsetWidth;
      const h0 = heroLabel.offsetHeight;
      const cw = gChip.offsetWidth;
      const ch = gChip.offsetHeight;
      // vorwärts: erst Label, dann Chip; rückwärts umgekehrt
      const mix = clamp01((forward ? t : 1 - t) * 1.6 - 0.3); // 0 = Label, 1 = Chip
      const s1 = p.w / w0;
      const s2 = p.w / cw;
      gLabel.style.transform = "translate(" + (p.cx - (w0 * s1) / 2) + "px," + (p.cy - (h0 * s1) / 2) + "px) scale(" + s1 + ")";
      gChip.style.transform = "translate(" + (p.cx - (cw * s2) / 2) + "px," + (p.cy - (ch * s2) / 2) + "px) scale(" + s2 + ")";
      // beide Kopien liegen deckend übereinander, so wird es unterwegs nie blass oder unsichtbar
      gLabel.style.opacity = String(clamp01(2 - mix * 2));
      gChip.style.opacity = String(clamp01(mix * 2));
    };

    const hideGhosts = () => {
      flying = false;
      if (gLabel) { gLabel.style.opacity = "0"; gChip.style.opacity = "0"; }
    };

    const fly = (forward) => {
      const my = ++token;
      build();
      if (!flying) {
        const r = forward ? heroLabel.getBoundingClientRect() : chipRect || chip.getBoundingClientRect();
        pos = centerOf(r);
      }
      flying = true;
      if (forward) heroLabel.classList.add("is-docked");
      else {
        // Chip verschwindet sofort, die fliegende Kopie übernimmt an derselben Stelle
        header.classList.add("chip-snap");
        header.classList.remove("chip-on");
        setTimeout(() => header.classList.remove("chip-snap"), 80);
      }

      const from = { cx: pos.cx, cy: pos.cy, w: pos.w };
      const t0 = performance.now();
      const step = (now) => {
        if (my !== token) return;
        const t = Math.min(1, (now - t0) / FLY_MS);
        const e = ease(t);
        if (forward) rememberChip();
        const target = forward ? chipRect || chip.getBoundingClientRect() : heroLabel.getBoundingClientRect();
        const to = centerOf(target);
        draw(
          {
            cx: from.cx + (to.cx - from.cx) * e,
            cy: from.cy + (to.cy - from.cy) * e,
            w: from.w + (to.w - from.w) * e,
          },
          e,
          forward
        );
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          if (forward) {
            // Chip und Kopie wechseln im selben Moment, nichts steht doppelt da
            header.classList.add("chip-snap", "chip-on");
            hideGhosts();
            setTimeout(() => header.classList.remove("chip-snap"), 80);
          } else {
            hideGhosts();
            heroLabel.classList.remove("is-docked");
          }
        }
      };
      requestAnimationFrame(step);
      // Sicherung: wird der Tab gedrosselt, soll das Label trotzdem nie versteckt bleiben
      if (!forward) {
        setTimeout(() => {
          if (my === token && flying) {
            hideGhosts();
            heroLabel.classList.remove("is-docked");
          }
        }, FLY_MS + 150);
      }
    };

    const instant = (on) => {
      token++;
      hideGhosts();
      heroLabel.classList.toggle("is-docked", on);
      header.classList.toggle("chip-on", on);
    };

    const onDock = () => {
      if (docked) rememberChip();
      const want = window.scrollY > HEADER_SCROLL_PX && wide.matches;
      if (want === docked) return;
      docked = want;
      if (prefersReducedMotion) instant(want);
      else fly(want);
    };

    window.addEventListener("scroll", onDock, { passive: true });
    wide.addEventListener("change", () => { docked = false; instant(false); onDock(); });
    if (window.scrollY > HEADER_SCROLL_PX && wide.matches) { docked = true; instant(true); }
  };

  // ===== Screencast auf der why.Lars-Karte =====
  // läuft nur im Sichtbereich, nicht bei "Bewegung reduzieren" oder Datensparmodus, lässt sich anhalten
  const initScreencast = () => {
    document.querySelectorAll(".shot__video").forEach((video) => {
      const button = video.closest(".shot")?.querySelector(".shot__toggle");
      if (!button || prefersReducedMotion || navigator.connection?.saveData || !("IntersectionObserver" in window)) return;

      let wanted = true;
      let visible = false;
      const sync = () => {
        if (wanted && visible) video.play().catch(() => {});
        else video.pause();
      };
      const label = () => {
        button.classList.toggle("is-paused", !wanted);
        button.setAttribute("aria-label", wanted ? button.dataset.pause : button.dataset.play);
      };

      button.addEventListener("click", () => {
        wanted = !wanted;
        label();
        sync();
      });
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }, { threshold: 0.3 }).observe(video);

      button.hidden = false;
      label();
    });
  };

  // ===== Buttons folgen dem Zeiger leicht, Karten bekommen einen Lichtfleck =====
  // nur mit Maus und ohne "Bewegung reduzieren"
  const initPointerEffects = () => {
    if (!finePointer || prefersReducedMotion) return;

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
  };

  // ===== Seitenwechsel =====
  // Seite blendet kurz aus, dann geht es weiter. Auf der neuen Seite blendet das gefüllte DDC-Logo aus.
  // Alles andere (Anker, PDF, externe Links, Strg+Klick) bleibt wie im Browser.
  const initPageTransition = () => {
    // DDC-Logo in der Mitte: steht auf der neuen Seite gefüllt da und blendet aus
    const logoSvg = document.querySelector(".nav__logo svg");
    const veil = document.createElement("div");
    veil.className = "page-logo";
    veil.setAttribute("aria-hidden", "true");
    if (logoSvg) veil.append(logoSvg.cloneNode(true));
    document.body.append(veil);

    let comingFromSite = false;
    try {
      comingFromSite = sessionStorage.getItem(NAV_FLAG_KEY) === "1";
      sessionStorage.removeItem(NAV_FLAG_KEY);
    } catch {
      // Speicher gesperrt: bleibt bei false
    }

    // kam man von einer Seite dieser Website, steht das gefüllte Logo kurz da und blendet aus
    if (comingFromSite && !prefersReducedMotion) {
      veil.classList.add("is-entering");
      // Timer statt Animationsframe, damit es auch in Hintergrund-Tabs weiterläuft
      setTimeout(() => veil.classList.remove("is-entering"), ENTER_FADE_MS);
    }

    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        root.classList.remove("is-leaving");
        veil.classList.remove("is-entering");
      }
    });

    if (!prefersReducedMotion) {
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
          sessionStorage.setItem(NAV_FLAG_KEY, "1");
        } catch {
          /* ohne Speicher geht es auch, nur ohne Einblenden */
        }
        setTimeout(() => {
          location.href = url.href;
        }, LEAVE_MS);
      });
    }
  };

  // ===== Impressum und Datenschutz: Umschalter ohne Seitenwechsel =====
  // Der Klick lädt die andere Seite im Hintergrund und tauscht nur den Text aus. Es gibt keinen
  // Ladebalken und kein Logo. Die Fläche hinter dem aktiven Reiter läuft einmal und bleibt stehen.
  // Klappt etwas nicht (Netz, ältere Browser), öffnet der Link ganz normal die andere Seite.
  const initLegalSwitch = () => {
    const inner = document.querySelector(".legal-switch__inner");
    const article = document.querySelector(".legal");
    if (!inner || !article || !window.fetch || !window.DOMParser) return;

    // Die Pille: Enden in halben Schalterbreiten, Animation per Skript (Werte aus der Vorlage)
    const DURATION = 500;
    const BULGE = 4; // Ausbuchtung an den Enden in px
    const SQUEEZE = 3; // wie viel die Pille in der Mitte dünner wird in px
    const PAD = 2; // Innenabstand des Schalters in px
    const FADE_MS = 180; // Ausblenden des alten Textes, passt zu css/index.css
    const thumb = inner.querySelector(".legal-switch__thumb");
    const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
    let left = 0;
    let right = 1;
    let frame = 0;
    const links = [...inner.querySelectorAll("a")];
    const pages = new Map(); // geladene Seiten, damit der zweite Wechsel sofort geht

    // Ansage für Screenreader: der Text ändert sich, ohne dass die Seite neu lädt
    const status = document.createElement("p");
    status.className = "visually-hidden";
    status.setAttribute("role", "status");
    document.body.append(status);

    const loadPage = (url) => {
      if (!pages.has(url)) {
        pages.set(
          url,
          fetch(url, { credentials: "same-origin" })
            .then((res) => {
              if (!res.ok) throw new Error(res.status);
              return res.text();
            })
            .then((html) => new DOMParser().parseFromString(html, "text/html"))
        );
        pages.get(url).catch(() => pages.delete(url));
      }
      return pages.get(url);
    };

    const pathOf = (href) => new URL(href, location.href).pathname;

    const draw = (t) => {
      const half = (inner.clientWidth - 2 * PAD) / 2;
      const bulge = BULGE * Math.sin(4 * Math.PI * t) * (1 - t);
      const squeeze = SQUEEZE * Math.sin(Math.PI * t);
      thumb.style.left = `${PAD + left * half - bulge}px`;
      thumb.style.width = `${(right - left) * half + 2 * bulge}px`;
      thumb.style.top = thumb.style.bottom = `${PAD + squeeze}px`;
    };

    // goal: 0 = linker Reiter, 1 = rechter Reiter. Ohne Animation springt die Pille.
    const moveTo = (goal, animate) => {
      cancelAnimationFrame(frame);
      inner.classList.toggle("is-second", goal === 1);
      if (!animate) {
        left = goal;
        right = goal + 1;
        draw(0);
        return;
      }
      const startLeft = left;
      const startRight = right;
      const toRight = goal > startLeft;
      let begin;
      const step = (now) => {
        begin ??= now;
        const t = Math.min((now - begin) / DURATION, 1);
        const front = ease(Math.min(2 * t, 1)); // vorderes Ende: erste Hälfte
        const back = ease(Math.max(2 * t - 1, 0)); // hinteres Ende: zweite Hälfte
        left = startLeft + (goal - startLeft) * (toRight ? back : front);
        right = startRight + (goal + 1 - startRight) * (toRight ? front : back);
        draw(t);
        frame = t < 1 ? requestAnimationFrame(step) : 0;
      };
      frame = requestAnimationFrame(step);
    };

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    // Die Seitenhöhe wechselt weich auf die neue Höhe, sonst springt der Footer beim Wechsel zwischen kurzem und langem Text
    const RESIZE_MS = 500; // passt zu css/index.css (.legal.is-resizing)
    let resizeTimer = 0;
    const glideHeight = (from) => {
      clearTimeout(resizeTimer);
      article.classList.remove("is-resizing");
      article.style.height = "";
      const to = article.getBoundingClientRect().height;
      if (prefersReducedMotion || Math.abs(to - from) < 2) return;
      article.style.height = `${from}px`;
      article.classList.add("is-resizing");
      void article.offsetHeight; // Startwert festschreiben, dann zum Ziel laufen
      article.style.height = `${to}px`;
      resizeTimer = setTimeout(() => {
        article.style.height = "";
        article.classList.remove("is-resizing");
      }, RESIZE_MS + 60);
    };

    const swapText = (doc) => {
      const next = doc.querySelector(".legal");
      if (!next) throw new Error("kein Text");
      const fromHeight = article.getBoundingClientRect().height;
      const nextHead = next.querySelector(".legal__head");
      const head = article.querySelector(".legal__head");
      head.querySelector(".label").textContent = nextHead.querySelector(".label").textContent;
      head
        .querySelector("h1")
        .replaceChildren(...document.importNode(nextHead.querySelector("h1"), true).childNodes);
      [...article.children].filter((el) => el !== head).forEach((el) => el.remove());
      [...next.children]
        .filter((el) => !el.matches(".legal__head"))
        .forEach((el) => article.append(document.importNode(el, true)));
      article.className = next.className;
      article.classList.add("is-swapped");
      glideHeight(fromHeight);
      document.title = doc.title;
    };

    const markCurrent = () => {
      document.querySelectorAll(".legal-switch a, .footer a[href$='.html']").forEach((a) => {
        if (pathOf(a.href) === location.pathname) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    };

    let busy = 0;
    let shownPath = location.pathname; // Seite, die gerade angezeigt wird oder gleich erscheint
    const show = async (url, push) => {
      const ticket = ++busy;
      shownPath = pathOf(url);
      const toSecond = links.findIndex((a) => pathOf(a.href) === pathOf(url)) === 1;
      try {
        moveTo(toSecond ? 1 : 0, !prefersReducedMotion);
        article.classList.add("is-fading");
        if (scrollY > 0) scrollTo({ top: 0, behavior: prefersReducedMotion ? "instant" : "smooth" });
        const [doc] = await Promise.all([loadPage(url), prefersReducedMotion ? 0 : wait(FADE_MS)]);
        if (ticket !== busy) return; // inzwischen wurde ein anderer Reiter gewählt
        if (push) history.pushState({}, "", url);
        swapText(doc);
        markCurrent();
        status.textContent = `${document.title.split("|")[0].trim()} geöffnet`;
      } catch {
        if (ticket !== busy) return; // ein anderer Wechsel hat übernommen
        location.href = url;
      }
    };

    // beim Laden steht die Pille ohne Animation auf der aktiven Seite, und sie sitzt auch nach Größenänderungen
    const settle = () => moveTo(inner.classList.contains("is-second") ? 1 : 0, false);
    settle();
    new ResizeObserver(() => {
      if (!frame) settle(); // läuft gerade eine Animation, bleibt sie ungestört
    }).observe(inner);

    links.forEach((a) => {
      const warm = () => loadPage(a.href).catch(() => {});
      a.addEventListener("pointerenter", warm, { once: true });
      a.addEventListener("focus", warm, { once: true });
      a.addEventListener("touchstart", warm, { once: true, passive: true });
      a.addEventListener("click", (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); // der Seitenwechsel von initPageTransition soll diesen Klick nicht übernehmen
        if (pathOf(a.href) === shownPath) return; // nicht gegen location.pathname, denn die URL ändert sich erst nach dem Laden
        show(a.href, true);
      });
    });

    window.addEventListener("popstate", () => {
      if (links.some((a) => pathOf(a.href) === location.pathname)) show(location.href, false);
      else location.reload();
    });
  };

  // ===== Start, Reihenfolge wie bisher =====
  // Jeder Abschnitt läuft für sich: Ein Fehler in einem stoppt die anderen nicht (zum Beispiel den Seitenwechsel)
  [
    initReveal,
    initNavHighlight,
    initProgress,
    initCursorGlow,
    initMonogramDepth,
    initMarkRedraw,
    initPriceCounters,
    initCopyMail,
    initHeaderScrolled,
    initLabelDock,
    initScreencast,
    initPointerEffects,
    initLegalSwitch,
    initPageTransition,
  ].forEach((init) => {
    try {
      init();
    } catch (error) {
      console.error(`${init.name} ist fehlgeschlagen`, error);
    }
  });
})();
