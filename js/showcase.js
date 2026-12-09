/* Geräte-Vorschau in den Projektkarten: mit Pfeilen oder Wischen von Laptop zu Tablet zu Handy.
   Ohne JavaScript bleibt der Laptop stehen. Die Rahmen und das Umblenden kommen aus css/geraete.css. */
(() => {
  const ORDER = ["laptop", "tablet", "phone"];
  const arrow = (d) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" /></svg>`;

  document.querySelectorAll(".showcase").forEach((root) => {
    const scene = root.querySelector(".devices__scene");
    const names = (root.dataset.names || "Laptop,Tablet,Handy").split(",");
    if (!scene) return;
    let index = 0;

    const nav = document.createElement("div");
    nav.className = "showcase__nav";
    const mk = (cls, label, d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `showcase__btn ${cls}`;
      b.setAttribute("aria-label", label);
      b.innerHTML = arrow(d);
      return b;
    };
    const lang = document.documentElement.lang === "en";
    const prev = mk("showcase__btn--prev", lang ? "Previous device" : "Vorheriges Gerät", "M15 5l-7 7 7 7");
    const next = mk("showcase__btn--next", lang ? "Next device" : "Nächstes Gerät", "M9 5l7 7-7 7");
    const name = document.createElement("span");
    name.className = "showcase__name";
    name.setAttribute("aria-live", "polite");
    nav.append(prev, name, next);
    root.append(nav);

    const show = (i) => {
      index = (i + ORDER.length) % ORDER.length;
      scene.dataset.fokus = ORDER[index];
      name.textContent = names[index];
    };
    prev.addEventListener("click", () => show(index - 1));
    next.addEventListener("click", () => show(index + 1));
    show(0);

    // Wischen auf der Fläche
    let startX = null;
    scene.addEventListener("pointerdown", (e) => { startX = e.clientX; });
    scene.addEventListener("pointerup", (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
    });
    scene.addEventListener("pointercancel", () => { startX = null; });
  });
})();
