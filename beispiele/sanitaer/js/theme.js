// Gespeicherte Wahl (hell oder dunkel) vor dem Zeichnen setzen, damit nichts aufblitzt.
(function () {
  try {
    var t = localStorage.getItem("sanitaer-theme");
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();
