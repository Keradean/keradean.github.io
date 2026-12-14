// Kleiner Weihnachtsbaum unten rechts im Hero (scrollt mit, nicht fixiert), nur zusammen mit dem weihnachtlichen Hero (siehe js/weihnachten.js).
// Ein Klick lässt es um den Baum schneien, beim Hovern zeigt eine Blase den Countdown bis Weihnachten.
//
// Die Zeichnung "With presents" und die Grundidee stammen von sitechristmastree.com, MIT-Lizenz:
// Copyright (c) Site Christmas Tree. Hier umgeschrieben, damit sie mit der strengen
// Content-Security-Policy der Seite läuft (kein Inline-Style, Styles per Konstruktor-Stylesheet).
(() => {
  const root = document.documentElement;

  const start = () => {
    if (!root.classList.contains("xmas") || root.classList.contains("feuerwerk") || document.getElementById("xmas-baum")) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const english = root.lang.startsWith("en");

    // Text für die Blase über dem Baum: Countdown bis Heiligabend, danach keine Blase
    const countdown = () => {
      const now = new Date();
      const day = now.getDate();
      if (now.getMonth() !== 11 || day > 24) return "";
      const days = 25 - day;
      if (days === 1) return english ? "It is Christmas Eve" : "Heute ist Heiligabend";
      return english ? `${days} days until Christmas` : `Noch ${days} Tage bis Weihnachten`;
    };

    const TREE =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" aria-hidden="true" focusable="false">'
      + '<ellipse cx="100" cy="207" rx="62" ry="5" fill="#000" opacity="0.3"/>'
      + '<rect x="89" y="172" width="22" height="32" rx="5" fill="#8A5A3B"/><rect x="100" y="174" width="9.5" height="28" rx="4" fill="#74492E"/>'
      + '<path d="M100 98 C124 137 156 152.6 180 168.2 Q183.2 177 167.2 179 Q153.8 170.6 140.3 188 Q126.9 170.6 113.4 188 Q100 170.6 86.6 188 Q73.1 170.6 59.7 188 Q46.2 170.6 32.8 179 Q16.8 177 20 168.2 C44 152.6 76 137 100 98Z" fill="#176B40" transform="translate(0 6)"/><path d="M100 98 C124 137 156 152.6 180 168.2 Q183.2 177 167.2 179 Q153.8 170.6 140.3 188 Q126.9 170.6 113.4 188 Q100 170.6 86.6 188 Q73.1 170.6 59.7 188 Q46.2 170.6 32.8 179 Q16.8 177 20 168.2 C44 152.6 76 137 100 98Z" fill="#23945A"/>'
      + '<path d="M100 62 C118.3 97 142.7 111 161 125 Q163.4 133 151.2 135 Q138.4 126.6 125.6 144 Q112.8 126.6 100 144 Q87.2 126.6 74.4 144 Q61.6 126.6 48.8 135 Q36.6 133 39 125 C57.3 111 81.7 97 100 62Z" fill="#176B40" transform="translate(0 6)"/><path d="M100 62 C118.3 97 142.7 111 161 125 Q163.4 133 151.2 135 Q138.4 126.6 125.6 144 Q112.8 126.6 100 144 Q87.2 126.6 74.4 144 Q61.6 126.6 48.8 135 Q36.6 133 39 125 C57.3 111 81.7 97 100 62Z" fill="#23945A"/>'
      + '<path d="M100 30 C112.9 59 130.1 70.6 143 82.2 Q144.7 89 136.1 91 Q124.1 82.6 112 100 Q100 82.6 88 100 Q75.9 82.6 63.9 91 Q55.3 89 57 82.2 C69.9 70.6 87.1 59 100 30Z" fill="#176B40" transform="translate(0 6)"/><path d="M100 30 C112.9 59 130.1 70.6 143 82.2 Q144.7 89 136.1 91 Q124.1 82.6 112 100 Q100 82.6 88 100 Q75.9 82.6 63.9 91 Q55.3 89 57 82.2 C69.9 70.6 87.1 59 100 30Z" fill="#23945A"/>'
      + '<path d="M84.7 61.7 Q100 76.3 122.4 72.8" fill="none" stroke="#FFD25E" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 7.5"/>'
      + '<path d="M66.5 116 Q100 119 124.5 104" fill="none" stroke="#FFD25E" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 7.5"/>'
      + '<path d="M65.1 148 Q100 163 145.6 160" fill="none" stroke="#FFD25E" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 7.5"/>'
      + '<circle cx="91.8" cy="65" r="5" fill="#E5484D"/><circle cx="90.0" cy="63.2" r="1.4" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="109.8" cy="80.7" r="5" fill="#FFC53D"/><circle cx="108.0" cy="78.9" r="1.4" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="83" cy="107.8" r="6" fill="#3E9BF0"/><circle cx="81.2" cy="106.0" r="1.7" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="98" cy="123.9" r="6" fill="#F76FA5"/><circle cx="96.2" cy="122.10000000000001" r="1.7" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="114.2" cy="106.4" r="6" fill="#FFF4DC"/><circle cx="112.4" cy="104.60000000000001" r="1.7" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="76.6" cy="150.3" r="6.8" fill="#E5484D"/><circle cx="74.8" cy="148.5" r="1.9" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="91" cy="167.4" r="6.8" fill="#FFC53D"/><circle cx="89.2" cy="165.6" r="1.9" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="106.8" cy="151.3" r="6.8" fill="#3E9BF0"/><circle cx="105.0" cy="149.5" r="1.9" fill="#FFF" opacity="0.75"/>'
      + '<circle cx="135.8" cy="168" r="6.8" fill="#F76FA5"/><circle cx="134.0" cy="166.2" r="1.9" fill="#FFF" opacity="0.75"/>'
      + '<circle class="tw" cx="91.7" cy="68.3" r="2.5" fill="#FFF1B0"/>'
      + '<circle class="tw" cx="101.7" cy="109.2" r="2.5" fill="#FFF1B0"/>'
      + '<circle class="tw" cx="144" cy="167.9" r="2.5" fill="#FFF1B0"/>'
      + '<circle class="tw" cx="98.7" cy="142.7" r="2.5" fill="#FFF1B0"/>'
      + '<circle class="tw" cx="85.8" cy="101.4" r="2.5" fill="#FFF1B0"/>'
      + '<polygon points="100,8 103.8,16.8 113.3,17.7 106.1,24 108.2,33.3 100,28.4 91.8,33.3 93.9,24 86.7,17.7 96.2,16.8" fill="#FFC53D" stroke="#FFC53D" stroke-width="3.9" stroke-linejoin="round"/><circle cx="97.5" cy="20.3" r="2.2" fill="#FFF" opacity="0.7"/>'
      + '<rect x="38" y="180" width="30" height="24" rx="3" fill="#E5484D"/><rect x="50" y="180" width="6" height="24" fill="#FFE8A3"/><path d="M53 180 q-9 -10 -12 -3 q-1 5 12 3 q13 2 12 -3 q-3 -7 -12 3z" fill="#FFE8A3"/>'
      + '<rect x="130" y="186" width="26" height="18" rx="3" fill="#3E9BF0"/><rect x="140" y="186" width="5" height="18" fill="#FFF"/><rect x="130" y="192" width="26" height="4" fill="#FFF"/>'
      + '<rect x="112" y="192" width="16" height="12" rx="2" fill="#FFC53D"/><rect x="118" y="192" width="4" height="12" fill="#E5484D"/></svg>';

    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      :host { position: absolute; right: clamp(12px, 3vw, 32px); bottom: 0; z-index: 2; line-height: 0; }
      .t { all: unset; display: block; cursor: pointer; -webkit-tap-highlight-color: transparent; }
      .t:focus-visible { outline: 2px solid #5fb3a1; outline-offset: 3px; border-radius: 8px; }
      .b {
        position: absolute; right: 4px; bottom: 100%; margin-bottom: 10px; padding: 0.55rem 0.8rem;
        border: 1px solid rgba(236, 233, 226, 0.18); border-radius: 12px; background: #1a1b20; color: #d9c7a0;
        font: 500 0.7rem/1.3 "JetBrains Mono", ui-monospace, monospace; letter-spacing: 0.08em; text-transform: uppercase;
        white-space: nowrap; pointer-events: none; opacity: 0; transform: translateY(6px);
        transition: opacity 0.2s ease-out, transform 0.25s ease-out;
      }
      .t:hover ~ .b, .t:focus-visible ~ .b, .b.on { opacity: 1; transform: none; }
      .w { display: block; transform-origin: 50% 100%; }
      .w svg { display: block; width: 112px; height: auto; overflow: visible; }
      @media (max-width: 900px) { .w svg { width: 92px; } }
      .snow { position: absolute; background: #fff; border-radius: 50%; pointer-events: none; }
      @media (max-width: 480px) {
        :host { right: 8px; }
        .w svg { width: 68px; }
      }
      @media print { :host { display: none; } }
      @keyframes tw { 50% { opacity: 0.25; } }
      @keyframes sw { from { transform: rotate(-1deg); } to { transform: rotate(1deg); } }
      @media (prefers-reduced-motion: no-preference) {
        .tw { animation: tw 2.4s ease-in-out infinite; }
        .w { animation: sw 4.5s ease-in-out infinite alternate; }
      }
    `);

    const host = document.createElement("div");
    host.id = "xmas-baum";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.adoptedStyleSheets = [sheet];

    const button = document.createElement("button");
    button.type = "button";
    button.className = "t";
    button.setAttribute("aria-label", english ? "Let it snow" : "Schnee rieseln lassen");
    const wrap = document.createElement("span");
    wrap.className = "w";
    wrap.innerHTML = TREE;
    button.append(wrap);
    shadow.append(button);

    const text = countdown();
    if (text) {
      const bubble = document.createElement("div");
      bubble.className = "b";
      bubble.id = "xmas-baum-tip";
      bubble.setAttribute("role", "tooltip");
      bubble.textContent = text;
      button.setAttribute("aria-describedby", bubble.id);
      shadow.append(bubble);
      // Auf Touch-Geräten gibt es kein Hovern: nach dem Tippen kurz zeigen
      button.addEventListener("click", () => {
        bubble.classList.add("on");
        window.setTimeout(() => bubble.classList.remove("on"), 3000);
      });
    }
    shadow.querySelectorAll(".tw").forEach((el, i) => {
      el.style.animationDelay = `-${(i * 0.55).toFixed(2)}s`; // per Skript gesetzt, nicht als Inline-Attribut
    });

    const snow = () => {
      if (reduceMotion) return;
      wrap.animate(
        [{ transform: "rotate(-5deg)" }, { transform: "rotate(4deg)" }, { transform: "rotate(0)" }],
        { duration: 320 }
      );
      for (let i = 0; i < 26; i += 1) {
        const flake = document.createElement("i");
        const size = 2 + Math.floor(Math.random() * 4);
        flake.className = "snow";
        flake.style.left = `${Math.random() * 150 - 25}%`;
        flake.style.width = `${size}px`;
        flake.style.height = `${size}px`;
        shadow.append(flake);
        flake
          .animate(
            [
              { top: "-75%", opacity: 0, transform: "translateX(0)" },
              { opacity: 1, offset: 0.12 },
              { opacity: 1, offset: 0.85 },
              { top: "94%", opacity: 0, transform: `translateX(${Math.random() * 30 - 15}px)` },
            ],
            { duration: 1600 + Math.random() * 1800, delay: Math.random() * 1500, easing: "linear", fill: "backwards" }
          )
          .addEventListener("finish", () => flake.remove());
      }
    };
    button.addEventListener("click", snow);

    // im Hero, damit der Baum beim Scrollen mit nach oben wandert (nicht sticky)
    (document.querySelector(".hero") || document.body).append(host);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
