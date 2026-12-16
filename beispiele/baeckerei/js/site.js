// Vorlage Bäckerei. Drei kleine Aufgaben: Öffnungsstatus, Reiter der Speisekarte, Einblenden beim Scrollen.
// Ohne JavaScript steht alles trotzdem auf der Seite (Tabelle der Zeiten, alle Kategorien der Karte).

// ===== Öffnungszeiten und Status =====
// So=0 ... Sa=6. Zeiten als Dezimalstunden. Pro Kunde anpassen, und zusätzlich die Tabelle in index.html.
(() => {
  const OEFFNUNGSZEITEN = [[6.5, 13]];
  const RUHETAGE = [0, 1];
  const WOCHENTAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  // 7 Tage plus heute, falls heute nur das letzte Zeitfenster verpasst wurde
  const SUCHTAGE = 8;
  const formatUhrzeit = (stunde) => `${Math.floor(stunde)}:${stunde % 1 ? "30" : "00"} Uhr`;

  // Zeit des Betriebs (Deutschland), nicht die Uhr des Besuchers
  const ZEITZONE = "Europe/Berlin";
  const KURZE_WOCHENTAGE = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const zeitTeile = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: ZEITZONE, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23"
    }).formatToParts(new Date()).map((teil) => [teil.type, teil.value])
  );
  const wochentag = KURZE_WOCHENTAGE.indexOf(zeitTeile.weekday);
  const stunde = Number(zeitTeile.hour) + Number(zeitTeile.minute) / 60;

  const heute = document.querySelector(`.hours tr[data-day="${wochentag}"]`);
  if (heute) heute.classList.add("is-today");

  const heroStatus = document.getElementById("status");
  if (!heroStatus) return;

  const laufendesFenster = OEFFNUNGSZEITEN.find(
    ([von, bis]) => !RUHETAGE.includes(wochentag) && stunde >= von && stunde < bis
  );
  if (laufendesFenster) {
    heroStatus.textContent = `Gerade geöffnet, bis ${formatUhrzeit(laufendesFenster[1])}`;
    heroStatus.classList.add("is-open");
    heroStatus.hidden = false;
    return;
  }

  for (let tageSpaeter = 0; tageSpaeter < SUCHTAGE; tageSpaeter++) {
    const tag = (wochentag + tageSpaeter) % 7;
    if (RUHETAGE.includes(tag)) continue;
    for (const [von] of OEFFNUNGSZEITEN) {
      const liegtInZukunft = tageSpaeter > 0 || von > stunde;
      if (liegtInZukunft) {
        const wannText = tageSpaeter === 0 ? "heute" : tageSpaeter === 1 ? "morgen" : WOCHENTAGE[tag];
        heroStatus.textContent = `Gerade geschlossen, öffnet ${wannText} um ${formatUhrzeit(von)}`;
        heroStatus.classList.add("is-closed");
        heroStatus.hidden = false;
        return;
      }
    }
  }
  heroStatus.textContent = "Öffnungszeiten bitte telefonisch erfragen.";
  heroStatus.hidden = false;
})();

// ===== Speisekarte: Reiter =====
// Pfeiltasten, Pos1 und Ende wechseln den Reiter.
(() => {
  const list = document.querySelector(".menu__tabs");
  if (!list) return;
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
  if (!tabs.length || panels.some((p) => !p)) return;

  // Rollen erst mit JavaScript setzen: ohne Skript sind alle Kategorien einfach Abschnitte.
  panels.forEach((panel, i) => {
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tabs[i].id);
    panel.tabIndex = 0;
  });

  const show = (index, focus = false) => {
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
    if (focus) tabs[index].focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => show(index));
    tab.addEventListener("keydown", (e) => {
      const last = tabs.length - 1;
      const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      show(next, true);
    });
  });

  list.hidden = false;
  show(0);
})();

// ===== Einblenden beim Scrollen =====
// Nur Blöcke unterhalb des ersten Bildschirms warten, damit beim Laden nichts aufblitzt.
(() => {
  const bewegungReduziert = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (bewegungReduziert || !("IntersectionObserver" in window)) return;

  const beobachter = new IntersectionObserver((eintraege) => {
    for (const eintrag of eintraege) {
      if (!eintrag.isIntersecting) continue;
      eintrag.target.classList.remove("wartet");
      beobachter.unobserve(eintrag.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });

  document.querySelectorAll("[data-einblenden]").forEach((block) => {
    if (block.getBoundingClientRect().top < window.innerHeight) return;
    block.classList.add("wartet");
    beobachter.observe(block);
  });
})();
