// dennisdecol.de
// Einblend-Effekte, aktive Navigation und Lesefortschritt.
// Ohne JavaScript bleibt alles sichtbar und benutzbar.

(() => {
  const root = document.documentElement;

  /* ----- Inhalte weich einblenden -----
     Das Ausblenden vorab regelt das CSS (@media scripting und reduced-motion).
     Die Liste muss zur Liste in css/index.css passen. */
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

  // Geschwister nacheinander einblenden (Karten, Zeitleiste, FAQ ...)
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

  /* ----- Aktiven Abschnitt in der Navigation markieren ----- */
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
      // Ein Abschnitt gilt als aktiv, wenn er die Mitte des Bildschirms kreuzt.
      { rootMargin: "-50% 0px -50% 0px" }
    );

    sections.forEach((section) => navObserver.observe(section));
  }

  /* ----- Lesefortschritt ----- */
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

  /* ----- Lichtschein am Mauszeiger -----
     Nur mit echter Maus und ohne "Bewegung reduzieren". */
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
      // weich hinterherziehen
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

  /* ----- Monogramm mit Tiefe -----
     Die drei Buchstaben verschieben sich je nach Mausposition unterschiedlich
     stark (data-depth). Das hintere D wenig, das C vorne am meisten. */
  const layers = hero ? [...hero.querySelectorAll(".mark__layer")] : [];

  if (layers.length && finePointer && !calm) {
    const strength = 60; // maximale Verschiebung in SVG-Einheiten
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
        // -1 bis 1, Mitte des Hero ist 0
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

  /* ----- Preise hochzählen -----
     Im HTML steht immer der echte Preis. Ohne JavaScript oder bei
     "Bewegung reduzieren" bleibt er einfach stehen. */
  const counters = document.querySelectorAll(".count[data-to]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (counters.length && "IntersectionObserver" in window && !reduceMotion) {
    const format = new Intl.NumberFormat("de-DE");
    const easeOut = (t) => 1 - Math.pow(1 - t, 4);

    const duration = 700;
    const groupEnds = new Map(); // je Gruppe: wann die letzte Zahl fertig ist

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
          // Nacheinander wie eine Treppe: eine Zahl startet erst,
          // wenn die vorherige derselben Gruppe fertig ist.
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

  /* ----- E-Mail-Adresse kopieren -----
     Für Besucher ohne Mailprogramm (z. B. nur Webmail).
     Der Button ist im HTML versteckt und erscheint nur mit JavaScript.
     Erst die moderne Zwischenablage, sonst Adresse markieren und
     auf dem alten Weg kopieren. */
  const copyButtons = document.querySelectorAll(".copy-mail[data-copy]");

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
    const text = btn.querySelector(".copy-mail__text");
    const mail = btn.parentElement.querySelector(".contact__mail");
    const label = text.textContent;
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

      text.textContent = ok ? "Kopiert" : "Markiert, bitte Strg+C";
      btn.classList.toggle("is-copied", ok);

      clearTimeout(timer);
      timer = setTimeout(() => {
        text.textContent = label;
        btn.classList.remove("is-copied");
      }, 2500);
    });
  });
})();
