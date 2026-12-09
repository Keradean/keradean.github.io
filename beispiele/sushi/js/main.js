"use strict";

/* Muster: Navigation, Kopfzeile, Speisekarten-Reiter, Reservierungsformular. */

/* Ab dieser Scrolltiefe (px) bekommt die Kopfzeile einen dunklen Hintergrund */
const KOPFZEILE_SCROLL_SCHWELLE = 40;

/* E-Mail des Betriebs für Reservierungen. Leer lassen, bis der Betrieb sie liefert. */
const RESERVIERUNG_EMAIL = "";

const TASTE_ZU_RICHTUNG = { ArrowRight: 1, ArrowLeft: -1 };

/* Randzone einer Pille (Anteil von Breite und Höhe), in der eine Ecke aufgeht */
const ECKEN_ANTEIL = 0.35;

/* Einblenden beim Scrollen */
const EINBLENDEN_SICHTBARER_ANTEIL = 0.15;
const EINBLENDEN_RAND_UNTEN = "0px 0px -8% 0px";
const EINBLENDEN_STAFFEL_MS = 80;
const EINBLENDEN_MAX_STAFFEL_SCHRITTE = 5;
const EINBLENDEN_ELEMENTE = [
  ".section-head",
  ".kategorien__list > li",
  ".gerichte__grid > li",
  ".ueber-uns__text",
  ".platzhalter-bild",
  ".karte > li",
  ".band__kanji, .band__title, .band__text",
  ".vorzuege__lead",
  ".vorzuege__grid > li",
  ".reservierung__karte",
  ".footer__top > *",
  ".footer__bottom > *",
];

function initKopfzeile() {
  const kopfzeile = document.querySelector("[data-site-header]");
  if (!kopfzeile) return;

  const aktualisieren = () => {
    kopfzeile.classList.toggle("is-scrolled", window.scrollY > KOPFZEILE_SCROLL_SCHWELLE);
  };

  aktualisieren();
  window.addEventListener("scroll", aktualisieren, { passive: true });
}

function initNavigation() {
  const schalter = document.querySelector("[data-nav-toggle]");
  const navigation = document.querySelector("[data-nav]");
  if (!schalter || !navigation) return;

  const istHandy = window.matchMedia("(max-width: 48rem)");

  const setzeOffen = (offen) => {
    schalter.setAttribute("aria-expanded", String(offen));
    navigation.hidden = istHandy.matches && !offen;
  };

  const passeAnBreiteAn = () => setzeOffen(false);

  schalter.addEventListener("click", () => {
    setzeOffen(schalter.getAttribute("aria-expanded") !== "true");
  });

  navigation.addEventListener("click", (ereignis) => {
    if (ereignis.target.closest("a")) setzeOffen(false);
  });

  document.addEventListener("keydown", (ereignis) => {
    const istOffen = schalter.getAttribute("aria-expanded") === "true";
    if (ereignis.key !== "Escape" || !istOffen) return;

    setzeOffen(false);
    /* Der Fokus stand in der Navigation, die jetzt verschwindet: zurück auf den Knopf */
    schalter.focus();
  });

  istHandy.addEventListener("change", passeAnBreiteAn);
  passeAnBreiteAn();
}

function initSpeisekartenReiter() {
  const bereich = document.querySelector("[data-tabs]");
  if (!bereich) return;

  const reiter = [...bereich.querySelectorAll('[role="tab"]')];
  const tafeln = [...bereich.querySelectorAll('[role="tabpanel"]')];

  const waehle = (gewaehlt, fokussieren = false) => {
    reiter.forEach((eintrag) => {
      const aktiv = eintrag === gewaehlt;
      eintrag.setAttribute("aria-selected", String(aktiv));
      eintrag.tabIndex = aktiv ? 0 : -1;
    });
    tafeln.forEach((tafel) => {
      tafel.hidden = tafel.id !== gewaehlt.getAttribute("aria-controls");
    });
    if (fokussieren) gewaehlt.focus();
  };

  reiter.forEach((eintrag) => {
    eintrag.addEventListener("click", () => waehle(eintrag));
  });

  bereich.addEventListener("keydown", (ereignis) => {
    const richtung = TASTE_ZU_RICHTUNG[ereignis.key];
    const index = reiter.indexOf(document.activeElement);
    if (!richtung || index === -1) return;

    ereignis.preventDefault();
    const naechster = (index + richtung + reiter.length) % reiter.length;
    waehle(reiter[naechster], true);
  });

  /* Die Kategorie-Pillen oben springen zum passenden Reiter */
  document.querySelectorAll(".pille[data-kategorie]").forEach((pille) => {
    pille.addEventListener("click", () => {
      const passenderReiter = reiter.find((eintrag) => eintrag.dataset.kategorie === pille.dataset.kategorie);
      if (passenderReiter) waehle(passenderReiter);
    });
  });
}

function wenigerBewegungGewuenscht() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* Liefert "oben-links" usw., wenn der Zeiger in einer Eckzone liegt, sonst "" */
function ermittleEcke(pille, zeiger) {
  const rahmen = pille.getBoundingClientRect();
  const anteilX = (zeiger.clientX - rahmen.left) / rahmen.width;
  const anteilY = (zeiger.clientY - rahmen.top) / rahmen.height;

  const seite = anteilX < ECKEN_ANTEIL ? "links" : anteilX > 1 - ECKEN_ANTEIL ? "rechts" : "";
  const hoehe = anteilY < ECKEN_ANTEIL ? "oben" : anteilY > 1 - ECKEN_ANTEIL ? "unten" : "";

  if (!seite || !hoehe) return "";
  return `${hoehe}-${seite}`;
}

function initPillenEcken() {
  /* Nur mit Maus: auf Touchgeräten gibt es kein Schweben über einer Ecke */
  const hatMaus = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!hatMaus.matches || wenigerBewegungGewuenscht()) return;

  document.querySelectorAll(".pille").forEach((pille) => {
    pille.addEventListener("pointerenter", () => {
      pille.classList.add("hat-ecken-uebergang");
    }, { once: true });

    pille.addEventListener("pointermove", (zeiger) => {
      const ecke = ermittleEcke(pille, zeiger);
      if (ecke) {
        pille.dataset.ecke = ecke;
      } else {
        delete pille.dataset.ecke;
      }
    });

    pille.addEventListener("pointerleave", () => {
      delete pille.dataset.ecke;
    });
  });
}

function markiereEinblendenElemente() {
  const elemente = [];

  EINBLENDEN_ELEMENTE.forEach((auswahl) => {
    document.querySelectorAll(auswahl).forEach((element, index) => {
      const schritt = index % (EINBLENDEN_MAX_STAFFEL_SCHRITTE + 1);
      element.dataset.einblenden = "";
      element.style.setProperty("--einblenden-verzoegerung", `${schritt * EINBLENDEN_STAFFEL_MS}ms`);
      elemente.push(element);
    });
  });

  return elemente;
}

function initEinblenden() {
  if (wenigerBewegungGewuenscht() || !("IntersectionObserver" in window)) return;

  const beobachter = new IntersectionObserver(
    (eintraege) => {
      eintraege.forEach((eintrag) => {
        if (!eintrag.isIntersecting) return;
        eintrag.target.classList.add("is-visible");
        beobachter.unobserve(eintrag.target);
      });
    },
    { threshold: EINBLENDEN_SICHTBARER_ANTEIL, rootMargin: EINBLENDEN_RAND_UNTEN }
  );

  markiereEinblendenElemente().forEach((element) => beobachter.observe(element));
}

function heuteAlsDatumString() {
  const heute = new Date();
  const monat = String(heute.getMonth() + 1).padStart(2, "0");
  const tag = String(heute.getDate()).padStart(2, "0");
  return `${heute.getFullYear()}-${monat}-${tag}`;
}

function baueMailtoLink(formular) {
  const daten = new FormData(formular);
  const betreff = `Tischanfrage ${daten.get("datum")} ${daten.get("uhrzeit")}`;
  const text = [
    `Name: ${daten.get("name")}`,
    `Telefon: ${daten.get("telefon")}`,
    `Datum: ${daten.get("datum")}`,
    `Uhrzeit: ${daten.get("uhrzeit")}`,
    `Personen: ${daten.get("personen")}`,
    `Bemerkung: ${daten.get("bemerkung") || "keine"}`,
  ].join("\n");

  return `mailto:${RESERVIERUNG_EMAIL}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
}

function initReservierung() {
  const formular = document.querySelector("[data-reservierung]");
  const status = document.querySelector("[data-reservierung-status]");
  if (!formular || !status) return;

  formular.elements.datum.min = heuteAlsDatumString();

  formular.addEventListener("submit", (ereignis) => {
    ereignis.preventDefault();

    if (!formular.checkValidity()) {
      status.textContent = "Bitte alle Pflichtfelder ausfüllen.";
      formular.reportValidity();
      return;
    }

    if (!RESERVIERUNG_EMAIL) {
      status.textContent = "Entwurf: Die Anfrage ist noch nicht angeschlossen.";
      return;
    }

    status.textContent = "Ihr E-Mail-Programm öffnet sich mit der Anfrage.";
    window.location.href = baueMailtoLink(formular);
  });
}

function initJahr() {
  const jahr = document.querySelector("[data-jahr]");
  if (jahr) jahr.textContent = new Date().getFullYear();
}

initKopfzeile();
initNavigation();
initSpeisekartenReiter();
initPillenEcken();
initEinblenden();
initReservierung();
initJahr();
