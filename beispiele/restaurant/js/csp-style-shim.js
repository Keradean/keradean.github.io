// Die CSP erlaubt keine Inline-Styles. element.style.cssText = "..." zählt als Inline-Style
// und wird blockiert. Diese Ersatzfunktion setzt die Werte einzeln per setProperty, das ist erlaubt.
// Neuere Browser haben cssText auf CSSStyleProperties (erbt von CSSStyleDeclaration), dort muss es auch ersetzt werden.
(() => {
  const ersetzen = (proto) => {
    const d = proto && Object.getOwnPropertyDescriptor(proto, "cssText");
    if (!d || !d.set) return;
    Object.defineProperty(proto, "cssText", {
      configurable: true,
      get: d.get,
      set(value) {
        for (let i = this.length - 1; i >= 0; i--) this.removeProperty(this[i]);
        String(value).split(";").forEach((decl) => {
          const k = decl.indexOf(":");
          if (k < 1) return;
          const name = decl.slice(0, k).trim();
          let val = decl.slice(k + 1).trim();
          let prio = "";
          if (/!important$/i.test(val)) { prio = "important"; val = val.replace(/\s*!important$/i, ""); }
          if (name && val) this.setProperty(name, val, prio);
        });
      }
    });
  };
  ersetzen(CSSStyleDeclaration.prototype);
  if (typeof CSSStyleProperties !== "undefined") ersetzen(CSSStyleProperties.prototype);
})();
