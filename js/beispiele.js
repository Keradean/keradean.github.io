/* Beispiele: Musterseiten live auf Laptop, Tablet und Handy durchblättern und ausprobieren.
   Die Karten in webseiten.html sind die Quelle (Titel, Text, Link, Vorschaubilder). Ohne JavaScript bleibt das Kartenraster stehen.
   Jedes Gerät zeigt die echte Musterseite in einem iframe (nur unter beispiele/, siehe .htaccess), in Laptop-,
   Tablet- und Handybreite. Bis sie geladen ist, steht das Vorschaubild da.
   Blättern: Pfeilknöpfe, Punkte, Pfeiltasten (wenn der Fokus im Schaubild liegt), Wischen auf dem Rahmen und der Fläche
   neben den Geräten. Auf dem Bildschirm selbst gehört die Maus der Musterseite.
   Geräteansicht: alle drei zusammen oder ein einzelnes Gerät groß (Umschalter über dem Schaubild). */
(() => {
  const section = document.getElementById("beispiele");
  const list = section && section.querySelector(".examples__list");
  if (!list) return;

  // Texte der Oberfläche, je nach Sprache der Seite (en/webseiten.html ist die englische Fassung)
  const EN = document.documentElement.lang === "en";
  const T = EN
    ? {
        names: { laptop: "Laptop", tablet: "Tablet", phone: "Phone" },
        ticker: "Draft: all texts, prices and offers are placeholders",
        zeitSprache: "en-GB",
        tabletAlt: "The same sample site on the tablet",
        region: "Sample sites on laptop, tablet and phone. Use the left and right arrow keys to browse.",
        carousel: "Carousel",
        prev: "Previous sample site",
        next: "Next sample site",
        show: (t) => `Show ${t}`,
        views: [["alle", "All"], ["laptop", "Laptop"], ["tablet", "Tablet"], ["phone", "Phone"]],
        viewLabel: "Device view",
        frameTitle: (t, d) => `${t}, sample site live on the ${d}`,
        open: (t) => `Open sample site ${t} (German)`,
      }
    : {
        names: { laptop: "Laptop", tablet: "Tablet", phone: "Handy" },
        ticker: "Entwurf: Alle Texte, Preise und Angebote sind Platzhalter",
        zeitSprache: "de-DE",
        tabletAlt: "Dieselbe Musterseite auf dem Tablet",
        region: "Musterseiten auf Laptop, Tablet und Handy. Mit den Pfeiltasten links und rechts blättern.",
        carousel: "Karussell",
        prev: "Vorherige Musterseite",
        next: "Nächste Musterseite",
        show: (t) => `${t} anzeigen`,
        views: [["alle", "Alle"], ["laptop", "Laptop"], ["tablet", "Tablet"], ["phone", "Handy"]],
        viewLabel: "Geräteansicht",
        frameTitle: (t, d) => `${t}, Musterseite live auf dem ${d}`,
        open: (t) => `Musterseite ${t} öffnen`,
      };

  // Breite der Musterseite im Gerät (CSS-Pixel), danach wird auf die Bildschirmbreite verkleinert
  const GERAETE = {
    laptop: { name: T.names.laptop, breite: 1440, bild: [1200, 750] },
    tablet: { name: T.names.tablet, breite: 768, bild: [480, 640] },
    phone: { name: T.names.phone, breite: 390, bild: [260, 520] },
  };

  // ===== Daten aus den Karten lesen =====
  const slides = [...list.querySelectorAll(".example")].map((card) => {
    const link = card.querySelector(".example__link");
    const desktop = card.querySelector(".example__shot img:not(.example__phone)");
    const phone = card.querySelector(".example__phone");
    return {
      title: link.firstChild.textContent.trim(),
      text: card.querySelector("h3 + p").textContent.trim(),
      href: link.getAttribute("href"),
      laptop: { src: desktop.getAttribute("src"), alt: desktop.alt },
      tablet: { src: card.dataset.tablet, alt: T.tabletAlt },
      phone: { src: phone.getAttribute("src"), alt: phone.alt },
    };
  });
  if (slides.length < 2) return;

  // ===== Aufbau =====
  const el = (tag, className, attrs = {}) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  };

  const root = el("div", "devices", {
    role: "group",
    "aria-roledescription": T.carousel,
    "aria-label": T.region,
    tabindex: "0",
  });
  const stage = el("div", "devices__stage");
  const scene = el("div", "devices__scene");
  stage.append(scene);

  const devices = {}; // pro Gerät: { device, screen, poster, frame }
  Object.keys(GERAETE).forEach((kind) => {
    const g = GERAETE[kind];
    const device = el("div", `device device--${kind}`);
    const screen = el("div", "device__screen");
    const poster = el("img", "device__poster", { width: g.bild[0], height: g.bild[1], draggable: "false" });
    screen.append(poster);
    device.append(screen);
    if (kind === "laptop") {
      device.append(el("div", "device__base", { "aria-hidden": "true" }));
      // Laufschrift durch die ganze schwarze Menüleiste (vom WLAN-Symbol zum Monogramm), kurz hinter der Kamera versteckt (Zierde, der Hinweis steht auch auf der Musterseite)
      const ticker = el("div", "device__ticker", { "aria-hidden": "true" });
      const track = el("span", "device__ticker-track");
      track.textContent = T.ticker;
      ticker.append(track);
      device.append(ticker);
    }
    // Uhrzeit in der Statusleiste von Laptop und Handy (Tablet hat keine), wird unten mit der echten Uhrzeit gefüllt
    if (kind === "laptop" || kind === "phone") device.append(el("span", `device__clock device__clock--${kind}`, { "aria-hidden": "true" }));
    scene.append(device);
    devices[kind] = { device, screen, poster, frame: null, kind, scale: 1 };

    // Seite auf Bildschirmbreite verkleinern
    const fit = () => {
      const s = screen.clientWidth / g.breite;
      if (!s) return;
      devices[kind].scale = s;
      screen.style.setProperty("--s", s.toFixed(4));
      screen.style.setProperty("--vw", `${g.breite}px`);
      const vh = Math.round(screen.clientHeight / s);
      screen.style.setProperty("--vh", `${vh}px`);
      // Laptop: Deckel steht schräg, die Seite läuft nach unten perspektivisch zusammen (Stärke --taper aus geraete.css)
      const taper = parseFloat(getComputedStyle(screen).getPropertyValue("--taper"));
      if (taper) {
        screen.style.setProperty("--taper-a", (1 + taper).toFixed(4));
        screen.style.setProperty("--taper-c", (taper / vh).toFixed(8));
      }
    };
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(screen);
    fit();
  });

  const prev = el("button", "devices__btn devices__btn--prev", { type: "button", "aria-label": T.prev });
  const next = el("button", "devices__btn devices__btn--next", { type: "button", "aria-label": T.next });
  const dots = el("ol", "devices__dots");
  const dotButtons = slides.map((s, i) => {
    const li = el("li");
    const b = el("button", "devices__dot", { type: "button", "aria-label": T.show(s.title) });
    b.addEventListener("click", () => show(i));
    li.append(b);
    dots.append(li);
    return b;
  });
  // Pfeile links und rechts vom Gerät, die Punkte darunter
  const controls = el("div", "devices__controls");
  controls.append(dots);
  const row = el("div", "devices__row");
  row.append(prev, stage, next);

  const caption = el("div", "devices__caption", { "aria-live": "polite", "aria-atomic": "true" });
  const title = el("h3", "devices__title");
  const text = el("p", "devices__text");
  const open = el("a", "btn btn--primary devices__open");
  caption.append(title, text, open);

  // Geräteansicht umschalten: alle drei oder ein Gerät groß
  const ANSICHTEN = T.views;
  const switcher = el("div", "devices__switch", { role: "group", "aria-label": T.viewLabel });
  const thumb = el("span", "devices__thumb", { "aria-hidden": "true" });
  switcher.append(thumb);

  // Pille wie beim Umschalter Impressum/Datenschutz: vorderes Ende läuft vor, hinteres folgt, Enden leicht ausgebuchtet
  const DAUER = 500;
  const BAUCH = 4; // Ausbuchtung an den Enden in px
  const ENGE = 3; // so viel dünner wird die Pille in der Mitte in px
  const RAND = 2; // Innenabstand des Schalters in px
  const weich = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const reduziert = window.matchMedia("(prefers-reduced-motion: reduce)");
  let von = 0; // linkes und rechtes Ende in px
  let bis = 0;
  let lauf = 0;
  const zeichne = (l, r, t = 0) => {
    const bauch = BAUCH * Math.sin(4 * Math.PI * t) * (1 - t);
    const enge = ENGE * Math.sin(Math.PI * t);
    thumb.style.left = `${l - bauch}px`;
    thumb.style.width = `${r - l + 2 * bauch}px`;
    thumb.style.top = thumb.style.bottom = `${RAND + enge}px`;
  };
  const ziel = (b) => [b.offsetLeft, b.offsetLeft + b.offsetWidth];
  const schiebeZu = (b, animiert) => {
    cancelAnimationFrame(lauf);
    const [l, r] = ziel(b);
    if (!animiert || reduziert.matches || !bis) {
      von = l;
      bis = r;
      zeichne(l, r);
      return;
    }
    const l0 = von, r0 = bis;
    const nachRechts = l > l0;
    let start;
    const schritt = (now) => {
      start ??= now;
      const t = Math.min((now - start) / DAUER, 1);
      const vorn = weich(Math.min(2 * t, 1));
      const hinten = weich(Math.max(2 * t - 1, 0));
      von = l0 + (l - l0) * (nachRechts ? hinten : vorn);
      bis = r0 + (r - r0) * (nachRechts ? vorn : hinten);
      zeichne(von, bis, t);
      lauf = t < 1 ? requestAnimationFrame(schritt) : 0;
    };
    lauf = requestAnimationFrame(schritt);
  };

  const switchButtons = ANSICHTEN.map(([key, label]) => {
    const b = el("button", "devices__mode", { type: "button", "aria-pressed": key === "alle" ? "true" : "false" });
    b.textContent = label;
    b.addEventListener("click", () => {
      scene.dataset.fokus = key;
      switchButtons.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      schiebeZu(b, true);
    });
    switcher.append(b);
    return b;
  });
  const aktiverKnopf = () => switchButtons.find((x) => x.getAttribute("aria-pressed") === "true");
  scene.dataset.fokus = "alle";

  root.append(switcher, row, controls, caption);
  list.after(root);
  list.hidden = true;
  schiebeZu(aktiverKnopf(), false);
  if ("ResizeObserver" in window) new ResizeObserver(() => schiebeZu(aktiverKnopf(), false)).observe(switcher);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => schiebeZu(aktiverKnopf(), false));
  section.classList.add("has-stage");

  // ===== Uhrzeit in den Geräten: die echte Uhrzeit des Besuchers, jede Minute neu =====
  const zeige = () => {
    const jetzt = new Date().toLocaleTimeString(T.zeitSprache, { hour: "2-digit", minute: "2-digit" });
    root.querySelectorAll(".device__clock").forEach((c) => { c.textContent = jetzt; });
  };
  const takt = () => {
    zeige();
    setTimeout(takt, 60000 - (Date.now() % 60000) + 50); // genau zum Minutenwechsel
  };
  takt();

  // ===== Live-Seite im Gerät =====
  let live = false; // erst laden, wenn das Schaubild in die Nähe des Bildschirms kommt
  let index = 0;

  // Was im Gerät passiert, darf die Seite außen nicht bewegen: Sprungmarken scrollen nur im Gerät,
  // am Ende der Musterseite wird nicht an die Hauptseite weitergereicht, und springt trotzdem etwas
  // (z. B. Fokus beim Öffnen eines Fensters), bleibt die Hauptseite kurz nach jeder Eingabe im Gerät an ihrer Stelle.
  let haltBis = 0;
  let haltY = 0;
  window.addEventListener("scroll", () => {
    if (performance.now() < haltBis && Math.abs(window.scrollY - haltY) > 1) {
      window.scrollTo({ top: haltY, behavior: "instant" });
    }
  }, { passive: true });

  const keepPageStill = (frame, doc) => {
    const win = frame.contentWindow;
    const merke = () => {
      haltY = window.scrollY;
      haltBis = performance.now() + 1500;
    };
    ["pointerdown", "keydown", "touchstart"].forEach((t) => doc.addEventListener(t, merke, { capture: true, passive: true }));
    doc.documentElement.style.setProperty("overscroll-behavior", "contain");
    doc.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented) return;
      e.preventDefault();
      const id = decodeURIComponent(a.getAttribute("href").slice(1));
      const ziel = id ? doc.getElementById(id) : null;
      if (id && !ziel) return;
      const pad = parseFloat(win.getComputedStyle(doc.documentElement).scrollPaddingTop) || 0;
      const top = ziel ? ziel.getBoundingClientRect().top + win.scrollY - pad : 0;
      win.scrollTo({ top, behavior: "auto" });
    });
  };

  const onFrameLoad = (frame) => {
    let doc = null;
    try { doc = frame.contentDocument; } catch (e) { doc = null; }
    if (!doc || !doc.body) return;
    frame.classList.add("is-loaded");
    // Scrollen geht weiter, der Balken wird ausgeblendet (wie auf Handy und Tablet, und am schrägen Laptop-Rand würde er sonst im Rahmen verschwinden)
    doc.documentElement.style.setProperty("scrollbar-width", "none");
    keepPageStill(frame, doc);
    // Links nach außen öffnen in einem neuen Tab (fremde Seiten dürfen sich nicht einbetten lassen)
    doc.querySelectorAll('a[href^="http"]').forEach((a) => {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
  };

  // Pro Musterseite ein neuer iframe, der alte wird entfernt. So bleibt der Browserverlauf unberührt
  // und die alte Seite wird nicht erst "verlassen" (sonst melden manche Vorlagen Übergangsfehler).
  const loadFrames = () => {
    const s = slides[index];
    Object.values(devices).forEach((d) => {
      const frame = el("iframe", "device__frame", {
        title: T.frameTitle(s.title, GERAETE[d.kind].name),
        referrerpolicy: "no-referrer",
        // Der Bildschirm ist mit Maus und Finger bedienbar. Per Tastatur gibt es den Knopf "Musterseite öffnen".
        tabindex: "-1",
        src: new URL(s.href, document.baseURI).href,
      });
      frame.addEventListener("load", () => onFrameLoad(frame));
      if (d.frame) d.frame.remove();
      d.frame = frame;
      d.screen.append(frame);
    });
  };

  // ===== Anzeigen =====
  const show = (i) => {
    index = (i + slides.length) % slides.length;
    const s = slides[index];
    Object.entries(devices).forEach(([kind, d]) => {
      d.poster.src = s[kind].src;
      d.poster.alt = s[kind].alt;
    });
    if (live) loadFrames();
    dotButtons.forEach((b, n) => (n === index ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    title.textContent = s.title;
    text.textContent = s.text;
    open.setAttribute("href", s.href);
    open.textContent = T.open(s.title);
  };
  show(0);

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      live = true;
      loadFrames();
    }, { rootMargin: "300px 0px" });
    io.observe(stage);
  } else {
    live = true;
    loadFrames();
  }

  prev.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));

  // ===== Tastatur =====
  root.addEventListener("keydown", (e) => {
    if (e.target.closest("a, button") && e.target !== root) {
      // Pfeiltasten auch von den Knöpfen aus, Enter und Leertaste bleiben beim Knopf
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      show(index + 1);
    }
  });

  // ===== Wischen auf Rahmen und Fläche (auf dem Bildschirm gehört die Maus der Musterseite) =====
  let startX = 0, startY = 0, tracking = false;
  stage.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    tracking = true;
    startX = e.clientX;
    startY = e.clientY;
  });
  stage.addEventListener("pointerup", (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) show(dx < 0 ? index + 1 : index - 1);
  });
  stage.addEventListener("pointercancel", () => (tracking = false));

})();
