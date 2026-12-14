/* Handy-Menü: Knopf klappt die Links als Fläche unter der Leiste auf.
   Ohne dieses Skript bleibt die Leiste wie am Desktop sichtbar (siehe CSS: scripting: enabled). */
(() => {
  const nav = document.querySelector(".nav");
  const toggle = nav?.querySelector(".nav__toggle");
  const menu = nav?.querySelector(".nav__menu");
  if (!nav || !toggle || !menu) return;

  const handy = window.matchMedia("(max-width: 767px)");

  const setOpen = (open, { fokus = false } = {}) => {
    nav.classList.toggle("is-menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (!open && fokus) toggle.focus();
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // ein Link im Menü schließt es, damit der Sprung zum Abschnitt frei liegt
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  // Escape schließt und setzt den Fokus zurück auf den Knopf
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-menu-open")) {
      setOpen(false, { fokus: true });
    }
  });

  // Klick oder Tippen daneben schließt
  document.addEventListener("click", (event) => {
    if (nav.classList.contains("is-menu-open") && !nav.contains(event.target)) setOpen(false);
  });

  // Wird das Fenster breit (Tablet, gedrehtes Handy), gibt es das Menü nicht mehr
  handy.addEventListener("change", (event) => {
    if (!event.matches) setOpen(false);
  });
})();
