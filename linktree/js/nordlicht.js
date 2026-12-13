// Nordlicht im oberen Drittel der Linktree-Seite, gezeichnet auf einem Canvas.
// Grundidee: viele weiche Striche, die auf schwingenden Kurven sitzen (nach einem Canvas-Beispiel, hier neu und schlanker geschrieben).
// Kein Mauseinfluss. Pausiert im Hintergrund-Tab, bei "Bewegung reduzieren" wird nur ein Standbild gezeichnet.
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BAND = 1 / 3; // Anteil der Fensterhöhe
  const CURVE_POINTS = 10;
  const BRUSHES = 420; // Striche insgesamt, bewusst deutlich weniger als im Beispiel (Handy)
  const BRUSH_WIDTH = 30;
  const DROPOFF = 0.07;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const wave = (t, time, offset) => Math.sin((t / time) * Math.PI + offset) * 0.5 + 0.5;

  // Punkt auf einer Bézierkurve (De Casteljau)
  const bezier = (p0, c0, c1, p1, t) => {
    const lerp = (a, b) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const a = lerp(p0, c0);
    const b = lerp(c0, c1);
    const c = lerp(c1, p1);
    return lerp(lerp(a, b), lerp(b, c));
  };

  class CurvePoint {
    constructor(x, y, z, cpLength) {
      this.x = x;
      this.y = y;
      this.z = z;
      this.cpLength = cpLength;
      this.cpYOffset = Math.random() * cpLength - cpLength;
      this.xTime = rnd(3000, 9000);
      this.xVar = Math.max(Math.random() * z * 270, 15);
      this.xMin = x - this.xVar / 2;
      this.xOff = Math.random() * Math.PI;
      this.yTime = rnd(3000, 9000);
      this.yVar = Math.max(Math.random() * z * 80, 15);
      this.yMin = y - this.yVar / 2;
      this.yOff = Math.random() * Math.PI;
    }

    cps() {
      return [
        { x: this.x - this.cpLength, y: this.y - this.cpYOffset },
        { x: this.x + this.cpLength, y: this.y + this.cpYOffset },
      ];
    }

    update(t) {
      this.x = this.xMin + wave(t, this.xTime, this.xOff) * this.xVar;
      this.y = this.yMin + wave(t, this.yTime, this.yOff) * this.yVar;
    }
  }

  class Brush {
    constructor(curve, z, fill, special) {
      this.curve = curve;
      this.z = z;
      this.fill = special ? "rgb(200, 200, 220)" : fill;
      this.special = special;
      this.alpha = z * Math.random() * 0.55 + 0.15;
      this.scaleYMod = 0.98 * Math.random();
      this.scaleXMod = 0.5 * Math.random() * (2 - this.scaleYMod * 2);
      this.alphaTime = rnd(1500, 7000);
      this.alphaVar = special ? 1 : Math.max(Math.random() * 0.7, this.alpha);
      this.alphaMin = special ? 0 : Math.max(this.alpha - this.alphaVar / 2, 0);
      this.alphaOff = Math.random() * Math.PI;
      this.zOff = curve.start.z - (z - curve.start.z);
      this.zTime = rnd(58000, 80000);
      this.t0 = -20000;
    }

    update(t) {
      const c = this.curve;
      this.alpha = Math.min(this.alphaMin + wave(t, this.alphaTime, this.alphaOff) * this.alphaVar, 1);
      this.z = ((t - this.t0) / this.zTime + this.zOff) * c.end.z;
      if (this.z > c.start.z) this.z *= this.z;
      if (this.z > c.end.z) {
        this.z = this.z - c.end.z + c.start.z;
        this.t0 = t; // Zeit neu beginnen, damit es nicht immer schneller wird
      }
    }

    draw(ctx, height) {
      const c = this.curve;
      if (this.z < c.start.z || this.z > c.end.z) return;
      const p = c.pointAtZ(this.z);
      let alpha = (0.5 + 0.5 * Math.min(this.z, 1)) * this.alpha * c.maxAlpha;
      if (this.z - c.start.z < DROPOFF) alpha *= (this.z - c.start.z) / DROPOFF;
      else if (c.end.z - this.z < DROPOFF) alpha *= (c.end.z - this.z) / DROPOFF;

      const k = this.special ? 1 : this.z;
      const sy = (this.special ? 0 : k * this.scaleYMod) + (this.special ? this.scaleYMod : 0) + 0.02;
      const sx = (this.special ? this.scaleXMod : k * this.scaleXMod) + 0.5;
      const w = (sx * BRUSH_WIDTH) / 2;
      const top = p.y - sy * height * 0.5;

      ctx.fillStyle = this.fill;
      ctx.globalAlpha = Math.max(alpha * 0.8, 0);
      ctx.beginPath();
      ctx.moveTo(p.x, top);
      ctx.quadraticCurveTo(p.x + w, top, p.x + w, p.y);
      ctx.quadraticCurveTo(p.x + w, p.y + sy * BRUSH_WIDTH, p.x, p.y + w);
      ctx.quadraticCurveTo(p.x - w, p.y + sy * BRUSH_WIDTH, p.x - w, p.y);
      ctx.quadraticCurveTo(p.x - w, top, p.x, top);
      ctx.fill();
    }
  }

  class Curve {
    constructor(start, end, count, maxAlpha, fill) {
      this.start = start;
      this.end = end;
      this.maxAlpha = maxAlpha;
      this.points = [new CurvePoint(start.x, start.y, start.z, 0)];
      for (let i = 0; i < CURVE_POINTS - 1; i++) {
        const mod = ((i + 1) / CURVE_POINTS) ** 2;
        const prev = this.points[i];
        let x = start.x + mod * (end.x - start.x);
        x += (Math.random() * 1.5 - 0.75) * (x - prev.x);
        let y = start.y + mod * (end.y - start.y);
        y += (1.2 - mod) * (Math.random() * 3.5 - 1.75) * (y - prev.y);
        const z = start.z + mod * (end.z - start.z);
        this.points.push(new CurvePoint(x, y, z, (Math.random() * 0.33 + 0.33) * (x - prev.x)));
      }
      this.points.push(new CurvePoint(end.x, end.y, end.z, 0));
      this.brushes = Array.from({ length: count }, (_, i) => {
        const z = (i / count) * (end.z - start.z) + start.z;
        return new Brush(this, z, fill, Math.random() < 0.01);
      });
    }

    pointAtZ(z) {
      const pts = this.points;
      if (z <= pts[0].z) return pts[0];
      if (z >= pts[pts.length - 1].z) return pts[pts.length - 1];
      let i = 0;
      while (i < pts.length && z > pts[i].z) i++;
      const a = pts[i - 1];
      const b = pts[i];
      return bezier(a, a.cps()[1], b.cps()[0], b, (z - a.z) / (b.z - a.z));
    }

    update(t) {
      this.points.forEach((p) => p.update(t));
      this.brushes.forEach((b) => b.update(t));
    }

    draw(ctx, height) {
      this.brushes.forEach((b) => b.draw(ctx, height));
    }
  }

  const canvas = document.createElement("canvas");
  canvas.className = "nordlicht";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  document.body.prepend(canvas);

  let curves = [];
  let w = 0;
  let h = 0;

  const build = () => {
    w = window.innerWidth;
    h = Math.round(window.innerHeight * BAND);
    canvas.width = w;
    canvas.height = h;
    ctx.globalCompositeOperation = "lighter";

    const grad = ctx.createLinearGradient(w * 0.5, h, w * 0.35, 0);
    grad.addColorStop(0.4, "rgb(40, 150, 90)");
    grad.addColorStop(0.6, "rgba(100, 100, 130, .5)");
    const grad2 = ctx.createLinearGradient(w * 0.5, h * 0.5, w * 0.3, 0);
    grad2.addColorStop(0.35, "rgb(40, 150, 160)");
    grad2.addColorStop(0.7, "rgba(50, 70, 110, .7)");

    const pt = (x, y, z) => ({ x: w * x, y: h * y, z });
    curves = [
      new Curve(pt(0.0, 0.95, 0.01), pt(1.0, 0.8, 0.8), BRUSHES * 0.3, 0.4, "rgb(60, 160, 125)"),
      new Curve(pt(0.0, 0.9, 0.05), pt(0.95, 0.4, 1), BRUSHES * 0.4, 0.8, grad),
      new Curve(pt(0.1, 0.7, 0.33), pt(0.8, 0.05, 1.1), BRUSHES * 0.6, 1, grad2),
    ];
  };

  const frame = (t) => {
    ctx.clearRect(0, 0, w, h);
    curves.forEach((c) => {
      c.update(t);
      c.draw(ctx, h);
    });
  };

  build();

  if (reduceMotion) {
    frame(30000); // ein Standbild
    return;
  }

  let running = true;
  const loop = (t) => {
    if (running) frame(t + 20000); // Vorlauf, damit es gleich gefüllt aussieht
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  document.addEventListener("visibilitychange", () => (running = !document.hidden));

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 200);
  });
})();
