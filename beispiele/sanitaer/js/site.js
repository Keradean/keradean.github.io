// ===== Büro geöffnet oder geschlossen =====
// Die Bürozeit steht nur an einer Stelle: in index.html am Element #buero.
(() => {
  // Zeit des Betriebs (Deutschland), nicht die Uhr des Besuchers
  const ZEITZONE = "Europe/Berlin";
  const KURZE_WOCHENTAGE = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const NAMEN = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

  const buero = document.getElementById("buero");
  const kopf = document.getElementById("status");
  const fuss = document.getElementById("status-fuss");
  if (!buero || !kopf || !fuss) return;

  const inMinuten = (uhrzeit) => {
    const [stunde, minute] = uhrzeit.split(":").map(Number);
    return stunde * 60 + minute;
  };
  const arbeitstage = buero.dataset.tage.split(",").map(Number);
  const von = inMinuten(buero.dataset.von);
  const bis = inMinuten(buero.dataset.bis);

  const teile = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: ZEITZONE, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23"
    }).formatToParts(new Date()).map((teil) => [teil.type, teil.value])
  );
  const heute = KURZE_WOCHENTAGE.indexOf(teile.weekday);
  const jetzt = Number(teile.hour) * 60 + Number(teile.minute);
  const offen = arbeitstage.includes(heute) && jetzt >= von && jetzt < bis;

  const naechsteOeffnung = () => {
    if (arbeitstage.includes(heute) && jetzt < von) return "heute";
    for (let abstand = 1; abstand <= 7; abstand++) {
      const tag = (heute + abstand) % 7;
      if (arbeitstage.includes(tag)) return abstand === 1 ? "morgen" : `am ${NAMEN[tag]}`;
    }
    return "";
  };

  kopf.textContent = offen ? "Büro geöffnet" : "Büro geschlossen";
  kopf.classList.toggle("is-open", offen);
  fuss.textContent = offen
    ? `Das Büro ist geöffnet, bis ${buero.dataset.bis} Uhr.`
    : `Das Büro ist geschlossen und öffnet ${naechsteOeffnung()} um ${buero.dataset.von} Uhr.`;
  kopf.hidden = false;
  fuss.hidden = false;
})();

// ===== Nummer kopieren (am Rechner hilft ein tel:-Link oft nicht) =====
(() => {
  const knopf = document.getElementById("kopieren");
  const nummer = document.getElementById("nummer");
  const meldung = document.getElementById("meldung");
  if (!knopf || !nummer || !meldung) return;

  knopf.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(nummer.textContent);
      meldung.textContent = "Nummer kopiert.";
    } catch (fehler) {
      meldung.textContent = "Kopieren ging nicht. Bitte die Nummer markieren.";
    }
  });
  document.getElementById("anruf").addEventListener("toggle", () => { meldung.textContent = ""; });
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
