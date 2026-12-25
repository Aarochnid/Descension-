// ===== Engravings: how the story is illustrated =====
// A picture is painted in soft light and shadow first and is then cut into fine lines, as in an old printed Inferno: a line grows wider where the
// picture is light and vanishes in the dark, and it bends around whatever is lit. Colour survives only in the lines. Painting such a picture takes far
// longer than a frame may last. So a painter only writes down its strokes, they are drawn a few per frame, and the cutting goes on row by row: the
// game never waits, and the first picture of a scene appears the way an engraving is made.
const cutRes = () => Math.min(3, RS);
const CUT_WOB = Float32Array.from({ length: 512 }, (_, i) => 0.036 * Math.sin(i * Math.PI / 256));   // the hand is not a machine
const cutCanvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };

// Takes the place of a drawing context and keeps a list of all that is asked of it: [what, with what] or, for a property, [what, value, 1].
const PEN_SET = ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "miterLimit", "globalAlpha", "globalCompositeOperation", "font", "textAlign", "textBaseline", "filter", "imageSmoothingEnabled", "imageSmoothingQuality"];
const PEN_DRAW = new Set(["fill", "stroke", "fillRect", "strokeRect", "clearRect", "drawImage", "fillText", "strokeText"]);
class Pen {
  constructor(c) { this.real = c; this.canvas = c.canvas; this.list = []; this.kept = []; this.now = {}; for (const k of PEN_SET) this.now[k] = c[k]; }
  save() { this.kept.push({ ...this.now }); this.list.push(["save", []]); }
  restore() { if (this.kept.length) { this.now = this.kept.pop(); this.list.push(["restore", []]); } }
  measureText(t) { const c = this.real, f = c.font; c.font = this.now.font; const m = c.measureText(t); c.font = f; return m; }
}
for (const k of ["createLinearGradient", "createRadialGradient", "createPattern"]) Pen.prototype[k] = function (...a) { return this.real[k](...a); };
for (const k of ["translate", "scale", "rotate", "transform", "beginPath", "closePath", "moveTo", "lineTo", "bezierCurveTo", "quadraticCurveTo", "arc", "arcTo", "ellipse", "rect", "roundRect", "clip", "setLineDash", ...PEN_DRAW]) Pen.prototype[k] = function (...a) { this.list.push([k, a]); };
for (const k of PEN_SET) Object.defineProperty(Pen.prototype, k, { get() { return this.now[k]; }, set(v) { this.now[k] = v; this.list.push([k, v, 1]); } });

function cutNew(w, h, paint, o = {}) {   // w x h in units; paint: a painter, or a list of them; o: fine = distance of the lines, bend = how far light bends them, lo = where black begins, gain
  const k = cutRes(), src = cutCanvas(w * k, h * k), c = src.getContext("2d", { willReadFrequently: true }), out = cutCanvas(w * k, h * k);
  c.scale(k, k); return { w, h, k, pw: src.width, ph: src.height, src, c, o, out, g: out.getContext("2d"), todo: [].concat(paint), rec: null, at: 0, y: 0, D: 0 };   // D: 0 being painted, 1 being cut, 2 finished
}
function cutPaint(e, until = Infinity) {   // the next painter, or as many of its strokes as can be drawn until then
  const c = e.c; if (!e.rec) { const q = new Pen(c); q.save(); e.todo.shift()(q); q.restore(); e.rec = q.list; e.at = 0; }
  for (let n = 0; e.at < e.rec.length;) {
    if (n >= 6 && until < Infinity) { n = 0; c.getImageData(0, 0, 1, 1); if (performance.now() > until) return; }   // asking for a point makes the browser draw now, and not everything at once at the end
    const [k, a, set] = e.rec[e.at++]; if (set) c[k] = a; else { c[k](...a); if (PEN_DRAW.has(k)) n++; }
  }
  e.rec = null;
}
function cutMeasure(e) {   // the broad forms, without detail: they bend the lines
  const { k, src, pw, ph, o } = e, m = 26 * k, sw = Math.max(2, Math.ceil(pw / m) + 1), sh = Math.max(2, Math.ceil(ph / m) + 1), t = cutCanvas(sw, sh), tg = t.getContext("2d", { willReadFrequently: true });
  tg.fillStyle = "#000"; tg.fillRect(0, 0, sw, sh); tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = "high"; tg.drawImage(src, 0, 0, pw, ph, 0, 0, pw / m, ph / m);
  const S = tg.getImageData(0, 0, sw, sh).data, B = new Float32Array(sw * sh); for (let i = 0; i < B.length; i++) B[i] = (S[i * 4] * 0.35 + S[i * 4 + 1] * 0.5 + S[i * 4 + 2] * 0.15) / 255;
  const X0 = new Int32Array(pw), KX = new Float32Array(pw); for (let x = 0; x < pw; x++) { const f = Math.min(sw - 1.001, Math.max(0, x / m - 0.5)); X0[x] = f | 0; KX[x] = f - X0[x]; }
  Object.assign(e, { m, sw, sh, B, X0, KX, D: 1, P: Math.max(2.6, (o.fine || 1.75) * k), bend: (o.bend == null ? 15 : o.bend) * k, slope: o.slope == null ? 0.12 : o.slope, lo: o.lo == null ? 0.05 : o.lo, gain: o.gain || 1.2 });
}
const cutDone = e => e.D === 2;
function cutAll(e) { while (e.todo.length || e.rec) cutPaint(e); cutRows(e, e.ph); return e; }
function cutRows(e, n) {
  if (e.D === 2 || e.todo.length || e.rec) return; if (!e.D) cutMeasure(e);
  const { pw, m, sw, sh, B, X0, KX, P, bend, slope, lo, gain, k } = e, y0 = e.y, y1 = Math.min(e.ph, y0 + n), D = e.c.getImageData(0, y0, pw, y1 - y0), a = D.data, row = new Float32Array(sw), iP = 1 / P, iC = 1 / (P * 1.25), wk = 3.67 / k, hP = P * 0.5;
  for (let y = y0, j = 0; y < y1; y++) {
    const fy = Math.min(sh - 1.001, Math.max(0, y / m - 0.5)), r0 = fy | 0, ky = fy - r0; for (let i = 0; i < sw; i++) row[i] = B[r0 * sw + i] * (1 - ky) + B[(r0 + 1) * sw + i] * ky;
    for (let x = 0; x < pw; x++, j += 4) {
      if (a[j + 3] === 0) continue;
      const r = a[j], q = a[j + 1], b = a[j + 2], mx = r > q ? (r > b ? r : b) : q > b ? q : b; if (mx < 5) continue;
      const L = (mx * 0.55 + (r * 0.3 + q * 0.59 + b * 0.11) * 0.45) * 0.00392157, i = X0[x], f = (row[i] + (row[i + 1] - row[i]) * KX[x]) * bend;
      const u = (y + slope * x - f) * iP + 4096, l = u | 0, wide = (L - lo) * gain + CUT_WOB[(x * wk + l * 195) & 511]; let d = u - l - 0.5; if (d < 0) d = -d;
      let v = (wide - d * 2) * hP + 0.5; v = v < 0 ? 0 : v > 1 ? 1 : v; if (wide < 0.09) v = wide > 0 ? v * wide * 11.1 : 0;
      if (L < 0.42 && v > 0) { const z = (x * 0.8 - y * 0.6 + f) * iC + 4096; let c = z - (z | 0) - 0.5; if (c < 0) c = -c; c = 0.45 + c * 1.6 + L * 0.9; if (c < 1) v *= c; }   // a second cut across the shadows
      const g1 = 255 / mx, hi = g1 * (0.5 + L * 0.8), t = 0.2 + ((hi < g1 ? hi : g1) - 0.2) * v;
      a[j] = r * t; a[j + 1] = q * t; a[j + 2] = b * t;
    }
  }
  e.g.putImageData(D, 0, y0); e.y = y1; if (y1 >= e.ph) { e.D = 2; e.src = e.c = e.B = null; }
}
function cutSome(e, ms = 7) {   // as much as fits into a part of a frame; the whole takes at least half a second
  const t0 = performance.now(); if (e.todo.length || e.rec) { cutPaint(e, t0 + ms); return; } if (!e.D) { cutMeasure(e); return; }
  const stop = Math.min(e.ph, e.y + Math.ceil(e.ph / 30)); while (e.D < 2 && e.y < stop && performance.now() - t0 < ms) cutRows(e, 8);
}

// A figure of the game painted again for a close look: res = pixels per unit. The pictures the game itself uses are left alone.
function bigFigure(make, res) {
  const was = SR, kept = {}; for (const k in SC) { kept[k] = SC[k]; delete SC[k]; }
  SR = res; try { return make(); } finally { SR = was; for (const k in SC) delete SC[k]; Object.assign(SC, kept); }
}
// The same figure in an engraving: h units tall, its feet at (x, y), f = facing. o: l = side the light comes from (1 right), lit = its colour, r = turned by, rim, dim, a
function cutFigure(c, make, x, y, f, h, o = {}) {
  const s = bigFigure(make, o.res || 6); if (!s.w) return 0;
  const k = h / (o.of || s.h), w = s.w * k, hh = s.h * k, q = cutRes(), t = cutCanvas(w * q, hh * q), g = t.getContext("2d"), side = (o.l || 1) * f;
  g.scale(q, q); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(s.cv, 0, 0, w, hh); g.globalCompositeOperation = "source-atop";
  const lx = side > 0 ? w * 0.86 : w * 0.14, R0 = Math.max(w, hh), v = g.createRadialGradient(lx, hh * 0.1, R0 * 0.05, lx, hh * 0.25, R0 * 1.05), L = o.lit || "#ffeacc", d = o.dim == null ? 0.8 : o.dim;
  v.addColorStop(0, L + "a0"); v.addColorStop(0.3, L + "30"); v.addColorStop(0.6, "rgba(0,0,0," + d * 0.42 + ")"); v.addColorStop(1, "rgba(0,0,0," + d + ")"); g.fillStyle = v; g.fillRect(0, 0, w, hh);
  c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.scale(f, 1); c.globalAlpha = o.a == null ? 1 : o.a; c.imageSmoothingEnabled = true;
  if (o.rim) { const cv = sRim(s, o.rim), z = s.rt / (o.res || 6) * k; c.save(); c.globalAlpha *= 0.85; c.drawImage(cv, -w / 2 - z * 2, -hh - z * 2, w + z * 4, hh + z * 4); c.restore(); }
  c.drawImage(t, -w / 2, -hh, w, hh); c.restore(); return k;
}
const DANTE = (pose = "idle", fr = 0, v = "") => () => dtSprite(pose, fr, v, 0, 1);
