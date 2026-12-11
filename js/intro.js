// Hero-Intro, bei jedem Laden der Startseite:
// Das Monogramm zeichnet sich, die drei Buchstaben gleiten an die Anfangsbuchstaben des Namens,
// der Rest des Namens blendet ein, dann der Hero.
// Nicht mit reduzierter Bewegung und nicht, wenn man mit Anker zu einem Abschnitt (#kontakt) kommt.
// Ohne dieses Skript steht der Hero sofort da.
(() => {
  const root = document.documentElement;
  const FAILSAFE_MS = 6000; // fällt etwas aus, wird der Hero nach dieser Zeit trotzdem sichtbar

  // Zeiten in Millisekunden, hier lässt sich der Ablauf einstellen
  const DRAW_MS = 600; // ein Buchstabe zeichnet sich
  const DRAW_GAP_MS = 100; // Abstand zwischen den drei Buchstaben
  const FILL_MS = 350; // Füllung nach dem Zeichnen
  const FLY_AT_MS = 950; // ab hier gleiten die Buchstaben zum Namen
  const FLY_MS = 650;
  const FLY_GAP_MS = 90;
  const TYPE_GAP_MS = 45; // Abstand zwischen den übrigen Buchstaben des Namens
  const TYPE_MS = 420;
  const REST_GAP_MS = 90; // Abstand zwischen Label, Satz, Knöpfen und Zeile darunter
  const REST_MS = 700;

  const EASE_MOVE = "cubic-bezier(0.65, 0, 0.35, 1)";
  const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

  // Zum Testen: ?intro spielt das Intro auch mit Anker ab, aber nur auf dem eigenen Rechner (localhost)
  const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const forced = isLocal && new URLSearchParams(window.location.search).has("intro");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("animate" in Element.prototype)) return;

  // Anker wie #kontakt führen zu einem Abschnitt, dort wartet niemand auf ein Intro.
  // #top und ein leerer Anker bedeuten nur "ganz oben" und zählen nicht.
  const jumpsToSection = window.location.hash !== "" && window.location.hash !== "#" && window.location.hash !== "#top";
  const playOnLoad = forced || !jumpsToSection;

  // Versteckt den Hero schon vor dem ersten Zeichnen, siehe css/index.css
  if (playOnLoad) root.classList.add("intro");

  const animations = [];
  let failsafe = 0;
  let hero = null;
  let mark = null;
  let title = null;
  let originalText = "";

  const play = (element, keyframes, options) => {
    const animation = element.animate(keyframes, { fill: "both", ...options });
    animations.push(animation);
    return animation;
  };

  const clearAnimations = () => {
    animations.splice(0).forEach((animation) => {
      try {
        animation.cancel();
      } catch (error) {
        /* bereits beendet */
      }
    });
  };

  const restElements = () =>
    [...hero.querySelectorAll(".hero__inner > *")].filter((element) => element !== title && element !== mark);

  // Name in Buchstaben zerlegen. Die Anfangsbuchstaben jedes Wortes sind die Ziele der drei Monogramm-Teile.
  const splitTitle = () => {
    const letters = [];
    const initials = [];
    const fragment = document.createDocumentFragment();
    let wordStart = true;
    for (const char of originalText) {
      if (char === " " || char === "\u00A0") {
        fragment.append(char);
        wordStart = true;
        continue;
      }
      const span = document.createElement("span");
      span.textContent = char;
      fragment.append(span);
      if (wordStart) {
        initials.push({ span, char });
      } else {
        letters.push(span);
      }
      wordStart = false;
    }
    title.setAttribute("aria-label", originalText); // Vorlesegeräte lesen den Namen als Ganzes
    title.replaceChildren(fragment);
    title.style.opacity = "1";
    return { letters, initials };
  };

  const restoreTitle = () => {
    title.replaceChildren(document.createTextNode(originalText));
    title.removeAttribute("aria-label");
    title.style.opacity = "";
  };

  // Normalzustand: Name steht, Hero ist sichtbar, Monogramm ist weg
  const toHero = () => {
    window.clearTimeout(failsafe);
    window.removeEventListener("pointerdown", skip);
    window.removeEventListener("keydown", skip);
    window.removeEventListener("wheel", skip);

    // erst den Normalzustand herstellen, dann die Animationen entfernen: so gibt es kein Aufblitzen
    restoreTitle();
    root.classList.add("intro-done");
    root.classList.remove("intro");
    clearAnimations();
  };

  // jede Eingabe überspringt das Intro
  function skip() {
    toHero();
  }

  // Position eines Großbuchstabens auf dem Bildschirm, aus den Schriftmaßen (der Kasten des Spans ist höher als der Buchstabe)
  const canvas = document.createElement("canvas").getContext("2d");
  const glyphBox = (span, char) => {
    const style = window.getComputedStyle(span);
    canvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics = canvas.measureText(char);
    const rect = span.getBoundingClientRect();
    const fontSize = parseFloat(style.fontSize);
    const ascent = metrics.fontBoundingBoxAscent || fontSize * 0.9;
    const baseline = rect.top + ascent;
    return {
      left: rect.left - metrics.actualBoundingBoxLeft,
      right: rect.left + metrics.actualBoundingBoxRight,
      top: baseline - metrics.actualBoundingBoxAscent,
      bottom: baseline + metrics.actualBoundingBoxDescent,
    };
  };

  // Verschiebung und Größe, mit der ein Monogramm-Teil auf dem Anfangsbuchstaben liegt
  const fitToLetter = (layer, span, char, unitsPerPx) => {
    const target = glyphBox(span, char);
    const box = layer.getBoundingClientRect();
    const scale = Math.min((target.right - target.left) / box.width, (target.bottom - target.top) / box.height);
    const dx = ((target.left + target.right) / 2 - (box.left + box.right) / 2) * unitsPerPx;
    const dy = ((target.top + target.bottom) / 2 - (box.top + box.bottom) / 2) * unitsPerPx;
    return `translate(${dx}px, ${dy}px) scale(${scale})`;
  };

  const unitsPerPixel = () => 1271 / mark.getBoundingClientRect().height; // Höhe der viewBox des Monogramms

  // ===== Vorwärts: Monogramm zeichnen, zum Namen, Hero einblenden =====
  const playIntro = () => {
    // Seite beim Laden nicht am Anfang (zum Beispiel nach Neuladen weiter unten): kein Intro
    if (hero.getBoundingClientRect().bottom < window.innerHeight * 0.5) {
      toHero();
      return;
    }

    clearAnimations();
    root.classList.add("intro");

    const { letters, initials } = splitTitle();
    [...letters, ...initials.map((item) => item.span)].forEach((span) => (span.style.opacity = "0"));

    const layers = [...mark.querySelectorAll(".mark__layer")];
    if (initials.length !== layers.length) {
      toHero();
      return;
    }
    const unitsPerPx = unitsPerPixel();

    // 1. Monogramm zeichnen, dann füllen
    layers.forEach((layer, index) => {
      const path = layer.querySelector("path");
      const delay = index * DRAW_GAP_MS;
      play(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: DRAW_MS,
        delay,
        easing: EASE_MOVE,
      });
      play(
        path,
        [
          { fillOpacity: 0, strokeOpacity: 1 },
          { fillOpacity: 1, strokeOpacity: 0 },
        ],
        { duration: FILL_MS, delay: delay + DRAW_MS - 150, easing: "ease-out" }
      );
    });

    // 2. Die drei Buchstaben gleiten zu den Anfangsbuchstaben, der echte Buchstabe blendet darüber ein
    layers.forEach((layer, index) => {
      const { span, char } = initials[index];
      const end = fitToLetter(layer, span, char, unitsPerPx);
      const flyDelay = FLY_AT_MS + index * FLY_GAP_MS;

      play(
        layer,
        [
          { transform: "translate(0px, 0px) scale(1)", opacity: 1, easing: EASE_MOVE },
          { transform: end, opacity: 1, offset: 0.7, easing: "ease-in" },
          { transform: end, opacity: 0 },
        ],
        { duration: FLY_MS, delay: flyDelay }
      );

      play(span, [{ opacity: 0 }, { opacity: 1 }], {
        duration: 300,
        delay: flyDelay + FLY_MS * 0.55,
        easing: "ease-out",
      });
    });

    // 3. Übrige Buchstaben nacheinander
    const typeAt = FLY_AT_MS + FLY_GAP_MS * (layers.length - 1) + FLY_MS - 150;
    letters.forEach((span, index) => {
      play(span, [{ opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)" }], {
        duration: TYPE_MS,
        delay: typeAt + index * TYPE_GAP_MS,
        easing: EASE_OUT,
      });
    });

    // 4. Rest des Hero, schon während die letzten Buchstaben erscheinen
    const restAt = typeAt + 150;
    let last = null;
    restElements().forEach((element, index) => {
      last = play(
        element,
        [
          { opacity: 0, transform: "translateY(18px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: REST_MS, delay: restAt + index * REST_GAP_MS, easing: EASE_OUT }
      );
    });

    const end = last || animations[animations.length - 1];
    end.finished.then(toHero, () => {});

    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("wheel", skip, { once: true, passive: true });
  };

  const run = () => {
    hero = document.querySelector(".hero");
    mark = hero && hero.querySelector(".hero__mark");
    title = hero && hero.querySelector(".hero__title");
    if (!hero || !mark || !title) {
      root.classList.remove("intro");
      return;
    }
    originalText = title.textContent;
    if (playOnLoad) {
      failsafe = window.setTimeout(() => {
        // Sicherheitsnetz: bleibt etwas hängen, wird der Hero einfach gezeigt
        toHero();
      }, FAILSAFE_MS);
      playIntro();
    }
  };

  // Schrift muss geladen sein, sonst stimmen die Maße der Buchstaben nicht
  const start = () => {
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 1500));
    Promise.race([fontsReady, timeout]).then(run);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
