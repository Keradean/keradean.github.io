// Die Kopfleiste ist etwa 80 px hoch: Was darunter liegt, gilt als außer Sicht
const RAND_UNTER_KOPFLEISTE = "-80px 0px 0px 0px";
// Öffnungsstatus, Telefon am Rechner, Reiter der Karte, Hell/Dunkel.
(() => {
  // ===== Öffnungszeiten =====
  // So=0 ... Sa=6, Montag Ruhetag
  const OEFFNUNGSZEITEN = [[11.5, 14], [17, 22]];
  const RUHETAGE = [1];
  const WOCHENTAGE = [
    "Sonntag", "Montag", "Dienstag", "Mittwoch",
    "Donnerstag", "Freitag", "Samstag"
  ];
  // 7 Tage plus heute, falls heute nur das letzte Zeitfenster verpasst wurde
  const SUCHTAGE = 8;

  const formatUhrzeit = (stunde) =>
    `${Math.floor(stunde)}:${stunde % 1 ? "30" : "00"} Uhr`;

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

  // Tabellenzeile des heutigen Tages markieren
  const heute = document.querySelector(`.hours tr[data-day="${wochentag}"]`);
  if (heute) {
    heute.classList.add("is-today");
    if (RUHETAGE.includes(wochentag)) heute.classList.add("is-ruhetag");
  }

  const findeNaechsteOeffnung = () => {
    for (let tageSpaeter = 0; tageSpaeter < SUCHTAGE; tageSpaeter++) {
      const tag = (wochentag + tageSpaeter) % 7;

      if (RUHETAGE.includes(tag)) continue;

      for (const [von] of OEFFNUNGSZEITEN) {
        const liegtInZukunft = tageSpaeter > 0 || von > stunde;
        if (liegtInZukunft) {
          return { tag, von, tageSpaeter };
        }
      }
    }

    return null;
  };

  const kopfStatus = document.getElementById("status-kopf");
  if (!kopfStatus) return;
  // Fehlt der lange Satz im Hero, dient ein loses span als Ersatz, damit der Rest ohne Prüfung läuft
  const heroStatus = document.getElementById("status") || document.createElement("span");

  const laufendesFenster = OEFFNUNGSZEITEN.find(
    ([von, bis]) =>
      !RUHETAGE.includes(wochentag) &&
      stunde >= von &&
      stunde < bis
  );

  if (laufendesFenster) {
    heroStatus.textContent = `Gerade geöffnet, schließt um ${formatUhrzeit(laufendesFenster[1])}`;
    heroStatus.classList.add("is-open");
    heroStatus.hidden = false;
    kopfStatus.textContent = "Geöffnet";
    kopfStatus.classList.add("is-open");
    return;
  }

  const naechsteOeffnung = findeNaechsteOeffnung();

  if (!naechsteOeffnung) {
    heroStatus.textContent = "Öffnungszeiten bitte telefonisch erfragen.";
    heroStatus.hidden = false;
    return;
  }

  const wannText =
    naechsteOeffnung.tageSpaeter === 0 ? "heute" :
    naechsteOeffnung.tageSpaeter === 1 ? "morgen" :
    WOCHENTAGE[naechsteOeffnung.tag];

  heroStatus.textContent =
    `Gerade geschlossen, öffnet ${wannText} um ${formatUhrzeit(naechsteOeffnung.von)}`;

  heroStatus.classList.add("is-closed");
  heroStatus.hidden = false;
  kopfStatus.textContent = "Geschlossen";
  kopfStatus.classList.add("is-closed");
})();

// ===== Status in der Kopfleiste nur zeigen, wenn der Hero-Status außer Sicht ist =====
(() => {
  const kopf = document.getElementById("status-kopf");
  const hero = document.getElementById("status");
  if (!kopf || !hero) return;
  if (!("IntersectionObserver" in window)) { kopf.classList.remove("status--versteckt"); return; }
  const io = new IntersectionObserver((eintraege) => {
    const sichtbar = eintraege[eintraege.length - 1].isIntersecting;
    kopf.classList.toggle("status--versteckt", sichtbar);
  }, { rootMargin: RAND_UNTER_KOPFLEISTE });
  io.observe(hero);
})();

// ===== Telefon am Rechner =====
// Mit Maus (kein Handy) tut ein tel:-Link meist nichts. Dort steht die Nummer als Knopf,
// ein Klick kopiert sie in die Zwischenablage. Die Anruf-Leiste unten entfällt.
// Auf dem Handy bleibt alles wie es ist.
(() => {
  const AM_RECHNER = "(pointer:fine) and (hover:hover) and (min-width:48rem)";
  const KOPIERT_ANZEIGE_MS = 1800;
  const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  if (!window.matchMedia(AM_RECHNER).matches) return;
  const nummer = "01234 567890";

  // Zwischenablage-API geht nur im sicheren Kontext, sonst Notweg über ein verstecktes Textfeld
  const kopieren = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (fehler) {
      const feld = document.createElement("textarea");
      feld.value = text;
      feld.setAttribute("readonly", "");
      feld.className = "sr";
      document.body.appendChild(feld);
      feld.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (fehler2) { ok = false; }
      feld.remove();
      return ok;
    }
  };

  const baueKopierSymbol = () => {
    const svg = document.createElementNS(SVG_NAMESPACE, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "nummer__icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    const rechteck = document.createElementNS(SVG_NAMESPACE, "rect");
    [["x", 9], ["y", 9], ["width", 11], ["height", 11], ["rx", 2]]
      .forEach(([name, wert]) => rechteck.setAttribute(name, wert));
    const pfad = document.createElementNS(SVG_NAMESPACE, "path");
    pfad.setAttribute("d", "M5 15V6a2 2 0 0 1 2-2h9");
    svg.append(rechteck, pfad);
    return svg;
  };

  // Ersetzt den tel:-Link durch einen Knopf, der die Nummer kopiert
  const baueKopierKnopf = (link) => {
    const knopf = document.createElement("button");
    knopf.type = "button";
    const istPille = link.classList.contains("top__call");
    const text = istPille ? "Tel. " + nummer : "Telefon: " + nummer;
    knopf.className = istPille ? "nummer nummer--pille" : "btn nummer";
    const beschriften = () => {
      knopf.textContent = text + " ";
      knopf.append(baueKopierSymbol());
    };
    beschriften();
    knopf.setAttribute("aria-label", "Telefonnummer " + nummer + " kopieren");
    knopf.setAttribute("aria-live", "polite");
    let timer;
    knopf.addEventListener("click", async () => {
      const ok = await kopieren(nummer);
      knopf.textContent = ok ? "Kopiert" : "Nummer markieren und kopieren";
      knopf.classList.add("ist-kopiert");
      clearTimeout(timer);
      timer = setTimeout(() => {
        beschriften();
        knopf.classList.remove("ist-kopiert");
      }, KOPIERT_ANZEIGE_MS);
    });
    return knopf;
  };

  const ersetzeTelefonLink = (link) => {
    if (link.classList.contains("callbar")) { link.remove(); return; }
    const sollKnopfWerden = link.classList.contains("btn") || link.classList.contains("top__call");
    if (sollKnopfWerden) {
      link.replaceWith(baueKopierKnopf(link));
      return;
    }
    const nurText = document.createElement("span");
    nurText.className = "nummer";
    nurText.textContent = link.textContent;
    link.replaceWith(nurText);
  };

  // Nummer in der Kopfleiste erst zeigen, wenn der Knopf im Hero außer Sicht ist.
  const zeigePilleErstNachHero = () => {
    const heroKnopf = document.querySelector(".hero__actions .nummer");
    const kopfPille = document.querySelector(".nummer--pille");
    if (!heroKnopf || !kopfPille || !("IntersectionObserver" in window)) return;
    kopfPille.classList.add("nummer--versteckt");
    new IntersectionObserver((eintraege) => {
      const sichtbar = eintraege[eintraege.length - 1].isIntersecting;
      kopfPille.classList.toggle("nummer--versteckt", sichtbar);
    }, { rootMargin: RAND_UNTER_KOPFLEISTE }).observe(heroKnopf);
  };

  document.querySelectorAll('a[href^="tel:"]').forEach(ersetzeTelefonLink);
  document.body.classList.add("am-rechner");
  zeigePilleErstNachHero();
})();


// ===== Speisekarte: Reiter =====
// Ohne JavaScript bleiben alle Kategorien sichtbar.
(() => {
  const tabList = document.querySelector(".menu__tabs");

  if (!tabList) return;

  const tabs = [
    ...tabList.querySelectorAll('[role="tab"]')
  ];

  const panels = tabs.map((tab) =>
  document.getElementById(
    tab.getAttribute("aria-controls")
  )
  );

  // Nur aktivieren, wenn alle zugehörigen Elemente existieren.
  if (!tabs.length || panels.some((panel) => !panel)) {
    return;
  }

  const show = (index, moveFocus = false) => {
    tabs.forEach((tab, i) => {
      const selected = i === index;

      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });

    if (moveFocus) {
      tabs[index].focus();
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      show(index);
    });

    tab.addEventListener("keydown", (event) => {
      let nextIndex;

      switch (event.key) {
        case "ArrowRight":
          nextIndex = (index + 1) % tabs.length;
          break;

        case "ArrowLeft":
          nextIndex = (index - 1 + tabs.length) % tabs.length;
          break;

        case "Home":
          nextIndex = 0;
          break;

        case "End":
          nextIndex = tabs.length - 1;
          break;

        default:
          return;
      }

      event.preventDefault();
      show(nextIndex, true);
    });
  });

  // Erst jetzt die Tabs sichtbar machen.
  tabList.hidden = false;

  // Erste Kategorie anzeigen.
  show(0);
})();


// ===== Hell oder dunkel =====
(() => {
  const knopf = document.getElementById("themebtn");
  if (!knopf) return;
  const wurzel = document.documentElement;
  const zeigen = () => {
    const hell = wurzel.getAttribute("data-theme") === "light";
    knopf.setAttribute("aria-label", hell ? "Zum dunklen Modus wechseln" : "Zum hellen Modus wechseln");
  };
  knopf.addEventListener("click", () => {
    const neu = wurzel.getAttribute("data-theme") === "light" ? "dark" : "light";
    wurzel.setAttribute("data-theme", neu);
    try { localStorage.setItem("vorlage-theme", neu); } catch (e) {}
    zeigen();
  });
  zeigen();
})();
