// Vorlage Imkerei. Zwei kleine Aufgaben: aktuellen Abschnitt im Bienenjahr markieren, Einblenden beim Scrollen.

// ===== Bienenjahr =====
(() => {
  const monat = String(Number(new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", month: "numeric" }).format(new Date())));
  document.querySelectorAll("[data-monate]").forEach((eintrag) => {
    if (eintrag.dataset.monate.split(" ").includes(monat)) eintrag.classList.add("ist-jetzt");
  });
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
