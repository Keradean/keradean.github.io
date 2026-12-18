// Film unter dem Hero: spielt nur, solange er im Bild ist. Bei reduzierter Bewegung bleibt das Standbild.
(() => {
  const video = document.querySelector(".film__video");
  if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !document.hidden) video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.25 }).observe(video);
})();
