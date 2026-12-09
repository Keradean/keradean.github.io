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

  // Breite der Musterseite im Gerät (CSS-Pixel), danach wird auf die Bildschirmbreite verkleinert
  const GERAETE = {
    laptop: { name: "Laptop", breite: 1440, bild: [1200, 750] },
    tablet: { name: "Tablet", breite: 768, bild: [480, 640] },
    phone: { name: "Handy", breite: 390, bild: [260, 520] },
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
      tablet: { src: card.dataset.tablet, alt: "Dieselbe Musterseite auf dem Tablet" },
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
    "aria-roledescription": "Karussell",
    "aria-label": "Musterseiten auf Laptop, Tablet und Handy. Mit den Pfeiltasten links und rechts blättern.",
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
    if (kind === "laptop") device.append(el("div", "device__base", { "aria-hidden": "true" }));
    scene.append(device);
    devices[kind] = { device, screen, poster, frame: null, kind, scale: 1 };

    // Seite auf Bildschirmbreite verkleinern
    const fit = () => {
      const s = screen.clientWidth / g.breite;
      if (!s) return;
      devices[kind].scale = s;
      screen.style.setProperty("--s", s.toFixed(4));
      screen.style.setProperty("--vw", `${g.breite}px`);
      screen.style.setProperty("--vh", `${Math.round(screen.clientHeight / s)}px`);
    };
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(screen);
    fit();
  });

  const prev = el("button", "devices__btn devices__btn--prev", { type: "button", "aria-label": "Vorherige Musterseite" });
  const next = el("button", "devices__btn devices__btn--next", { type: "button", "aria-label": "Nächste Musterseite" });
  const dots = el("ol", "devices__dots");
  const dotButtons = slides.map((s, i) => {
    const li = el("li");
    const b = el("button", "devices__dot", { type: "button", "aria-label": `${s.title} anzeigen` });
    b.addEventListener("click", () => show(i));
    li.append(b);
    dots.append(li);
    return b;
  });
  const controls = el("div", "devices__controls");
  controls.append(prev, dots, next);

  const caption = el("div", "devices__caption", { "aria-live": "polite", "aria-atomic": "true" });
  const badge = el("p", "badge");
  badge.textContent = "Musterseite";
  const title = el("h3", "devices__title");
  const text = el("p", "devices__text");
  const count = el("p", "label devices__count");
  const open = el("a", "btn btn--primary devices__open");
  caption.append(badge, title, text, count, open);

  // Geräteansicht umschalten: alle drei oder ein Gerät groß
  const ANSICHTEN = [["alle", "Alle"], ["laptop", "Laptop"], ["tablet", "Tablet"], ["phone", "Handy"]];
  const switcher = el("div", "devices__switch", { role: "group", "aria-label": "Geräteansicht" });
  const switchButtons = ANSICHTEN.map(([key, label]) => {
    const b = el("button", "devices__mode", { type: "button", "aria-pressed": key === "alle" ? "true" : "false" });
    b.textContent = label;
    b.addEventListener("click", () => {
      scene.dataset.fokus = key;
      switchButtons.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    });
    switcher.append(b);
    return b;
  });
  scene.dataset.fokus = "alle";

  root.append(switcher, stage, controls, caption);
  list.after(root);
  list.hidden = true;
  section.classList.add("has-stage");

  // ===== Live-Seite im Gerät =====
  let live = false; // erst laden, wenn das Schaubild in die Nähe des Bildschirms kommt
  let index = 0;

  const onFrameLoad = (frame) => {
    let doc = null;
    try { doc = frame.contentDocument; } catch (e) { doc = null; }
    if (!doc || !doc.body) return;
    frame.classList.add("is-loaded");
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
        title: `${s.title}, Musterseite live auf dem ${GERAETE[d.kind].name}`,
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
    count.textContent = `${index + 1} von ${slides.length}`;
    open.setAttribute("href", s.href);
    open.textContent = `Musterseite ${s.title} öffnen`;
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
