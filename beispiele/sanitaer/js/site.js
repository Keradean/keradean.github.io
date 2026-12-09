// Die Kopfleiste ist etwa 80 px hoch: Was darunter liegt, gilt als außer Sicht
const RAND_UNTER_KOPFLEISTE = "-80px 0px 0px 0px";
// ===== Bürozeiten und Live-Status =====
// So=0 ... Sa=6. Zeiten als Dezimalstunden. Notdienst ist immer erreichbar (Platzhalter, vom Betrieb bestätigen).
(() => {
  const ZEITEN = {
    0: [], 6: [],
    1: [[7.5, 12], [13, 17]], 2: [[7.5, 12], [13, 17]], 3: [[7.5, 12], [13, 17]], 4: [[7.5, 12], [13, 17]],
    5: [[7.5, 12]]
  };
  const NAMEN = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  const fmt = (h) => `${Math.floor(h)}:${h % 1 ? "30" : "00"} Uhr`;

  // Zeit des Betriebs (Deutschland), nicht die Uhr des Besuchers
  const ZEITZONE = "Europe/Berlin";
  const KURZE_WOCHENTAGE = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const zeitTeile = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: ZEITZONE, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23"
    }).formatToParts(new Date()).map((teil) => [teil.type, teil.value])
  );
  const tag = KURZE_WOCHENTAGE.indexOf(zeitTeile.weekday);
  const stunde = Number(zeitTeile.hour) + Number(zeitTeile.minute) / 60;

  const heute = document.querySelector(`.hours tr[data-day="${tag}"]`);
  if (heute) heute.classList.add("is-today");

  const kopf = document.getElementById("status-kopf");
  const hero = document.getElementById("status");
  if (!kopf || !hero) return;

  const offen = (ZEITEN[tag] || []).find(([von, bis]) => stunde >= von && stunde < bis);
  if (offen) {
    hero.textContent = `Büro gerade geöffnet, bis ${fmt(offen[1])}`;
    hero.classList.add("is-open");
    kopf.textContent = "Büro offen";
    kopf.classList.add("is-open");
  } else {
    let naechster = null;
    for (let i = 0; i < 8 && !naechster; i++) {
      const d = (tag + i) % 7;
      for (const [von] of ZEITEN[d] || []) {
        if (i > 0 || von > stunde) { naechster = { d, von, i }; break; }
      }
    }
    const wann = !naechster ? "" :
      naechster.i === 0 ? "heute" : naechster.i === 1 ? "morgen" : NAMEN[naechster.d];
    hero.textContent = naechster
      ? `Büro geschlossen, öffnet ${wann} um ${fmt(naechster.von)}. Notdienst jederzeit erreichbar.`
      : "Büro geschlossen. Notdienst jederzeit erreichbar.";
    hero.classList.add("is-closed");
    kopf.textContent = "Büro zu";
    kopf.classList.add("is-closed");
  }
  hero.hidden = false;

  // Status in der Kopfleiste erst zeigen, wenn der Status im Hero außer Sicht ist.
  if (!("IntersectionObserver" in window)) { kopf.classList.remove("status--versteckt"); return; }
  new IntersectionObserver((e) => {
    kopf.classList.toggle("status--versteckt", e[e.length - 1].isIntersecting);
  }, { rootMargin: RAND_UNTER_KOPFLEISTE }).observe(hero);
})();

// ===== Telefon am Rechner =====
// Mit Maus tut ein tel:-Link meist nichts. Dort wird die Nummer zum Knopf, ein Klick kopiert sie.
(() => {
  if (!window.matchMedia("(pointer:fine) and (hover:hover) and (min-width:48rem)").matches) return;
  const nummer = "01234 567890";

  const kopieren = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const t = document.createElement("textarea");
      t.value = text;
      t.setAttribute("readonly", "");
      t.className = "sr";
      document.body.appendChild(t);
      t.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      t.remove();
      return ok;
    }
  };

  const symbol = () => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "nummer__icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    const r = document.createElementNS(ns, "rect");
    [["x", 9], ["y", 9], ["width", 11], ["height", 11], ["rx", 2]].forEach(([k, v]) => r.setAttribute(k, v));
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M5 15V6a2 2 0 0 1 2-2h9");
    svg.append(r, p);
    return svg;
  };

  document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
    if (a.classList.contains("callbar")) { a.remove(); return; }
    if (a.classList.contains("btn")) {
      const knopf = document.createElement("button");
      knopf.type = "button";
      const pille = a.classList.contains("top__call");
      knopf.className = a.className + " nummer" + (pille ? " nummer--pille" : "");
      const text = (pille ? "Notdienst " : "Notdienst: ") + nummer;
      const beschriften = () => { knopf.textContent = text + " "; knopf.append(symbol()); };
      beschriften();
      knopf.title = "Nummer kopieren";
      knopf.setAttribute("aria-label", "Notdienstnummer " + nummer + " kopieren");
      knopf.setAttribute("aria-live", "polite");
      let timer;
      knopf.addEventListener("click", async () => {
        const ok = await kopieren(nummer);
        knopf.textContent = ok ? "Kopiert" : "Nummer markieren und kopieren";
        knopf.classList.add("ist-kopiert");
        clearTimeout(timer);
        timer = setTimeout(() => { beschriften(); knopf.classList.remove("ist-kopiert"); }, 1800);
      });
      a.replaceWith(knopf);
    } else {
      const s = document.createElement("span");
      s.className = "nummer";
      s.textContent = a.textContent;
      a.replaceWith(s);
    }
  });
  document.body.classList.add("am-rechner");

  // Nummer in der Kopfleiste erst zeigen, wenn der Knopf im Hero außer Sicht ist.
  const heroKnopf = document.querySelector(".hero__actions .nummer");
  const pille = document.querySelector(".nummer--pille");
  if (heroKnopf && pille && "IntersectionObserver" in window) {
    pille.classList.add("nummer--versteckt");
    new IntersectionObserver((e) => {
      pille.classList.toggle("nummer--versteckt", e[e.length - 1].isIntersecting);
    }, { rootMargin: RAND_UNTER_KOPFLEISTE }).observe(heroKnopf);
  }
})();

// ===== Hell oder dunkel =====
(() => {
  const knopf = document.getElementById("themebtn");
  if (!knopf) return;
  const wurzel = document.documentElement;
  const zeigen = () => {
    const dunkel = wurzel.getAttribute("data-theme") === "dark";
    knopf.setAttribute("aria-label", dunkel ? "Zum hellen Modus wechseln" : "Zum dunklen Modus wechseln");
  };
  knopf.addEventListener("click", () => {
    const neu = wurzel.getAttribute("data-theme") === "dark" ? "light" : "dark";
    wurzel.setAttribute("data-theme", neu);
    try { localStorage.setItem("sanitaer-theme", neu); } catch (e) {}
    zeigen();
  });
  zeigen();
})();
