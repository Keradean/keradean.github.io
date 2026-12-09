// Speisekarte als Blätterbuch mit StPageFlip (MIT, lokal in js/page-flip.min.js).
// Geschlossene Karte mit Titelseite, Klick öffnet sie, dann wird geblättert.
// Die Seitenbilder laden erst beim ersten Öffnen.
(() => {
  const auf = document.getElementById("buch-auf");
  const dlg = document.getElementById("buch");
  if (!auf || !dlg || typeof dlg.showModal !== "function" || !window.St) return;

  const INNEN = 6;
  // Seitenmaß der Bilder (A4 in Punkten), gibt dem Buch das richtige Seitenverhältnis
  const SEITE_BREITE = 595;
  const SEITE_HOEHE = 842;
  const BLAETTERN_MS = 900;
  // Ab dieser Strecke zählt eine Bewegung als Wischen, nicht als Klick
  const WISCH_SCHWELLE_PX = 50;
  const el = (id) => document.getElementById(id);
  const zahl = el("buch-zahl"), lader = el("buch-lader"), text = el("buch-ladetext");
  const prog = el("buch-fortschritt"), host = el("buch-seiten");
  const back = el("buch-zurueck"), next = el("buch-weiter"), hint = el("buch-hinweis");
  const anfang = el("buch-anfang");
  const pad = (n) => String(n).padStart(2, "0");
  const urls = [
    "assets/karte/cover.webp",
    ...Array.from({ length: INNEN }, (_, i) => `assets/karte/seite-${pad(i + 1)}.webp`),
    "assets/karte/back.webp"
  ];
  const LAST = urls.length - 1;
  const alts = [
    "Titelseite der Speisekarte, Esempio",
    ...Array.from({ length: INNEN }, (_, i) => `Speisekarte, Seite ${i + 1}`),
    "Rückseite der Speisekarte mit Adresse und Telefon"
  ];

  let book = null, started = false;

  // Text der Seitenanzeige: Titelseite, Rückseite, Doppelseite (quer) oder Einzelseite
  const seitenanzeigeText = (index, istQuerformat) => {
    if (index === 0) return "Titelseite";
    if (index === LAST) return "Rückseite";
    return istQuerformat
      ? `Seite ${index} und ${index + 1} von ${INNEN}`
      : `Seite ${index} von ${INNEN}`;
  };

  const update = () => {
    if (!book) return;
    const i = book.getCurrentPageIndex();
    const istQuerformat = book.getOrientation() === "landscape";
    const istTitelseite = i === 0;
    const istRueckseite = i === LAST;

    zahl.textContent = seitenanzeigeText(i, istQuerformat);
    back.disabled = istTitelseite;
    anfang.disabled = istTitelseite;
    next.disabled = i >= LAST;
    next.textContent = istTitelseite ? "Öffnen" : "Weiter";
    hint.hidden = !istTitelseite;
    // Geschlossenes Buch im Querformat: Umschlag nach links bzw. rechts rücken
    host.classList.toggle("is-front", istQuerformat && istTitelseite);
    host.classList.toggle("is-back", istQuerformat && istRueckseite);
  };

  const start = () => {
    if (started) return;
    started = true;
    let done = 0;
    urls.forEach((u) => {
      const im = new Image();
      im.onload = () => {
        done++;
        prog.max = urls.length;
        prog.value = done;
        text.textContent = `Karte wird geladen, ${done} von ${urls.length}`;
        if (done === urls.length) build();
      };
      im.onerror = () => {
        text.textContent = "Die Karte konnte nicht geladen werden. Bitte die PDF nutzen.";
      };
      im.src = u;
    });
  };

  const build = () => {
    lader.hidden = true;
    host.hidden = false;
    urls.forEach((u, i) => {
      const pg = document.createElement("div");
      pg.className = "page";
      if (i === 0 || i === LAST) pg.setAttribute("data-density", "hard");
      const img = document.createElement("img");
      img.src = u;
      img.alt = alts[i];
      img.draggable = false;
      pg.appendChild(img);
      host.appendChild(pg);
    });
    book = new St.PageFlip(host, {
      width: SEITE_BREITE,
      height: SEITE_HOEHE,
      size: "stretch",
      minWidth: 400,
      maxWidth: 800,
      minHeight: 280,
      maxHeight: 1130,
      showCover: true,
      usePortrait: true,
      useMouseEvents: false,
      showPageCorners: false,
      maxShadowOpacity: 0.6,
      flippingTime: BLAETTERN_MS,
      drawShadow: true
    });
    book.loadFromHTML(host.querySelectorAll(".page"));
    book.on("flip", update);
    book.on("changeOrientation", update);
    update();
  };

  const oeffnen = () => {
    dlg.showModal();
    start();
    if (book) book.update();
  };
  auf.hidden = false;
  auf.addEventListener("click", oeffnen);
  const bild = el("buch-auf-bild");
  if (bild) {
    bild.hidden = false;
    bild.addEventListener("click", oeffnen);
  }
  el("buch-zu").addEventListener("click", () => dlg.close());
  anfang.addEventListener("click", () => {
    if (!book || book.getCurrentPageIndex() === 0) return;
    book.flip(0);
  });
  const go = (d) => {
    if (!book) return;
    const i = book.getCurrentPageIndex();
    if ((i === 0 && d > 0) || (i === LAST && d < 0)) host.classList.remove("is-front", "is-back");
    hint.hidden = true;
    if (d > 0) book.flipNext(); else book.flipPrev();
  };
  next.addEventListener("click", () => go(1));
  back.addEventListener("click", () => go(-1));

  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", (e) => {
    if (!book) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  // Klick auf die Karte: geschlossen öffnet sie, sonst rechte Hälfte vor, linke zurück.
  // Wischen blättert ebenfalls. Ein Mausfolgen der Seite gibt es bewusst nicht.
  let x0 = null, swiped = false;
  host.addEventListener("pointerdown", (e) => { x0 = e.clientX; swiped = false; });
  host.addEventListener("pointerup", (e) => {
    if (x0 === null || !book) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > WISCH_SCHWELLE_PX) {
      swiped = true;
      go(dx < 0 ? 1 : -1);
    }
  });
  host.addEventListener("click", (e) => {
    if (swiped || !book) return;
    const i = book.getCurrentPageIndex();
    if (i === 0) { go(1); return; }
    if (i === LAST) { go(-1); return; }
    const r = host.getBoundingClientRect();
    go(e.clientX < r.left + r.width / 2 ? -1 : 1);
  });
})();
