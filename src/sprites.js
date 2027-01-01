// Procedural pixel-art sprite cache, hit-flash masks, weapons, enemies, bosses, props & projectiles
const SC = {};              // every painted figure, by key
const rc = (c, o, x, y, w, h) => { c.fillStyle = o; c.fillRect(x, y, w, h); };
function ln(c, a, b, d, e, w, o) {
  c.strokeStyle = o; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke();
}
function pg(c, o, ...v) {
  c.fillStyle = o; c.beginPath(); c.moveTo(v[0], v[1]);
  for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
  c.fill();
}
function leg(c, x, y, L, t, w, o) {
  const fx = x + Math.sin(t) * L, fy = Math.min(62, y + Math.cos(t) * L);
  ln(c, x, y, fx, fy, w, o); rc(c, o, fx - 1, fy - 2, w + 1, 2);
}

// ---------- one cache for every figure ----------
// A figure is painted once per pose at the resolution of the screen, its soft edge snapped to hard pixels and given a dark outline, then cut
// down to the part it fills and kept. The white copy shown when it is struck, and the edges lit by a fire, are made the first time they are needed.
let SR = 2;                 // sprite pixels per unit (picture.js sets it with the canvas)
const SCRATCH = {};         // the canvases figures are painted on, one per size
const LOOK = { hi: 1.45, lo: 0.6, out: [10, 4, 6], white: "rgba(255,240,220,0.85)" };   // brightness of lit and shaded edges, colour of the outline

// Works on the occupied box only, so a new pose is ready within a frame. Returns the pixels and the box, or null for an empty picture.
function crispPass(c, w, h, look = LOOK, t = 1) {
  const { hi, lo, out: [r, g, b] } = look, d = c.getImageData(0, 0, w, h), a = d.data, o = new Uint8Array(w * h);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0, i = 0, j = 3; y < h; y++) for (let x = 0; x < w; x++, i++, j += 4) {
    const v = a[j];
    if (v === 0) continue;
    if (v > 110) {
      o[i] = 1; a[j] = 255;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    } else a[j] = 0;
  }
  if (x1 < 0) return null;
  const gone = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : !o[y * w + x];
  for (let y = y0; y <= y1; y++) for (let x = x0, i = y * w + x0; x <= x1; x++, i++) {
    if (!o[i]) continue;
    let q = 1;
    for (let k = 1; k <= t && q === 1; k++) if (gone(x, y - k) || gone(x - k, y)) q = hi;
    for (let k = 1; k <= t && q === 1; k++) if (gone(x, y + k) || gone(x + k, y)) q = lo;
    if (q !== 1) { const j = i * 4; a[j] = Math.min(255, a[j] * q); a[j + 1] = Math.min(255, a[j + 1] * q); a[j + 2] = Math.min(255, a[j + 2] * q); }
  }
  for (let k = 1; k <= t; k++) {   // the outline, one pixel at a time
    x0 = Math.max(0, x0 - 1); x1 = Math.min(w - 1, x1 + 1); y0 = Math.max(0, y0 - 1); y1 = Math.min(h - 1, y1 + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * w + x0; x <= x1; x++, i++) {
      if (o[i]) continue;
      const near = v => v && v <= k;
      if ((x > 0 && near(o[i - 1])) || (x < w - 1 && near(o[i + 1])) || (y > 0 && near(o[i - w])) || (y < h - 1 && near(o[i + w]))) { o[i] = k + 1; const j = i * 4; a[j] = r; a[j + 1] = g; a[j + 2] = b; a[j + 3] = 255; }
    }
  }
  return { d, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// k: cache key; w x h: the painting area in units; ax, ay: where the painter's origin sits in it.
function mkSprite(k, w, h, ax, ay, paint, look = LOOK, cap = "round") {
  let s = SC[k];
  if (s) return s;
  const pw = w * SR, ph = h * SR, sk = pw + "x" + ph;
  const c = SCRATCH[sk] || (SCRATCH[sk] = document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  const big = c.canvas || (c.canvas = {});
  big.width = pw; big.height = ph;   // also resets every drawing state the last painter left behind
  c.lineCap = cap; c.lineJoin = cap === "round" ? "round" : "miter";
  c.scale(SR, SR); c.translate(ax, ay);
  const at = paint(c) || [32, 34];
  c.setTransform(1, 0, 0, 1, 0, 0);
  const q = crispPass(c, pw, ph, look, Math.max(1, SR >> 1)), cv = document.createElement("canvas");
  if (q) { cv.width = q.w; cv.height = q.h; cv.getContext("2d").putImageData(q.d, -q.x, -q.y, q.x, q.y, q.w, q.h); }
  s = SC[k] = q ? { cv, bx: q.x / SR, by: q.y / SR, w: q.w / SR, h: q.h / SR } : { cv, bx: 0, by: 0, w: 0, h: 0 };
  s.W = w; s.H = h; s.look = look; s.hx = at[0]; s.hy = at[1];
  return s;
}
function sCopy(s, fn) { const cv = document.createElement("canvas"); cv.width = s.cv.width; cv.height = s.cv.height; const g = cv.getContext("2d"); g.drawImage(s.cv, 0, 0); fn(g, cv.width, cv.height); return cv; }
const sWhite = s => s.fl || (s.fl = sCopy(s, (g, w, h) => { g.globalCompositeOperation = "source-atop"; g.fillStyle = s.look.white; g.fillRect(0, 0, w, h); }));
// The edge that faces a light: side 1 = the front of the figure, -1 = its back.
function sEdge(s, side, pal) {
  const k = "e" + pal + side;
  return s[k] || (s[k] = sCopy(s, (g, w, h) => {
    g.globalCompositeOperation = "destination-out"; g.drawImage(s.cv, -side * SR * 1.5, SR * 0.9);
    g.globalCompositeOperation = "source-in"; g.fillStyle = LIGHT_C[pal]; g.fillRect(0, 0, w, h);
  }));
}
// The figure's outline in one colour, a little wider than the figure: drawn behind it, it keeps Dante clear of any background.
function sRim(s, col) {
  const k = "r" + col;
  if (s[k]) return s[k];
  const t = s.rt = Math.max(1, Math.round(SR * 0.75)), cv = document.createElement("canvas"), g = cv.getContext("2d");
  cv.width = s.cv.width + 2 * t; cv.height = s.cv.height + 2 * t;
  for (let i = 0; i < 8; i++) g.drawImage(s.cv, t + Math.round(Math.cos(i * Math.PI / 4) * t), t + Math.round(Math.sin(i * Math.PI / 4) * t));
  g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height);
  return s[k] = cv;
}
function blitRim(g, s, ox, oy, col, a) { if (!s.w) return; const cv = sRim(s, col), t = s.rt / SR, al = g.globalAlpha; g.globalAlpha = al * a; g.drawImage(cv, ox + s.bx - t, oy + s.by - t, s.w + 2 * t, s.h + 2 * t); g.globalAlpha = al; }
// The whole painting area again, two pixels to a unit (for figures that are cut to pieces).
function sFull(s) { const cv = document.createElement("canvas"); cv.width = s.W * 2; cv.height = s.H * 2; const g = cv.getContext("2d"); if (s.w) g.drawImage(s.cv, s.bx * 2, s.by * 2, s.w * 2, s.h * 2); return cv; }

const LIGHT_C = { fire: "#ffb066", soul: "#cba6ff", ice: "#b4e6ff", gold: "#ffe08a", blood: "#ff7a66", venom: "#c8ff7a", white: "#fff4e0" };
let LITE = null;   // the light falling on the figure being drawn: { a: strength, side, pal }

// Draws a figure so that the corner of its painting area lands on (ox, oy), k times its size.
function blit(g, s, ox, oy, flash = 0, k = 1) {
  if (!s.w) return;
  const x = ox + s.bx * k, y = oy + s.by * k, w = s.w * k, h = s.h * k;
  g.drawImage(flash ? sWhite(s) : s.cv, x, y, w, h);
  if (LITE && LITE.a > 0.05 && !flash && g === X) {
    const al = g.globalAlpha, op = g.globalCompositeOperation;
    g.globalAlpha = al * Math.min(1, LITE.a); g.globalCompositeOperation = "lighter"; g.drawImage(sEdge(s, LITE.side, LITE.pal), x, y, w, h);
    g.globalAlpha = al; g.globalCompositeOperation = op;
  }
}

function spr(k, fn) { return SC[k] || mkSprite(k, 64, 64, 0, 0, fn, LOOK, "butt"); }

function ds(s, x, y, f, k = 1, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  blit(X, s, -32, -62, flash);
  X.restore();
}

function pz(m, t) {
  const s = Math.sin(t * 6.283), a = Math.abs(s);
  if (m === "dash") return { lean: 9, bob: 3, f: -1.1, b: -0.5 };
  if (m === "atk") return { lean: 5.5 + s * 1.5, bob: 1 + a * 0.8, f: 0.7 + s * 0.25, b: -0.7 - s * 0.2 };
  if (m === "hurt") return { lean: -5, bob: -1, f: -0.4, b: 0.4 };
  const w = m === "walk" ? 0.55 : m === "run" ? 1 : 0;
  return {
    lean: m === "run" ? 4 : m === "walk" ? 1 : s * 0.45,
    bob: m === "idle" ? s * 1.2 : -a * (m === "run" ? 3 : 1.5),
    f: s * (m === "idle" ? 0.12 : w),
    b: -s * (m === "idle" ? 0.12 : w)
  };
}

// Common enemies: imps, brutes and wraiths, 4 variants each (see EVT), drawn facing right in a 64-unit box, feet at y 62.
// Poses: idle, walk, wu (wind-up), atk, hurt; t = animation frame 0..7. b = elite (gold crown, darker blood).
const FOE_P = {
  imp: [
    { b: "#9c2a22", d: "#5e1414", l: "#d4573e", a: "#3a0e10", g: "#ffd24a", h: "#e8d6b0", w: "#4a1012" }, // Feral Imp
    { b: "#5d3a3a", d: "#33201f", l: "#8a645c", a: "#9aa0aa", g: "#9ff0ff", h: "#cfc6b2", w: "#2c1a1a" }, // Armored Skitterer
    { b: "#7a2440", d: "#45122a", l: "#b8466c", a: "#2a0c18", g: "#ff6be0", h: "#e6c9d8", w: "#3a0c22" }, // Pouncing Imp
    { b: "#4a1d14", d: "#2a0e0a", l: "#7a3420", a: "#ff7a1a", g: "#ffd36a", h: "#d8b88a", w: "#2a0c08" }  // Ember Spitter
  ],
  brute: [
    { b: "#6b3020", d: "#3e1810", l: "#9a4a30", a: "#3a2a1c", g: "#ff4a32", h: "#e2d2b0", m: "#8d939c" }, // Hulking Brute
    { b: "#4e2a2c", d: "#2c1517", l: "#74403f", a: "#6e7580", g: "#ffcb62", h: "#d6c8a6", m: "#a9b0b9" }, // Ironclad Brute
    { b: "#7a2418", d: "#46100a", l: "#b03a26", a: "#2a1a14", g: "#ff2a1a", h: "#eadcc0", m: "#7a7f86" }, // Berserker
    { b: "#3e2a3c", d: "#221520", l: "#604660", a: "#c9a227", g: "#f16b9d", h: "#e0d0b8", m: "#8d939c" }  // Mace Warden
  ],
  wraith: [
    { b: "#454c62", d: "#262a3a", l: "#6d7690", a: "#9ba6bf", g: "#ff4a3e", h: "#e4ddd0" }, // Reaping Wraith
    { b: "#3d6070", d: "#1f3442", l: "#7fb4c6", a: "#d8f6ff", g: "#8be6f0", h: "#e8f4f6" }, // Rime Shade
    { b: "#4e3a64", d: "#2a1d3a", l: "#7a5c98", a: "#c09ad8", g: "#f16bff", h: "#e6dcef" }, // Phase Stalker
    { b: "#3a3030", d: "#1e1818", l: "#5e4a44", a: "#d4b05a", g: "#ffcf5a", h: "#e8dcc4" }  // Cursed Cantor
  ]
};

// How a common foe holds itself. arm: 0 at rest, 1 raised, 2 struck, 3 thrown back; ab: on its way from one of these to another.
//   wu 0..4 raises the arm, 5 trembles with it · atk 0..5 brings it down and beyond · fol 0..3 lets the weight run out · dead: thrown back, the weapon gone
const blend = (a, b, k) => Array.isArray(a) ? a.map((v, i) => blend(v, b[i], k)) : a + (b - a) * k;
const foeArm = (q, ...P) => q.ab ? blend(P[q.ab[0]], P[q.ab[1]], q.ab[2]) : P[q.arm];
function foePose(m, t) {
  const ph = t / 8 * Math.PI * 2, s = Math.sin(ph);
  if (m === "walk") return { br: -Math.abs(s), st: s, cr: 0.15, arm: 0, lean: 1.5, sw: s };
  if (m === "wu") { const k = [0.18, 0.5, 0.82, 1, 1.05][Math.min(4, t)]; return { br: 0, st: -0.2 * k, cr: 0.9 * k, arm: k > 0.6 ? 1 : 0, ab: [0, 1, k], lean: -3 * k, sw: -0.6 * k, tr: t > 4 ? 0.6 : 0 }; }
  if (m === "atk") { const k = [0.22, 0.72, 1.02, 1.14, 1.08, 1][Math.min(5, t)]; return { br: 0, st: blend(-0.2, 0.7, k), cr: blend(0.9, 0.25, k), arm: 2, ab: [1, 2, k], lean: blend(-3, 6, k), sw: blend(-0.6, 0.8, k), trail: t > 0 && t < 5 }; }
  if (m === "fol") { const k = [0.12, 0.4, 0.72, 0.94][Math.min(3, t)]; return { br: 0, st: 0.7 * (1 - k), cr: 0.25 * (1 - k), arm: 0, ab: [2, 0, k], lean: 6 * (1 - k), sw: 0.8 * (1 - k) }; }
  if (m === "hurt" || m === "dead") return { br: 0, st: -0.4, cr: 0.5, arm: 3, lean: -5, sw: -0.4, bare: m === "dead" };
  return { br: s, st: 0, cr: 0, arm: 0, lean: 0, sw: s * 0.35 };
}

function fLimb(c, w, col, ...v) { // a rounded limb through several points
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.moveTo(v[0], v[1]);
  for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
  c.stroke(); c.lineCap = "butt"; c.lineJoin = "miter";
}
function fe(c, col, x, y, rx, ry, r = 0) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, 7); c.fill(); }

function foeCrown(c, x, y, s = 1) { // elite mark
  pg(c, "#c9a227", x - 5 * s, y, x + 5 * s, y, x + 5 * s, y - 2 * s, x + 3 * s, y - 5 * s, x + 1.5 * s, y - 2 * s, x, y - 6 * s, x - 1.5 * s, y - 2 * s, x - 3 * s, y - 5 * s, x - 5 * s, y - 2 * s);
  rc(c, "#ff3a3a", x - 0.5, y - 2 * s, 1.2, 1.2);
}

function foeImp(c, P, q, v, el) {
  const cr = q.cr + (v === 2 ? 0.45 : 0), tr = q.tr || 0;
  const hip = 50 + cr * 3 - q.br * 0.4, cx = 29 + q.lean * 0.6 + tr;
  const shx = cx + 4 + q.lean * 0.5, shy = hip - 11 + cr * 2;
  const hx = shx + 5 + q.lean * 0.3, hy = shy - 4 + (q.arm === 1 ? 1 : 0);
  // tail with an arrowhead
  const tw = q.sw, tx = cx - 17, ty = hip - 8 + tw * 3;
  fLimb(c, 2, P.d, cx - 4, hip - 1, cx - 11, hip + 5 + tw, cx - 15, hip + 1 + tw * 2, tx, ty);
  pg(c, P.d, tx - 1, ty + 2, tx - 3, ty - 3, tx + 2, ty - 1);
  // bat wings behind the shoulder
  const wf = q.arm === 2 ? -1 : q.br;
  for (const [ox, col] of [[-1, P.w], [2, P.d]]) {
    const wx = shx - 2 + ox, wy = shy + 1;
    pg(c, col, wx, wy, wx - 6, wy - 9 - wf * 2, wx - 13, wy - 8 - wf * 2, wx - 10, wy - 4 - wf, wx - 14, wy - 1 - wf, wx - 9, wy + 1, wx - 10, wy + 4, wx - 3, wy + 4);
    fLimb(c, 0.9, P.l, wx, wy, wx - 6, wy - 9 - wf * 2, wx - 13, wy - 8 - wf * 2);
  }
  // digitigrade legs
  const leg = (x0, s, col, w) => {
    const k = [x0 + 4 + s * 3, hip + 5], a = [x0 - 1 + s * 4, hip + 9 - cr], t2 = [x0 + 3 + s * 5, 62];
    fLimb(c, w, col, x0, hip, k[0], k[1], a[0], a[1], t2[0], t2[1]);
    pg(c, P.h, t2[0] + 1, 62, t2[0] + 4, 62, t2[0] + 1, 60.5);
  };
  leg(cx - 2, -q.st, P.d, 2.6);
  // hunched torso
  pg(c, P.b, cx - 5, hip + 1, cx + 3, hip + 2, shx + 4, shy + 4, shx + 1, shy - 2, cx - 4, shy, cx - 7, shy + 5);
  pg(c, P.l, shx + 4, shy + 4, shx + 1, shy + 1, cx + 1, hip - 2, cx + 3, hip + 2); // lit belly
  pg(c, P.d, cx - 7, shy + 5, cx - 4, shy, cx - 2, shy + 2, cx - 4, hip); // shaded back
  for (let i = 0; i < 3; i++) rc(c, P.d, cx - 5 + i * 2.6, shy - 0.5 + i * 0.5, 1.4, 1.4); // spine nubs
  // back arm
  fLimb(c, 1.8, P.d, shx - 1, shy + 1, shx - 3, shy + 7, shx, shy + 10);
  leg(cx + 1, q.st, P.b, 2.8);
  // head: big skull, long ears swept back, horns
  pg(c, P.d, hx - 3, hy - 2, hx - 13, hy - 6 + q.br * 0.5, hx - 4, hy + 1.5);
  fe(c, P.b, hx, hy, 5.6, 4.6);
  fe(c, P.l, hx + 1.4, hy - 1.2, 3.6, 2.6);
  pg(c, P.b, hx - 2, hy + 1, hx + 6.5, hy + 1.5, hx + 5, hy + 5, hx - 1, hy + 4.5); // jaw
  fLimb(c, 1.6, P.h, hx - 1, hy - 4, hx - 1, hy - 8, hx - 4, hy - 11);
  fLimb(c, 1.6, P.h, hx + 2, hy - 4, hx + 3, hy - 8, hx + 1, hy - 11);
  // grin and eyes
  fLimb(c, 1, "#1a0608", hx, hy + 2.4, hx + 3, hy + 3.4, hx + 6.4, hy + 2);
  for (let i = 0; i < 3; i++) pg(c, "#f2e6cc", hx + 1 + i * 1.8, hy + 2.6, hx + 2.2 + i * 1.8, hy + 2.6, hx + 1.6 + i * 1.8, hy + 4);
  pg(c, "#1a0608", hx + 1, hy - 1.6, hx + 5, hy - 2.2, hx + 4.4, hy, hx + 1.2, hy);
  rc(c, P.g, hx + 2.4, hy - 1.4, 1.4, 1.2); rc(c, P.g, hx + 4.2, hy - 1.6, 0.9, 1.1);
  // variant details
  if (v === 1) { // bone carapace over the back and a brow plate
    for (let i = 0; i < 3; i++) pg(c, P.a, cx - 8 + i * 3.5, shy + 6 - i * 2.4, cx - 4 + i * 3.5, shy + 2 - i * 3, cx - 1 + i * 3.5, shy + 5 - i * 2.6, cx - 4 + i * 3.5, shy + 8 - i * 2.4);
    pg(c, P.a, hx - 4, hy - 3, hx + 4, hy - 4.5, hx + 6, hy - 2.2, hx - 2, hy - 1.2);
  }
  if (v === 2) { pg(c, P.w, hx - 4, hy - 4, hx - 9, hy - 11, hx - 6, hy - 3); pg(c, P.w, cx - 6, shy + 1, cx - 10, shy - 5, cx - 4, shy - 1); }
  if (v === 3) { // lava cracks and a flame crest
    fLimb(c, 0.9, P.a, cx - 3, hip - 1, cx - 1, hip - 5, cx + 1, hip - 6, shx, shy + 2);
    fLimb(c, 0.9, P.a, hx - 2, hy + 1, hx - 4, hy - 1);
    rc(c, P.a, hx + 1.5, hy + 2.8, 4, 1.1);
    const fk = q.br * 1.5;
    pg(c, P.a, hx - 3, hy - 4, hx + 3, hy - 4, hx + 1, hy - 10 - fk, hx - 0.5, hy - 7, hx - 2, hy - 9 + fk);
    pg(c, P.g, hx - 1.5, hy - 4, hx + 1.5, hy - 4, hx + 0.4, hy - 7 - fk);
  }
  // front arm with claws
  const A = foeArm(q, [[shx + 3, shy + 6], [shx + 6, shy + 10], 0.9], [[shx - 1, shy - 6], [shx + 3, shy - 13], -1.4], [[shx + 7, shy + 2], [shx + 15, shy + 3], 0.1], [[shx - 3, shy + 5], [shx - 6, shy + 1], 2.8]);
  fLimb(c, 2.1, P.b, shx + 1, shy + 1, A[0][0], A[0][1], A[1][0], A[1][1]);
  for (let i = -1; i <= 1; i++) { const a = A[2] + i * 0.45, L = v === 2 ? 5 : 4; fLimb(c, 0.9, P.h, A[1][0], A[1][1], A[1][0] + Math.cos(a) * L, A[1][1] + Math.sin(a) * L); }
  if (q.trail) { c.globalAlpha = 0.9; fLimb(c, 1, P.g, shx + 6, shy - 6, shx + 15, shy - 1, shx + 17, shy + 8); c.globalAlpha = 1; } // claw swipe trail
  if (el) foeCrown(c, hx, hy - 5, 0.9);
}

function foeBruteWeapon(c, P, v, x, y, a) {
  const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
  fLimb(c, 2, "#3a2418", x - ca * 3, y - sa * 3, x + ca * 7, y + sa * 7); // haft
  if (v === 3) { // spiked mace
    const mx = x + ca * 12, my = y + sa * 12;
    fLimb(c, 1.6, "#3a2418", x, y, mx, my);
    for (let i = 0; i < 8; i++) { const b = i * 0.785; pg(c, "#d6d9de", mx + Math.cos(b) * 3.5, my + Math.sin(b) * 3.5, mx + Math.cos(b - 0.3) * 6.5, my + Math.sin(b - 0.3) * 6.5, mx + Math.cos(b + 0.3) * 3.5, my + Math.sin(b + 0.3) * 3.5); }
    fe(c, P.m, mx, my, 4.4, 4.4); fe(c, "#c8ccd2", mx - 1, my - 1, 1.6, 1.6);
    rc(c, P.a, x + ca * 7 - 1, y + sa * 7 - 1, 2.4, 2.4);
    return;
  }
  // cleaver (Berserker's is jagged and bloodied)
  const b0x = x + ca * 6, b0y = y + sa * 6, L = 13, W = v === 2 ? 7 : 6;
  const p1 = [b0x + px * 1, b0y + py * 1], p2 = [b0x + ca * L + px * 1, b0y + sa * L + py * 1], p3 = [b0x + ca * (L + 1) + px * W, b0y + sa * (L + 1) + py * W], p4 = [b0x + px * W, b0y + py * W];
  pg(c, P.m, ...p1, ...p2, ...p3, ...p4);
  pg(c, "#d6dae0", ...p3, ...p4, p4[0] - px * 1.4, p4[1] - py * 1.4, p3[0] - px * 1.4, p3[1] - py * 1.4); // edge shine
  if (v === 2) { for (let i = 1; i < 4; i++) { const ex = b0x + ca * i * 3.3 + px * W, ey = b0y + sa * i * 3.3 + py * W; pg(c, "#0000", ex, ey); rc(c, "#7a1010", ex - 1, ey - 1, 2, 2); } }
  rc(c, "#1a1010", b0x + ca * 3 + px * 2.5, b0y + sa * 3 + py * 2.5, 1.5, 1.5); // rivet hole
}

function foeBrute(c, P, q, v, el) {
  const cr = q.cr, tr = q.tr || 0;
  const cx = 29 + q.lean * 0.5 + tr, hip = 45 + cr * 3 - q.br * 0.5;
  const shx = cx + 4 + q.lean * 0.7, shy = hip - 16 + cr * 3;
  const hx = shx + 10 + q.lean * 0.4, hy = shy + 1;
  // thick legs with hooves
  const leg = (x0, s, col) => {
    const k = [x0 + 2 + s * 3, hip + 8], f = [x0 - 1 + s * 5, 60];
    fLimb(c, 6, col, x0, hip, k[0], k[1], f[0], f[1]);
    pg(c, "#1a1010", f[0] - 3, 62, f[0] + 4, 62, f[0] + 3, 59, f[0] - 2, 59);
  };
  leg(cx - 3, -q.st, P.d);
  // back arm
  fLimb(c, 5, P.d, shx - 3, shy + 2, shx - 5, shy + 11, shx - 2, shy + 17);
  rc(c, P.d, shx - 5, shy + 16, 5, 4);
  // huge hunched body
  pg(c, P.b, cx - 9, hip + 1, cx + 7, hip + 2, shx + 9, shy + 8, shx + 8, shy - 3, shx + 1, shy - 9, cx - 5, shy - 10, cx - 12, shy - 3, cx - 12, shy + 8);
  pg(c, P.l, shx + 9, shy + 8, shx + 8, shy - 3, shx + 3, shy - 6, shx + 2, shy + 4, cx + 6, hip - 2, cx + 7, hip + 2); // lit chest
  pg(c, P.l, shx + 1, shy - 9, cx - 5, shy - 10, cx - 10, shy - 5, cx - 4, shy - 7); // rim light on the hump
  pg(c, P.d, cx - 12, shy - 3, cx - 12, shy + 8, cx - 9, hip + 1, cx - 7, shy + 6); // shaded back
  fLimb(c, 1, P.d, cx + 1, shy + 6, cx + 4, shy + 8); fLimb(c, 1, P.d, cx + 1, shy + 10, cx + 4, shy + 12); // ribs
  // loincloth and belt
  rc(c, P.a, cx - 9, hip - 3, 16, 3);
  pg(c, "#2a1810", cx - 2, hip, cx + 5, hip, cx + 4 + q.st, hip + 9, cx - 1 + q.st, hip + 9);
  leg(cx + 3, q.st, P.b);
  // variants
  if (v === 1) { // iron pauldron and helm
    pg(c, P.a, shx - 3, shy - 4, shx + 7, shy - 6, shx + 10, shy + 1, shx + 2, shy + 4, shx - 4, shy + 2);
    fLimb(c, 1, P.m, shx - 2, shy - 2, shx + 8, shy - 4);
    for (const r of [[shx + 1, shy - 1], [shx + 6, shy - 2]]) rc(c, "#d6c9a5", r[0], r[1], 1.2, 1.2);
  }
  if (v === 2) { // war paint, scars and a chain
    fLimb(c, 1.2, "#e8d8b8", shx + 3, shy - 2, shx + 6, shy + 6); fLimb(c, 1.2, "#e8d8b8", shx + 6, shy - 3, shx + 9, shy + 4);
    for (let i = 0; i < 5; i++) fe(c, "#8a8e94", cx - 10 + i * 3.4, shy + 2 + i * 2.6, 1.3, 0.9);
  }
  if (v === 3) { // gilded harness and a horned mask
    fLimb(c, 1.5, P.a, cx - 10, shy - 2, shx + 8, shy + 7);
    rc(c, P.a, cx - 9, hip - 3, 16, 1);
    fe(c, P.a, cx - 2, hip - 1.6, 1.6, 1.6);
  }
  // front arm + weapon
  const A = foeArm(q, [[shx + 6, shy + 9], [shx + 9, shy + 16], 1.3], [[shx + 1, shy - 10], [shx - 4, shy - 17], -2.3], [[shx + 11, shy + 3], [shx + 18, shy + 9], 0.55], [[shx - 2, shy + 7], [shx + 1, shy + 15], 1.9]);
  fLimb(c, 6, P.b, shx + 3, shy, A[0][0], A[0][1]);
  fLimb(c, 6.5, P.b, A[0][0], A[0][1], A[1][0], A[1][1]);
  fLimb(c, 1.4, P.l, shx + 3, shy - 2.5, A[0][0], A[0][1] - 2.5);
  if (!q.bare) foeBruteWeapon(c, P, v, A[1][0], A[1][1], A[2]);
  fe(c, P.b, A[1][0], A[1][1], 3.2, 3);
  // head: low and forward under the hump, horns curling back, tusks
  fLimb(c, 4, P.b, shx + 4, shy - 1, hx - 2, hy); // thick neck
  fe(c, P.b, hx, hy, 5.2, 4.6);
  fe(c, P.l, hx + 1, hy - 1.6, 3.4, 2);
  pg(c, P.d, hx - 3, hy - 3, hx + 5, hy - 3.5, hx + 5.5, hy - 1.5, hx - 2, hy - 1); // heavy brow
  rc(c, P.g, hx + 1.5, hy - 1.2, 1.6, 1.2); rc(c, P.g, hx + 4, hy - 1.3, 1, 1.1);
  pg(c, P.d, hx - 1, hy + 2, hx + 6, hy + 1.5, hx + 5, hy + 4.5, hx - 1, hy + 4); // jaw
  pg(c, P.h, hx + 4, hy + 2.5, hx + 5.4, hy - 0.6, hx + 5.4, hy + 2.8);
  pg(c, P.h, hx + 0.5, hy + 2.6, hx + 1.6, hy - 0.2, hx + 2, hy + 2.8);
  c.strokeStyle = P.h; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(hx - 1, hy - 3); c.bezierCurveTo(hx - 6, hy - 9, hx - 13, hy - 7, hx - 12, hy - 1); c.stroke();
  c.lineWidth = 1.4; c.beginPath(); c.moveTo(hx - 12, hy - 1); c.quadraticCurveTo(hx - 11, hy + 2, hx - 8, hy + 1); c.stroke(); c.lineCap = "butt";
  if (v === 1) { pg(c, P.a, hx - 4, hy - 2, hx - 3, hy - 5.5, hx + 3, hy - 6, hx + 6, hy - 2.5, hx + 5, hy - 0.6, hx - 3, hy - 0.6); rc(c, "#1a1010", hx + 1, hy - 1.8, 4.6, 1); rc(c, P.g, hx + 2, hy - 1.8, 1.8, 1); }
  if (v === 2) rc(c, "#e8d8b8", hx + 1, hy + 0.5, 4, 0.9);
  if (v === 3) { pg(c, "#e8dcc4", hx - 1, hy - 3.5, hx + 6, hy - 3, hx + 5.5, hy + 1, hx + 1, hy + 1.4); rc(c, "#1a1010", hx + 1.8, hy - 1.8, 1.6, 1.2); rc(c, P.g, hx + 2.2, hy - 1.6, 1, 0.8); }
  if (q.trail) { c.globalAlpha = 0.85; c.strokeStyle = P.g; c.lineWidth = 1.2; c.beginPath(); c.arc(shx + 4, shy + 4, 19, -1.9, 0.9); c.stroke(); c.globalAlpha = 1; }
  if (el) foeCrown(c, hx - 1, hy - 5, 1);
}

function foeScythe(c, P, x, y, a) {   // a long shaft, the curved blade at its far end
  const ca = Math.cos(a), sa = Math.sin(a), top = [x + ca * 15, y + sa * 15], bot = [x - ca * 9, y - sa * 9], bd = a + 1.75, bc = Math.cos(bd), bs = Math.sin(bd);
  fLimb(c, 1.3, "#3a2a22", bot[0], bot[1], top[0], top[1]);
  c.fillStyle = P.a; c.beginPath(); c.moveTo(top[0], top[1]);
  c.quadraticCurveTo(top[0] + bc * 8 - ca * 3, top[1] + bs * 8 - sa * 3, top[0] + bc * 13 - ca * 7, top[1] + bs * 13 - sa * 7);
  c.quadraticCurveTo(top[0] + bc * 7 - ca * 0.5, top[1] + bs * 7 - sa * 0.5, top[0] - ca * 1.5, top[1] - sa * 1.5);
  c.fill();
}
// What a brute or a wraith had in its hand, by itself: it flies off when they fall. null when there was nothing.
function foeWeaponPic(ty, v) {
  if (ty === "brute") return spr("Wb" + v, c => foeBruteWeapon(c, FOE_P.brute[v & 3], v & 3, 32, 32, 0));
  return ty === "wraith" && (v & 3) < 2 ? spr("Ww" + v, c => foeScythe(c, FOE_P.wraith[v & 3], 32, 32, 0)) : null;
}
function foeWraith(c, P, q, v, el, t) {
  const f = q.sw, cx = 30 + q.lean * 0.5 + (q.tr || 0), hy = 22 - q.br * 1.2 + (q.arm === 1 ? 1.5 : 0), hx = cx + 3 + q.lean * 0.4;
  // tattered shroud with an animated ragged hem
  const hem = [];
  for (let i = 0; i <= 8; i++) {
    const x = cx + 10 + f * 2 - i * 2.8 - i * i * 0.06, base = 52 + i * 0.6;
    hem.push(x, base + ((i + t) % 3) * 2.6 + (i % 2 ? 4 : 0) + (i > 5 ? 2 : 0));
    if (i < 8) hem.push(x - 1.4, base - 1 + (i % 2) * 2);
  }
  const back = [cx - 12 - f * 2, 40, cx - 9, hy + 10, hx - 5, hy - 6];
  pg(c, P.d, hx + 1, hy - 9, hx + 7, hy - 5, cx + 9, hy + 9, cx + 11 + f, 46, ...hem, ...back);
  pg(c, P.b, hx + 1, hy - 9, hx + 7, hy - 5, cx + 9, hy + 9, cx + 10 + f, 44, cx + 4 + f, 50, cx - 3, 46, cx - 6, hy + 12, hx - 4, hy - 5);
  pg(c, P.l, hx + 1, hy - 9, hx + 7, hy - 5, cx + 9, hy + 9, cx + 6, hy + 8, hx + 4, hy - 4); // lit hood edge
  fLimb(c, 0.9, P.d, cx + 2, hy + 12, cx + 4 + f, 48); fLimb(c, 0.9, P.d, cx - 3, hy + 14, cx - 5 - f, 50); // fold lines
  // hood opening with a skull glowing inside
  fe(c, "#0b0610", hx + 2, hy + 1, 4.4, 5.4);
  fe(c, P.h, hx + 2.6, hy + 1.4, 3, 3.4);
  pg(c, P.h, hx + 0.6, hy + 3, hx + 5, hy + 3, hx + 4.4, hy + 6, hx + 1.2, hy + 6);
  fe(c, "#0b0610", hx + 1.6, hy + 0.9, 1.1, 1.3); fe(c, "#0b0610", hx + 4, hy + 0.9, 1, 1.3);
  rc(c, P.g, hx + 1.2, hy + 0.5, 1, 1); rc(c, P.g, hx + 3.7, hy + 0.5, 0.9, 1);
  for (let i = 0; i < 3; i++) rc(c, "#0b0610", hx + 1.4 + i * 1.2, hy + 4.4, 0.5, 1.2);
  // variants
  if (v === 1) { // icicles and a frost crown
    for (let i = 0; i < 5; i++) { const x = cx + 8 - i * 4.4, y = 47 + i; pg(c, P.a, x - 1, y, x + 1, y, x, y + 4 + (i % 2) * 2); }
    for (let i = 0; i < 4; i++) pg(c, P.a, hx - 2 + i * 2.6, hy - 6 - (i % 2), hx - 1 + i * 2.6, hy - 11 - (i % 2) * 2, hx + i * 2.6, hy - 6);
  }
  if (v === 2) { // phasing: holes dithered through the robe
    c.globalCompositeOperation = "destination-out";
    for (let y = hy + 12; y < 58; y += 3) for (let x = cx - 12; x < cx + 12; x += 3) if (((x + y + t) | 0) % 2 === 0) c.fillRect(x, y, 1.5, 1.5);
    c.globalCompositeOperation = "source-over";
  }
  if (v === 3) { // gold stole and a rune halo
    fLimb(c, 1.6, P.a, hx - 2, hy + 7, cx - 1, 44); fLimb(c, 1.6, P.a, hx + 4, hy + 7, cx + 6, 44);
    for (let i = 0; i < 3; i++) rc(c, "#3a2a10", cx - 0.6 + i * 0.4, 30 + i * 5, 1.2, 1.2);
    c.strokeStyle = P.a; c.lineWidth = 0.8; c.beginPath(); c.ellipse(hx + 1, hy - 7, 6, 1.6, 0, 0, 7); c.stroke();
    for (let i = 0; i < 4; i++) rc(c, P.g, hx - 4 + i * 3.4, hy - 7.6 + (i % 2) * 0.8, 1, 1);
  }
  // back arm, skeletal
  fLimb(c, 1.2, P.h, cx - 4, hy + 9, cx - 8, hy + 17, cx - 6, hy + 22);
  // front arm: scythe (Stalker: long claws, Cantor: a hanging censer)
  const A = foeArm(q, [[cx + 7, hy + 14], [cx + 10, hy + 19], 1.2, -1.35], [[cx + 1, hy + 1], [cx - 3, hy - 7], -2.2, -2.0], [[cx + 10, hy + 8], [cx + 17, hy + 11], 0.3, 0.25], [[cx - 1, hy + 13], [cx - 4, hy + 8], 2.6, -1.2]);
  fLimb(c, 2.6, P.b, cx + 3, hy + 8, A[0][0], A[0][1]); // sleeve
  fLimb(c, 1.1, P.h, A[0][0], A[0][1], A[1][0], A[1][1]);
  const [hx2, hy2] = A[1];
  if (v === 2) {
    for (let i = -1; i <= 1; i++) { const a = A[2] + i * 0.35; fLimb(c, 1, P.a, hx2, hy2, hx2 + Math.cos(a) * 7, hy2 + Math.sin(a) * 7); }
  } else if (v === 3) {
    const sx = hx2 + 1, sy = hy2 + 7;
    fLimb(c, 0.6, P.a, hx2, hy2, sx, sy);
    fe(c, P.a, sx, sy + 2, 2.4, 2.6); rc(c, P.g, sx - 1, sy + 1.5, 2, 1.5);
    c.globalAlpha = 0.7; fe(c, "#8a7a6a", sx + 1, sy - 2 - (t % 4), 1.4, 1.4); c.globalAlpha = 1;
  } else if (!q.bare) foeScythe(c, P, hx2, hy2, A[3]);
  fLimb(c, 1, P.h, hx2, hy2, hx2 + 1.5, hy2 + 1.2);
  if (q.trail) { c.globalAlpha = 0.8; c.strokeStyle = P.g; c.lineWidth = 1; c.beginPath(); c.arc(cx + 3, hy + 8, 18, -1.6, 1.0); c.stroke(); c.globalAlpha = 1; }
  if (el) foeCrown(c, hx + 2, hy - 8, 0.9);
}

function mkE(ty, m, t, b, v = 0) {
  return spr("E" + ty + (b ? 1 : 0) + v + m + t, c => {
    const pal = FOE_P[ty] ? FOE_P[ty][v & 3] : FOE_P.imp[0];
    const P = b ? { ...pal, b: "#5a141c", d: "#300a10", l: "#8a2a30" } : pal;
    const q = foePose(m, t);
    if (ty === "wraith") foeWraith(c, P, q, v & 3, b, t);
    else if (ty === "brute") foeBrute(c, P, q, v & 3, b);
    else foeImp(c, P, q, v & 3, b);
    return [32, 34];
  });
}

function ws(w) {
  const rk = w.rk || w.k;
  return spr("w" + rk + w.c, c => {
    const dark = "#171018", metal = "#a99eaa", red = "#8b2638", glint = "#d86c76";
    if (w.k === "angelsword") { seSwordIcon(c); return [32, 34]; }
    if (w.k === "sword") { swPaint(c, rk.slice(6)); return [32, 34]; }
    if (w.k === "claw" || rk === "maw") {
      ln(c, 31, 55, 29, 37, 7, dark); ln(c, 30, 52, 29, 39, 3, "#6f3540");
      pg(c, "#241923", 22, 45, 22, 36, 28, 32, 35, 35, 37, 44, 33, 49);
      rc(c, red, 24, 39, 10, 3); rc(c, "#bd6068", 27, 37, 5, 2);
      for (const [x, y, tx, ty] of [[24, 37, 14, 22], [29, 35, 27, 16], [34, 38, 42, 23]]) {
        ln(c, x, y, tx, ty, 4, dark); ln(c, x - 1, y - 1, tx + 1, ty, 2, rk === "maw" ? "#ff6848" : red); ln(c, tx + 1, ty, tx + 3, ty - 4, 1, glint);
      }
      rc(c, metal, 22, 43, 2, 2); rc(c, metal, 34, 43, 2, 2);
      for (let y = 44; y <= 50; y += 3) ln(c, 28, y, 34, y - 2, 1, "#b55a61");
      rc(c, "#e5c7b1", 27, 35, 2, 2); rc(c, "#e5c7b1", 34, 35, 2, 2);
    } else if (w.k === "cleaver" || rk === "coil") {
      ln(c, 31, 55, 29, 27, 7, dark); ln(c, 30, 51, 29, 29, 3, "#75404a");
      for (let y = 34; y < 50; y += 5) rc(c, "#c05a60", 28, y, 5, 2);
      pg(c, dark, 22, 31, 18, 12, 26, 5, 45, 10, 41, 34, 34, 39);
      pg(c, rk === "coil" ? "#989fb0" : "#7e747e", 24, 29, 20, 13, 27, 7, 42, 11, 39, 31, 33, 35);
      pg(c, "#b9afb6", 21, 14, 27, 8, 40, 12, 38, 16, 27, 17);
      c.fillStyle = "#211721"; c.beginPath(); c.arc(32, 14, 3.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#8a7d88"; c.beginPath(); c.arc(32, 14, 1.5, 0, Math.PI * 2); c.fill();
      ln(c, 23, 18, 37, 14, 1, "#ded0d3"); rc(c, red, 35, 25, 2, 4);
      ln(c, 23, 24, 26, 13, 1, "#eee0d5");
      ln(c, 26, 42, 34, 39, 1, rk === "coil" ? "#84d9ff" : "#c9a227");
      rc(c, rk === "coil" ? "#84d9ff" : "#d86c76", 30, 20, 2, 3);
      for (let y = 32; y < 49; y += 4) rc(c, "#20151b", 28, y, 4, 1);
    } else if (w.k === "scythe" || rk === "iceblade") {
      ln(c, 36, 58, 31, 14, 6, dark); ln(c, 35, 56, 31, 16, 2, rk === "iceblade" ? "#3b668c" : "#78434d");
      for (let y = 26; y < 53; y += 6) ln(c, 32 + (53 - y) * 0.1, y, 35 + (53 - y) * 0.1, y + 3, 2, "#5c3540");
      pg(c, dark, 31, 19, 23, 14, 14, 6, 5, 7, 2, 12, 13, 10, 23, 12, 31, 15);
      pg(c, rk === "iceblade" ? "#4e87b8" : "#514451", 30, 17, 23, 13, 14, 8, 6, 9, 4, 12, 14, 10, 24, 12);
      pg(c, rk === "iceblade" ? "#b7e6ff" : "#c0b2c2", 28, 15, 21, 13, 13, 10, 7, 11, 15, 12, 23, 14);
      ln(c, 8, 11, 17, 10, 1, "#e1cfdc"); ln(c, 18, 12, 26, 15, 1, "#8b718a");
      rc(c, rk === "iceblade" ? "#84d9ff" : red, 29, 17, 3, 3);
      ln(c, 9, 9, 21, 9, 1, "#eff1e8");
      ln(c, 24, 16, 29, 21, 1, "#e5d7ca");
      rc(c, rk === "iceblade" ? "#b7e6ff" : "#e5d7ca", 10, 10, 2, 2);
      for (let y = 31; y < 53; y += 6) rc(c, "#b27a63", 33, y, 4, 2);
    } else if (w.k === "spear" || rk === "bident" || rk === "trident") {
      ln(c, 32, 59, 32, 16, 5, dark); ln(c, 32, 57, 32, 18, 2, "#7ca2b2");
      rc(c, "#c9a227", 27, 22, 10, 2);
      if (rk === "bident" || rk === "trident") {
        pg(c, "#d8c9a3", 23, 20, 23, 8, 26, 14, 28, 20);
        pg(c, "#d8c9a3", 41, 20, 41, 8, 38, 14, 36, 20);
      }
      if (rk !== "bident") pg(c, rk === "trident" ? "#ff9a3a" : "#d8ecf4", 29, 22, 32, 5, 35, 22);
      rc(c, red, 30, 40, 4, 4);
      ln(c, 29, 25, 29, 37, 1, "#d6c9a5");
      ln(c, 35, 25, 35, 37, 1, "#55323a");
      for (let y = 43; y < 55; y += 5) rc(c, "#3b2229", 30, y, 4, 2);
      rc(c, "#e0bd72", 29, 38, 6, 2);
    } else if (w.k === "whip" || rk === "asp" || rk === "whip") {
      ln(c, 32, 56, 32, 36, 6, dark); ln(c, 32, 54, 32, 38, 2, "#9a5068");
      c.strokeStyle = rk === "asp" ? "#e8c87a" : "#d45d79"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(32, 36); c.bezierCurveTo(18, 26, 46, 20, 20, 10); c.stroke();
      rc(c, rk === "asp" ? "#6fe68c" : "#ffd86a", 18, 8, 5, 4);
      ln(c, 27, 40, 37, 40, 2, "#c9a227");
      for (let y = 43; y < 54; y += 4) rc(c, "#d86c76", 30, y, 4, 2);
      rc(c, "#eee0c2", 31, 33, 2, 3);
    } else if (w.k === "greatsword") {
      ln(c, 32, 57, 32, 42, 6, dark); ln(c, 22, 43, 42, 43, 4, "#c9a227");
      pg(c, dark, 26, 42, 27, 10, 32, 4, 37, 10, 38, 42);
      pg(c, "#b8a8b2", 28, 40, 29, 12, 32, 6, 35, 12, 36, 40);
      ln(c, 32, 38, 32, 10, 2, "#ff7840");
      ln(c, 32, 14, 32, 37, 1, "#eee0d5");
      rc(c, "#ffb05a", 30, 18, 4, 2);
      rc(c, "#e0bd72", 27, 41, 3, 2); rc(c, "#e0bd72", 34, 41, 3, 2);
      for (let y = 45; y < 57; y += 4) ln(c, 29, y, 35, y - 2, 1, "#b55a61");
    } else if (rk === "lyre" || rk === "laurel" || rk === "scepter" || rk === "bow") {
      ln(c, 32, 56, 32, 22, 6, dark); ln(c, 32, 54, 32, 24, 2, "#b58b42");
      if (rk === "lyre") {
        c.strokeStyle = "#e2b85b"; c.lineWidth = 3; c.beginPath(); c.arc(32, 18, 10, 0, Math.PI); c.stroke();
        ln(c, 25, 18, 25, 9, 2, "#f0d18b"); ln(c, 39, 18, 39, 9, 2, "#f0d18b");
        for (let x = 28; x <= 36; x += 4) ln(c, x, 10, x, 24, 1, "#fff4c2");
        rc(c, "#ffefaa", 30, 8, 4, 2);
      } else if (rk === "laurel") {
        c.strokeStyle = "#5cb864"; c.lineWidth = 3; c.beginPath(); c.arc(32, 18, 9, 0.4, Math.PI * 2 - 0.4); c.stroke();
        rc(c, "#ffe896", 29, 14, 6, 7);
        for (const [x, y] of [[24, 16], [27, 9], [36, 9], [40, 16]]) rc(c, "#9fe487", x, y, 3, 2);
      } else if (rk === "bow") {
        c.strokeStyle = "#c9a227"; c.lineWidth = 3; c.beginPath(); c.arc(36, 26, 16, 2.2, 4.1); c.stroke();
        ln(c, 26, 13, 26, 39, 1, "#ddd"); ln(c, 18, 26, 40, 26, 2, "#ff9060");
        rc(c, "#ffe07a", 24, 23, 4, 5); rc(c, "#c9a227", 23, 35, 4, 2);
      } else {
        c.fillStyle = "#ffe07a"; c.beginPath(); c.arc(32, 17, 8, 0, 7); c.fill();
        rc(c, "#c22", 29, 14, 6, 6);
        c.strokeStyle = "#fff2b0"; c.lineWidth = 1;
        c.beginPath(); c.arc(32, 17, 11, 0, Math.PI * 2); c.stroke();
      }
    } else if (rk === "wings") {
      ln(c, 32, 56, 32, 17, 6, dark); ln(c, 32, 54, 32, 19, 2, "#8b2638");
      pg(c, "#241a24", 31, 22, 18, 16, 11, 8, 18, 11, 24, 18, 31, 16, 39, 12, 50, 8, 46, 19, 38, 20);
      pg(c, "#9a7843", 30, 20, 19, 15, 13, 10, 19, 13, 25, 19, 31, 17, 38, 13, 46, 10, 43, 17, 36, 19);
      ln(c, 15, 10, 24, 18, 2, "#e2b85b"); ln(c, 45, 11, 36, 18, 2, "#f0d18b");
      rc(c, "#d8c9a3", 29, 48, 6, 2); rc(c, red, 30, 40, 4, 4);
      ln(c, 18, 12, 24, 14, 1, "#d86c76"); ln(c, 43, 13, 38, 15, 1, "#d86c76");
      rc(c, "#ffd86a", 30, 23, 4, 2);
    } else {
      ln(c, 32, 54, 32, 17, 6, dark); ln(c, 32, 52, 32, 19, 2, "#9b7842");
      pg(c, "#35232d", 30, 20, 22, 14, 26, 6, 32, 11, 38, 6, 42, 14, 34, 20);
      pg(c, "#d1a94c", 31, 18, 24, 14, 27, 8, 32, 12, 37, 8, 40, 14, 33, 18);
      rc(c, red, 30, 40, 4, 4); rc(c, "#f0d18b", 30, 48, 4, 2);
    }
  });
}

const gt = o => spr("g" + o, c => {
  rc(c, "#2c2228", 12, 14, 40, 48); rc(c, "#c9a227", 12, 14, 40, 3);
  c.fillStyle = o ? "#ffd86a" : "#0a0508";
  c.beginPath(); c.moveTo(22, 62); c.lineTo(22, 34); c.quadraticCurveTo(32, 12, 42, 34); c.lineTo(42, 62); c.fill();
});
const orb = () => spr("orb", c => { c.fillStyle = "#c22"; c.beginPath(); c.arc(32, 52, 7, 0, 7); c.fill(); rc(c, "#f88", 29, 48, 3, 3); });
const coin = () => spr("coin", c => { c.fillStyle = "#e0b030"; c.beginPath(); c.arc(32, 54, 5, 0, 7); c.fill(); rc(c, "#fff4a8", 30, 51, 2, 2); });
const fl = f => spr("fl" + f, c => { pg(c, "#ff5a2a", 25, 62, 32, 32 + f * 4, 39, 62); pg(c, "#ffd86a", 29, 62, 32, 46 + f * 3, 35, 62); });

const prp = kind => spr("prp_" + kind, c => {
  if (kind === "urn") {
    pg(c, "#4d352d", 24, 60, 22, 46, 26, 39, 38, 39, 42, 46, 40, 60);
    rc(c, "#c9a227", 25, 42, 14, 2); rc(c, "#7a5343", 27, 36, 10, 3);
  } else if (kind === "brazier") {
    ln(c, 24, 60, 28, 44, 3, "#3c3238"); ln(c, 40, 60, 36, 44, 3, "#3c3238");
    pg(c, "#544149", 21, 44, 43, 44, 38, 50, 26, 50);
    pg(c, "#ff6028", 25, 43, 32, 29, 39, 43); pg(c, "#ffd86a", 29, 43, 32, 34, 35, 43);
  } else if (kind === "chest") {
    rc(c, "#4a2a1a", 18, 44, 28, 16); rc(c, "#c9a227", 18, 44, 28, 3); rc(c, "#c9a227", 30, 46, 4, 6);
  } else {
    pg(c, "#7e7266", 20, 60, 26, 48, 34, 47, 44, 60);
    rc(c, "#d8c9a3", 27, 50, 5, 4); rc(c, "#d8c9a3", 33, 54, 7, 2);
  }
});


// ===== Filippo Argenti: after Aaron's three pictures =====
// ph 1 = the unknown headsman (tall pointed hood with a slit, brown-red shawl, long belted coat, a huge blade wound in bandages; Wrath trial 5),
// 2 = the same man in deep crimson, his robes torn, with a bloodstained cleaver (Wrath trial 10), 3 = unmasked, wild dark hair, a ragged red coat and a
// sword wrapped in thorns (Violence). He is painted facing right, his feet at (0, 0).
// A pose is a set of numbers and a move is a list of key poses in time; every picture between two keys is painted, never stretched.
// hx, hy: hip · ln: how far the shoulders lean past it · nd: nod · ax, ay: sword hand · sa: where the blade points (0 forward, negative up) · bx, by: the other hand
// two: 1 when it is on the hilt as well · fx, fy, rx, ry: front and rear foot · fl: how the cloth streams · ph: its waves · sp: turn about his own axis · gl: light on the blade · bury: the blade may go into the ground
const ARG_LEN = 38;   // the blade, from the fist to the point
const ARG_P0 = { hx: 0, hy: -20.5, ln: 0.5, nd: 0, ax: 8, ay: -21, sa: 0.56, bx: -7, by: -20, two: 0, fx: 5, fy: 0, rx: -5, ry: 0, fl: 0.35, ph: 0, sp: 0, gl: 0, bury: 0 };
// The time of a key is the picture of the move (ARG_M in engine.js) and how far into it: 1.5 is half way through picture 1. The blow always lands on a whole
// number, in the very step in which the engine deals the damage. "s" gathers speed (a stroke), "o" slows into the pose, "l" is even.
const ARG_K = (() => {
  const TAU = Math.PI * 2;
  const over = { hx: -2, hy: -20, ln: -3, ax: -2, ay: -43, sa: -2, two: 1, fx: 7, rx: -7, nd: -0.15, fl: 0.15 }, over2 = { ...over, hx: -3, hy: -19.5, ln: -5, ax: -6, ay: -43, sa: -2.55, fx: 8, rx: -8, fl: 0 };
  const cleave = { hx: 4, hy: -18, ln: 7, ax: 21, ay: -27, sa: 0.02, two: 1, fx: 14, rx: -9, fl: 1, nd: 0.15 }, buried = { ...cleave, hx: 5, hy: -15.5, ln: 9, ax: 20, ay: -14, sa: 0.36, fx: 15, rx: -11, fl: 1.1, nd: 0.35 };
  const back = { hx: -2, hy: -19.5, ln: -3.5, ax: -8, ay: -31, sa: -3, bx: 8, by: -29, fx: 8, rx: -8, fl: 0.1, nd: -0.1 }, back2 = { ...back, hx: -4, hy: -18.5, ln: -5, ax: -12, ay: -31, sa: -3.4, bx: 9, by: -30, fx: 9, rx: -9, fl: -0.1 };
  const cut = { hx: 7, hy: -18, ln: 8, ax: 28, ay: -30, sa: -0.05, bx: -6, by: -31, fx: 18, rx: -11, fl: 1, nd: 0.1 }, past = { ...cut, hy: -17, ln: 9, ax: 24, ay: -20, sa: 0.5, bx: -8, by: -33, fl: 1.1, nd: 0.25 }, past2 = { ...past, hx: 5, ln: 6, ax: 17, ay: -17, sa: 0.5, bx: -7, by: -28, fx: 14, rx: -9, fl: 0.6 };
  const draw = { hx: -3, hy: -18, ln: -2, ax: -8, ay: -27, sa: 0.02, bx: 10, by: -29, fx: 9, rx: -9, fl: 0.1 }, draw2 = { ...draw, hx: -5, hy: -16.5, ln: -4, ax: -12, ay: -27, bx: 9, fx: 9, rx: -12 }, stab = { hx: 6, hy: -16.5, ln: 9, ax: 29, ay: -28, sa: 0, bx: -9, by: -32, fx: 18, rx: -14, fl: 1.2, nd: 0.1 };
  const ward = { hx: -1, hy: -18.5, ln: -2, ax: 10, ay: -26, sa: -1.3, two: 1, fx: 7, rx: -7, gl: 1, fl: 0.2 };
  const low = { hx: 0, hy: -13.5, ln: 4, ax: -7, ay: -24, sa: -2.9, bx: 7, by: -18, fx: 7, rx: -8, fl: 0.1, nd: 0.25 };
  const fly = { hx: 0, hy: -23, ln: 1, ax: -4, ay: -46, sa: -2.2, two: 1, fx: 6, fy: -9, rx: -6, ry: -4, fl: 0.1, bury: 1 }, fly2 = { ...fly, ln: 3, ax: -5, ay: -47, sa: -2.7, fx: 8, fy: -13, rx: -5, ry: -9, fl: -0.3 };
  const hang = { ...fly, ax: -9, ay: -35, sa: -2.9, two: 0, bx: 10, by: -31, fx: 7, fy: -12, rx: -7, ry: -6, fl: 0.5 }, lash = { ...hang, hx: 2, ln: 7, ax: 21, ay: -26, sa: 0.55, bx: -9, by: -36, fx: 9, fy: -9, rx: -9, ry: -10, fl: 1 };
  const coil = { ...stab, hx: 4, ln: 7, ax: 25, ay: -29, sa: 0.06, bx: -8, by: -25, fx: 15, rx: -12, fl: 0.5 };
  const rush = { hx: 5, hy: -17, ln: 10, ax: 27, ay: -27, sa: 0.02, bx: -9, by: -32, run: 1, fl: 1.5, nd: 0.1 };
  const spun = { hx: 0, hy: -18, ln: 2, ax: 15, ay: -28, sa: 0.04, bx: -12, by: -31, fx: 8, rx: -8, fl: 1.1 };
  const recoil = { hx: -2, hy: -19.5, ln: -6, ax: 7, ay: -24, sa: 0.2, bx: -13, by: -30, fx: 6, rx: -8, fl: -0.2, nd: -0.4 }, sag = { hx: -1, hy: -15.5, ln: 5, ax: 11, ay: -23, sa: 1.25, two: 1, bury: 1, fx: 7, rx: -9, fl: 0.3, nd: 0.55 };
  const knees = { hx: -1, hy: -9.5, ln: 1, ax: 11, ay: -18, sa: 1.35, two: 0.6, bury: 1, fx: 8, rx: -9, fl: 0.1, nd: 0.3, bx: -4, by: -12 };
  const hop = { hx: 1, hy: -23, ln: 4, ax: 11, ay: -25, sa: 0.1, bx: -9, by: -32, fx: 5, fy: -7, rx: -5, ry: -5, fl: -0.7, bury: 1 };
  const K = {
    chop: [[0, {}], [0.9, over], [1.5, over2], [2, cleave, "s"], [2.9, buried, "o"], [3.6, { ...buried, hy: -16.2, ln: 8, fl: 0.8 }], [5, {}]],
    slash: [[0, {}], [0.9, back], [1.5, back2], [2, cut, "s"], [3, past, "o"], [3.9, past2], [5, {}]],
    lunge: [[0, {}], [0.85, draw], [1.5, draw2], [2, stab, "s"], [2.9, { ...stab, fl: 1.4 }], [3.3, { ...stab, hx: 4, ln: 6, ax: 22, fl: 0.7 }], [4, {}]],
    quake: [[0, {}], [0.9, { ...over, hy: -21, ay: -45 }], [1.6, { ...over2, hy: -21, ay: -46 }], [2, { ...cleave, hy: -15, ln: 9, ay: -20, sa: 0.3 }, "s"], [2.9, { ...buried, hy: -12.5, ln: 10, ay: -11, sa: 0.34, fl: 1.2, bury: 1 }, "o"], [3.7, { ...buried, hy: -13, ay: -12, bury: 1, fl: 0.6 }], [5, {}]],
    backstep: [[0, {}], [0.8, { hy: -16, ln: 4, ax: 11, ay: -22, sa: 0.2, fx: 7, rx: -4, fl: 0 }], [1.8, hop, "o"], [3, { ...hop, hy: -21, fy: -3, ry: -1, rx: -8 }], [3.8, { hx: -1, hy: -16, ln: 4, ax: 10, ay: -20, sa: 0.3, fx: 8, rx: -9, fl: -0.9, nd: 0.2 }], [5, {}]],
    charge: [[0, {}], [0.9, draw2], [1.1, { hx: 3, hy: -18, ln: 8, ax: -7, ay: -26, sa: -2.9, bx: 10, by: -28, run: 1, fl: 1.2 }], [1.7, { hx: 3, hy: -18, ln: 8, ax: -9, ay: -28, sa: -3.1, bx: 11, by: -29, run: 1, fl: 1.4 }], [2, cut, "s"], [2.9, past, "o"], [4, {}]],
    blink: [[0, low], [1, { ...low, hy: -14 }], [2, { hy: -18, ln: 3, ax: 6, ay: -25, sa: -0.6, fx: 7, rx: -7, fl: 0.6 }], [3, {}]],
    leapslam: [[0, {}], [0.9, low], [1.08, fly, "s"], [1.6, fly2], [2, { ...cleave, hy: -14, ln: 9, ay: -19, sa: 0.3, fx: 15, rx: -12 }, "s"], [2.9, { ...buried, hy: -13, bury: 1 }, "o"], [4, {}]],
    cast: [[0, {}], [0.9, { hx: 0, hy: -20.5, ln: -1, ax: 4, ay: -46, sa: -1.5, two: 1, fx: 6, rx: -6, fl: 0.3, gl: 1, nd: -0.25 }], [1.55, { hx: 0, hy: -21, ln: -2, ax: 3, ay: -48, sa: -1.57, two: 1, fx: 6, rx: -6, fl: 0.5, gl: 1, nd: -0.35 }], [2, { hx: 3, hy: -14, ln: 6, ax: 15, ay: -22, sa: 1.4, two: 1, bury: 1, fx: 10, rx: -9, gl: 1, fl: 1.1, nd: 0.45 }, "s"], [3.1, { hx: 3, hy: -13.5, ln: 6, ax: 15, ay: -21, sa: 1.4, two: 1, bury: 1, fx: 10, rx: -9, fl: 0.6, nd: 0.4 }], [4, {}]],
    pull: [[0, {}], [0.9, { hx: 1, ln: 4, ax: -3, ay: -28, sa: -2.55, bx: 18, by: -34, fx: 9, rx: -7, fl: 0.5 }], [1.6, { hx: 2, ln: 5, ax: -4, ay: -28, sa: -2.6, bx: 19, by: -34, fx: 10, rx: -7, fl: 0.8 }], [2, { hx: -3, hy: -19, ln: -5, ax: -6, ay: -28, sa: -2.6, bx: 2, by: -27, fx: 9, rx: -9, fl: 0, nd: -0.2 }, "s"], [3, { hx: -3, hy: -19, ln: -4, ax: -5, ay: -28, sa: -2.5, bx: 1, by: -26, fx: 9, rx: -9, fl: 0.2 }], [4, {}]],
    spin: [[0, {}], [0.8, { ...spun, sp: -1.1, ln: -2, fl: 0.2 }], [1, { ...spun, sp: 0 }, "s"], [3, { ...spun, sp: TAU }, "l"], [4.1, { ...spun, sp: 2 * TAU, hy: -17 }, "o"], [5, { sp: 2 * TAU }]],
    parry: [[0, {}], [1, ward, "s"], [2.5, ward], [3, {}]],
    deflect: [[0, ward], [4, { hx: 3, hy: -18, ln: 5, ax: 19, ay: -33, sa: -0.7, two: 1, fx: 11, rx: -8, gl: 1, fl: 0.9 }, "o"], [13, { hx: 2, hy: -18.5, ln: 3, ax: 14, ay: -32, sa: -0.9, two: 1, fx: 10, rx: -8, fl: 0.4 }], [26, {}]],
    riposte: [[0, ward], [0.9, back], [1.4, back2], [2, cut, "s"], [2.9, past, "o"], [4, {}]],
    riposte3: [[0, ward], [0.9, back], [1.4, back2], [2, cut, "s"], [2.9, past, "o"], [3.4, { ...past2, ax: 10, ay: -18, sa: 0.5, ln: 2, hx: 3, two: 1 }], [4, { ...cut, ax: 26, ay: -35, sa: -0.3, nd: -0.1 }, "s"], [4.9, { ...cut, ln: 5, ax: 17, ay: -45, sa: -1.1, nd: -0.2, fl: 0.9 }, "o"], [6, {}]],
    dslash: [[0, {}], [0.9, back], [1.5, back2], [2, { ...rush, ...cut, run: 0 }, "s"], [2.2, rush], [2.9, { ...rush, ay: -25, sa: 0.12 }], [3.4, past, "o"], [4, past2], [5, {}]],
    teleslash: [[0, back], [2, back], [2.4, back2], [3, cut, "s"], [4, past, "o"], [4.9, past2], [6, {}]],
    coil: [[0, {}], [0.5, back], [1.5, back2], [2, { ...stab, fl: 1.2 }, "s"], [3, coil], [4, coil], [5, {}]],
    jumpslash: [[0, {}], [0.9, low], [1.3, fly, "s"], [2, hang, "o"], [2.5, hang], [3, lash, "s"], [3.9, { ...lash, sa: 0.9, ay: -22 }, "o"], [4.5, hang], [5, lash, "s"], [5.9, { ...lash, sa: 0.9, ay: -22 }, "o"], [6.5, hang], [7, lash, "s"], [8, { ...lash, sa: 0.8, ay: -23 }, "o"], [8.6, { ...hop, fy: -3, ry: -6 }], [9, { ...low, sa: 0.4, ax: 12, ay: -16 }]],
    dodge: [[0, {}], [0.8, { hy: -17, ln: -3, ax: 11, ay: -23, sa: 0.1, fx: 6, rx: -6 }], [1.8, { ...hop, ln: -4, fl: -1 }, "o"], [2.9, { hx: -1, hy: -15.5, ln: 4, ax: 10, ay: -20, sa: 0.3, fx: 8, rx: -9, fl: -0.8, nd: 0.2 }], [4, {}]],
    // from here on the time is counted in steps of the game
    flinch: [[0, { ...recoil, ln: -4, nd: -0.25 }], [3, { ...recoil }, "o"], [9, {}]],
    hurt: [[0, recoil], [6, { ...recoil, hx: -5, hy: -18.5, ln: -9, bx: -16, by: -35, fl: -0.6, nd: -0.55 }, "o"], [19, { ...sag, hy: -16, ln: 3, nd: 0.4 }], [32, sag]],
    rage: [[0, {}], [10, { hy: -17, ln: 5, ax: 10, ay: -18, bx: -7, by: -18, fx: 8, rx: -8, nd: 0.5, sa: 0.45 }], [20, { hy: -20.5, ln: -5, ax: 13, ay: -33, sa: -0.9, bx: -16, by: -35, fx: 9, rx: -9, nd: -0.6, fl: 1.3, gl: 1 }, "s"], [38, { hy: -20.5, ln: -5, ax: 13, ay: -34, sa: -0.95, bx: -16, by: -36, fx: 9, rx: -9, nd: -0.6, fl: 1, gl: 1 }], [50, {}]],
    fall: [[0, { ...hop, ln: -4, fl: 0.2 }], [10, { ...hop, ln: -5, fl: -0.5 }]],
    enter: [[0, fly2], [28, fly2], [36, { ...cleave, hy: -15, ay: -20, sa: 0.3, fx: 15, rx: -12 }, "s"], [46, { ...buried, hy: -13, bury: 1 }, "o"], [52, { ...buried, hy: -13, bury: 1, fl: 0.6 }], [64, {}]],   // onto Nessus
    // how he ends: on his knees, the blade in the ground; then the river (1), the hands (2), the thorns (3)
    die1: [[0, recoil], [10, { ...recoil, hx: -4, ln: -9, bx: -15, by: -35, nd: -0.6, fl: -0.6 }, "o"], [24, { ...sag }], [38, knees, "s"], [52, { ...knees, hy: -9, ln: 4, nd: 0.6 }], [76, { ...knees, ln: -1, nd: -0.35, two: 0, bx: 9, by: -32 }], [110, { ...knees, ln: 1, nd: -0.3, two: 0, bx: 15, by: -36 }], [170, { ...knees, ln: 0, nd: -0.5, two: 0, bx: 12, by: -41 }]],
    die2: [[0, recoil], [10, { ...recoil, hx: -4, ln: -9, bx: -15, by: -35, nd: -0.6, fl: -0.6 }, "o"], [24, { ...sag }], [38, knees, "s"], [56, { ...knees, ln: 5, nd: 0.5 }], [72, { ...knees, ln: -6, nd: -0.6, two: 0, bx: -14, by: -32, sa: 0.9, ax: 12, ay: -22 }], [90, { ...knees, ln: 6, nd: 0.1, two: 0, bx: 15, by: -30, ax: 12, ay: -15 }], [108, { ...knees, ln: -5, nd: -0.6, two: 0, bx: 12, by: -38 }], [126, { ...knees, ln: 4, nd: -0.2, two: 0, bx: 17, by: -33 }], [170, { ...knees, ln: 1, nd: -0.5, two: 0, bx: 14, by: -40 }]],
    die3: [[0, recoil], [10, { ...recoil, hx: -4, ln: -9, bx: -15, by: -35, nd: -0.6, fl: -0.6 }, "o"], [26, { ...sag }], [42, knees, "s"], [70, { ...knees, hy: -9, ln: 5, nd: 0.5, two: 1 }], [110, { ...knees, hy: -9, ln: 7, nd: 0.9, two: 1 }]],
    bow: [[0, knees], [30, { ...knees, hy: -9, ln: 5, nd: 0.6 }]]
  };
  K.wave = K.slash; K.thornsweep = K.slash; K.thornburst = K.cast; K.dslash3 = K.dslash; K.teleslash3 = K.teleslash; K.vanish = K.blink;
  K.crescent = [[0, {}], [0.9, back], [1.5, back2], [2, cut, "s"], [3, past, "o"], [4, {}]];
  return K;
})();
function argAt(K, t) {   // the pose of a move at a moment: between the two keys on either side of it
  let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++;
  const a = { ...ARG_P0, run: 0, ...K[i][1] }, n = K[i + 1]; if (!n) return a;
  const u = Math.max(0, (t - K[i][0]) / (n[0] - K[i][0]));
  return argMix(a, { ...ARG_P0, run: 0, ...n[1] }, n[2] === "s" ? u * u : n[2] === "o" ? 1 - (1 - u) * (1 - u) : n[2] === "l" ? u : u * u * (3 - 2 * u));
}
function argMix(a, b, u) { const o = {}; for (const k in b) o[k] = k === "run" || k === "bury" ? (k === "bury" ? Math.max(a[k] || 0, b[k]) : b[k]) : a[k] + (b[k] - a[k]) * u; return o; }
const ARG_GAIT = { walk: [17, 0.62, 3, -20.2], run: [25, 0.42, 7, -18.6] };   // length of a step · how much of it the foot is down · how high it is lifted · the hip
function argGait(o, kind, w, legsOnly) {   // w: turns of the legs. A foot on the ground goes back exactly as fast as he goes forward, so it never slides
  const [S, D, h, hy] = ARG_GAIT[kind], foot = u => { u -= Math.floor(u); if (u < D) return [S * (0.5 - u / D), 0]; const v = (u - D) / (1 - D); return [S * (v * v * (3 - 2 * v) - 0.5), -h * Math.sin(v * Math.PI)]; };
  const F = foot(w), B = foot(w + 0.5), a = w * Math.PI * 2, s = Math.sin(a), b = Math.cos(a * 2), run = kind === "run";
  o.fx = F[0] + 1 + (legsOnly ? o.hx * 0.5 : 0); o.fy = F[1]; o.rx = B[0] - 1 + (legsOnly ? o.hx * 0.5 : 0); o.ry = B[1];
  if (legsOnly) { o.hy += b * 1.1; return o; }
  o.hy = hy + b * (run ? 1.4 : 0.75);
  return Object.assign(o, run ? { ln: 6.5, nd: 0.08, ax: 5 + s, ay: -29 - b * 0.9, sa: -2.5 + b * 0.05, bx: 1 - s * 10, by: -26 - Math.abs(s) * 3, fl: 1.1 } : { ln: 1.6 + b * 0.3, ax: 8.5 + s * 1.4, ay: -21 - b * 0.7, sa: 0.52 + b * 0.03, bx: -6 - s * 5, by: -20.5 - Math.abs(s), fl: 0.6, nd: b * 0.04 });
}
function argIdle(t) {   // he breathes, and the weight of the blade is in it
  const w = t / 84 * Math.PI * 2, s = Math.sin(w), d = Math.sin(w - 0.8);
  return { ...ARG_P0, run: 0, hy: -20.5 + s * 0.4, ln: 0.5 + s * 0.4, nd: d * 0.05, ay: -21 + d * 0.7, by: -20 + d * 0.8, fl: 0.35 + d * 0.1, ph: w };
}
// The pictures the book, the cutscenes and the tests ask for by name: a few moments out of each movement.
const AP = (() => {
  const of = (k, ...T) => T.map(t => argAt(ARG_K[k], t));
  return {
    idle: [0, 21, 42, 63].map(argIdle), walk: [0, 1, 2, 3, 4].map(k => argGait({ ...ARG_P0, ph: k * 1.256 }, "walk", k / 5)), run: [0, 1, 2, 3, 4].map(k => argGait({ ...ARG_P0, ph: k * 1.256 }, "run", k / 5)),
    dash: [0, 1, 2, 3].map(k => argGait({ ...argAt(ARG_K.dslash, 2.5), ph: k * 1.57 }, "run", k / 4, 1)), spin: of("spin", 0.8, 1, 1.7, 2.4, 3.4),
    hurt: of("hurt", 1, 6), chop: of("chop", 0.9, 1.5, 2, 2.9, 4.2), slash: of("slash", 0.9, 1.5, 2, 3, 4.2), thrust: of("lunge", 0.9, 1.5, 2.2, 3.3), cast: of("cast", 0.5, 1.5, 2, 3.4),
    guard: of("parry", 1, 2), parry: of("parry", 0.5, 1, 2), air: of("leapslam", 0.9, 1.15, 1.6, 1.8)
  };
})();

const ARG_R = [null,
  { o: ["#1c1210", "#382620", "#543a30", "#6f5042", "#8c6a58"], w: ["#2a1412", "#4c2822", "#6c3c32", "#8c5446"], boot: ["#120c0c", "#2a1e1c", "#46342e"], arm: ["#5a4a40", "#a8968a", "#dccdbc"], hand: "#8c7c70", belt: "#140c0c", metal: ["#8a7660", "#d8c8a8"], eye: "#ffb060", trail: "#eadccb" },
  { o: ["#1e050a", "#480a15", "#761222", "#a11c2f", "#cc3a4a"], w: ["#2a060c", "#5c0e1a", "#8c1628", "#b82a3c"], boot: ["#141018", "#2e2632", "#54485a"], arm: ["#1a141c", "#42363f", "#7a6a76"], hand: "#3a2e36", belt: "#12060a", metal: ["#7a6a72", "#cbb8c0"], eye: "#ff4040", trail: "#ff5a70" },
  { o: ["#1e060a", "#4c0e16", "#7e1a24", "#a82a34", "#d04a50"], w: ["#2a080c", "#5e121a", "#8e2028", "#bc383e"], boot: ["#140c10", "#2e1e24", "#52383e"], arm: ["#4a2a28", "#9a6a5e", "#d8a890"], hand: "#b88070", belt: "#12060a", metal: ["#7a5a50", "#d0a890"], eye: "#ff3a3a", trail: "#ff6a7a" }
];
const ARG_LOOK = { hi: 1.3, lo: 0.68, out: [12, 5, 8], white: "rgba(255,240,225,0.85)" }, ARG_AX = 86, ARG_AY = 92;
function argLimb(c, a, b, l, bend, w, cols) {   // two bones from a to b; gives back the joint and the end
  let dx = b[0] - a[0], dy = b[1] - a[1]; const d0 = Math.hypot(dx, dy) || 1, d = Math.min(d0, 2 * l - 0.1); dx /= d0; dy /= d0;
  const h = Math.sqrt(Math.max(0, l * l - d * d / 4)) * bend, e = [a[0] + dx * d, a[1] + dy * d], j = [a[0] + dx * d / 2 - dy * h, a[1] + dy * d / 2 + dx * h];
  lcBone(c, a[0], a[1], j[0], j[1], w, w * 0.88, cols); lcDot(c, j[0], j[1], w * 0.86, cols[1]); lcBone(c, j[0], j[1], e[0], e[1], w * 0.88, w * 0.7, cols);
  return [j, e];
}
function argSa(o, hy) {   // the point of the blade stops at the ground, unless it is meant to go in
  if (o.bury > 0.5 || hy > -3) return o.sa;
  const m = Math.asin(Math.min(1, -hy / (ARG_LEN + 2))), a = Math.atan2(Math.sin(o.sa), Math.cos(o.sa));
  return a > m && a <= Math.PI / 2 ? m : a > Math.PI / 2 && a < Math.PI - m ? Math.PI - m : o.sa;
}
function argBlade(c, ph, a, k, o) {   // from the fist; k: how much of it is seen when he turns with it
  const L = ARG_LEN, C = ARG_R[ph], wv = Math.sin(o.ph * 1 + 1), P = (...v) => { for (let i = 0; i < v.length; i += 2) v[i] *= k; return v; };
  c.save(); c.rotate(a);
  lcLine(c, P(-7, 0, 4, 0), "#0e0809", 2.6); lcLine(c, P(-7, -0.3, 4, -0.3), C.w[2], 1.2); lcDot(c, -7.4 * k, 0, 1.5, C.metal[0]);
  if (ph === 1) {   // a slab of iron nobody has seen: it is wound in bandages from the guard to the point
    lcPoly(c, P(4, -3.6, L - 8, -4.3, L - 1, -1.6, L, 1, L - 5, 4, 4, 3.6), "#5c4a40"); lcPoly(c, P(4, -3.6, L - 8, -4.3, L - 1, -1.6, L, 0, 4, 0), "#a08c7c");
    for (let i = 0; i < 9; i++) { const x = 5 + i * 3.5; lcPoly(c, P(x, -3.9, x + 2.5, -4, x + 0.9, 3.8, x - 1.6, 3.7), i % 3 === 1 ? "#b8a594" : "#d6c6b4"); lcLine(c, P(x + 2.7, -3.9, x + 1.1, 3.8), "#4a382f", 0.8); }
    lcPoly(c, P(L - 4.4, -3, L - 1, -1.6, L, 1, L - 3.4, 3), "#7c6c68"); lcLine(c, P(L - 3.6, -2.4, L - 0.6, 0.4), "#d8ccc4", 0.7);
    for (const [x, y] of [[13, 1.6], [24, -1]]) lcLine(c, P(x, y, x + 2.4, y + 1.1), "#7c2c20", 1.3);
    lcPoly(c, P(3, -4.9, 5.2, -4.9, 5.2, 4.9, 3, 4.9), "#3a2a24"); lcLine(c, P(3.6, -4.6, 3.6, 4.6), C.arm[1], 0.8);
  } else if (ph === 2) {   // the cleaver
    lcPoly(c, P(4, -3.4, L - 2, -4.2, L, -2.6, L - 4, 5.2, L - 12, 5.5, 4, 3.8), "#2c2029"); lcPoly(c, P(5, -2.6, L - 2.6, -3.4, L - 1, -2.4, L - 3.4, 2, 5, 1.4), "#6c5863"); lcPoly(c, P(5, 1.4, L - 3.4, 2, L - 4.4, 4.6, L - 12, 4.9, 5, 3.2), "#a08c98");
    lcLine(c, P(5, 3.4, L - 12, 5.1, L - 4.4, 4.8, L - 0.8, -2.2), "#e0d0d8", 0.8); lcLine(c, P(6, -0.8, L - 9, -1.1), "#3c2c36", 1.2); lcDot(c, (L - 6) * k, -0.9, 1.1, "#1c1218");
    lcPoly(c, P(L - 15, 5.2, L - 13, 0.6, L - 10.6, 3, L - 8, -1.6, L - 5.6, 1.6, L - 2.4, -2.4, L - 1, -2, L - 4.2, 5, L - 12, 5.4), "#8c0e20"); lcLine(c, P(L - 11, 4.4, L - 7, 2.4, L - 3, 2), "#d02a3c", 0.9);
    for (const [x, y, r] of [[13, 1.8, 1.2], [16.5, -1.4, 0.8], [9.5, 2.6, 0.7]]) lcDot(c, x * k, y, r, "#9c1426");
    lcPoly(c, P(2.6, -5.4, 4.8, -4.6, 4.8, 5, 2.6, 5.8), "#1a1218"); lcLine(c, P(3.6, -4.8, 3.6, 5), C.metal[0], 1);
  } else {   // a sword, and the briar that has grown round it
    lcPoly(c, P(4, -2.3, L - 7, -2.2, L + 1, 0, L - 7, 2.2, 4, 2.3), "#3a141a"); lcPoly(c, P(4, -1.7, L - 7, -1.7, L, 0, 4, 0), "#a86a70"); lcPoly(c, P(4, 0, L, 0, L - 7, 1.6, 4, 1.7), "#6a2c34"); lcLine(c, P(5, -1.4, L - 7, -1.4, L, -0.1), "#f4c4c4", 0.6);
    for (const s of [0, Math.PI]) {
      const V = []; for (let i = 0; i <= 20; i++) { const x = 2 + i * (L - 5) / 20; V.push(x, Math.sin(i * 0.95 + s) * (3.3 - i * 0.06)); }
      lcLine(c, P(...V), s ? "#3c0a12" : "#5a0e18", 1.7); lcLine(c, V.map((v, i) => i % 2 ? v - 0.35 : v), s ? "#7a1a26" : "#b02838", 0.7);
      for (let i = 1; i < 20; i += 2) { const x = 2 + i * (L - 5) / 20, y = Math.sin(i * 0.95 + s) * 3.2, d = y < 0 ? -1 : 1; lcPoly(c, P(x - 0.9, y, x + 1.1, y, x + 2, y + d * 3.1), i % 4 === 1 ? "#d85464" : "#8c1c2a"); }
    }
    lcPoly(c, P(2.6, -5, 4.4, -2.4, 4.4, 2.4, 2.6, 5, 2, 0), "#5a0e18"); lcLine(c, P(3, -5.4, 3.6, 0, 3, 5.4), "#c04454", 0.9);
  }
  if (o.gl > 0.4) lcLine(c, ph === 2 ? P(5, 3.4, L - 12, 5.1, L - 4, 4.8) : P(5, -3, L - 8, -3.4, L - 1, -0.6), "#fff4e4", 1);
  c.restore();
  if (ph === 1) {   // the loose end of the bandage
    const x = Math.cos(a) * 5 * k, y = Math.sin(a) * 5 + 3, f = -2 - o.fl * 5;
    lcLine(c, [x, y, x + f * 0.5 + wv, y + 4, x + f + wv * 1.6, y + 7.5 - Math.abs(o.fl) * 2], "#8c7868", 1.9); lcLine(c, [x, y, x + f * 0.5 + wv, y + 4, x + f + wv * 1.6, y + 7.5 - Math.abs(o.fl) * 2], "#d6c6b4", 1);
  }
}
function argPaint(c, o, ph) {
  const C = ARG_R[ph], O = C.o, W4 = C.w, th = o.sp, tc = Math.cos(th), k = Math.max(0.14, Math.abs(tc)), behind = Math.sin(th) < -0.3;
  c.save(); c.beginPath(); c.rect(-ARG_AX, -ARG_AY, 180, ARG_AY + 0.6); c.clip();
  if (tc < 0) c.scale(-1, 1);
  const H = [o.hx, o.hy], S = [o.hx + o.ln, o.hy - 13.4 + Math.abs(o.ln) * 0.2], fl = o.fl, wv = (i, a = 1) => Math.sin(o.ph - i * 0.8) * (0.5 + Math.abs(fl) * 0.9) * a;
  const at = (x, u) => [H[0] + x + (S[0] - H[0]) * u, H[1] + (S[1] - H[1]) * u];   // u: 0 the belt, 1 the shoulders
  const near = [S[0] + 3.2, S[1] + 2.6], far = [S[0] - 3.4, S[1] + 2.4], hand = [S[0] + (o.ax - S[0]) * k, o.ay];
  const sa = argSa(o, hand[1]), sword = () => { c.save(); c.translate(hand[0], hand[1]); argBlade(c, ph, sa, k, o); c.restore(); };
  // the cloth that hangs behind him, in long torn strips
  const strips = ph === 1 ? [[-3, 0.1, 0.9, 5, 1], [0, 0, 0.95, 5, 2]] : [[-5, 0.9, 1, 5.5, 0], [-4, 0.5, 0.94, 5, 1], [-2, 0.2, 1, 5, 2], [1, 0, 0.9, 4, 1]];
  for (const [x, u, len, w, col] of strips) {
    const [x0, y0] = at(x, u), D = (-1.5 - y0) * len, out = 3 + fl * (9 + D * 0.32) + (u > 0.4 ? 4 : 0), x2 = x0 - out + wv(x, 1.6), y2 = Math.min(-0.8, y0 + D * (1 - Math.max(0, Math.abs(fl) - 0.3) * 0.34) + wv(x + 2, 0.8)), mx = (x0 + x2) / 2 + fl * 2 - 1, my = (y0 + y2) / 2 + 1;
    lcPoly(c, [x0 + w * 0.5, y0, mx + w * 0.62, my, x2 + w * 0.7, y2 - 2.4, x2 + w * 0.34, y2 - 0.4, x2 + w * 0.1, y2 - 3.4, x2 - w * 0.34, y2, x2 - w * 0.5, y2 - 4, mx - w * 0.5, my - 1, x0 - w * 0.5, y0], O[col]);
    lcLine(c, [x0, y0 + 2, mx, my, x2, y2 - 4], O[Math.min(4, col + 1)], 0.7);
  }
  if (behind) sword();
  // the legs
  const leg = (sx, fx, fy, front) => {
    const B = C.boot, cols = front ? B : [B[0], B[0], B[1]], h = [H[0] + sx, H[1] + 1], an = [fx, fy - 2.6], [kn, e] = argLimb(c, h, an, Math.max(10, Math.hypot(an[0] - h[0], an[1] - h[1]) / 2 + 0.1), -1, 2.4, cols);
    if (ph === 2) { lcDot(c, kn[0] + 0.3, kn[1], 2.3, front ? "#8a7a86" : B[1]); lcLine(c, [kn[0] + 0.6, kn[1] + 1.6, e[0] + 0.6, e[1] - 0.6], front ? "#9a8a96" : B[1], 0.9); }
    else for (const u of [0.35, 0.65]) lcLine(c, [kn[0] + (e[0] - kn[0]) * u - 2, kn[1] + (e[1] - kn[1]) * u - 0.4, kn[0] + (e[0] - kn[0]) * u + 2, kn[1] + (e[1] - kn[1]) * u + 0.4], B[front ? 2 : 1], 0.8);
    c.save(); c.translate(e[0], e[1] + 2.6); c.rotate(fy < -1 ? Math.min(0.6, -fy * 0.06) * (fx < H[0] ? 1 : -0.5) : 0);
    lcPoly(c, [-2.5, -3.4, 1.6, -3.4, 4.2, -1.5, 5.2, 0, -2.6, 0], B[0]); lcPoly(c, [-1.6, -3.2, 1.4, -3.2, 3.8, -1.4, -1.8, -1.4], cols[1]); c.restore();
  };
  leg(-1.8, o.rx, o.ry, 0); leg(1.8, o.fx, o.fy, 1);
  // the other arm, when it is not on the hilt
  const grip = [hand[0] - Math.cos(sa) * 5 * k, hand[1] - Math.sin(sa) * 5], off = [o.bx + (grip[0] - o.bx) * o.two, o.by + (grip[1] - o.by) * o.two];
  const offArm = () => { const a = argLimb(c, o.two > 0.5 ? [far[0] + 4, far[1]] : far, off, 7.6, 1, 2.1, ph === 1 ? [O[0], O[1], O[2]] : ph === 2 ? [O[0], O[1], O[2]] : [W4[0], W4[1], W4[2]]), h = a[1]; lcDot(c, h[0], h[1], 1.9, C.belt); lcDot(c, h[0] + 0.2, h[1] - 0.2, 1.4, C.hand); if (o.two < 0.4) for (const q of [-1, 0, 1]) lcLine(c, [h[0] + q * 0.9, h[1] + 0.6, h[0] + q * 1.1 + 0.3, h[1] + 2.8 - Math.abs(q) * 0.5], C.hand, 0.9); };
  if (o.two <= 0.5) offArm();
  // the coat below the belt: it follows the legs and swings behind them
  const hem = ph === 1 ? -4.6 : -8, drop = Math.max(5, hem - H[1]), fr = Math.max(H[0] + 5.6, Math.max(o.fx, o.rx) * 0.62 + 3.6) - fl * 1.4, bk = Math.min(H[0] - 6.4, Math.min(o.fx, o.rx) * 0.62 - 3.6) - Math.max(-0.4, fl) * 7, pts = [], n = 8;
  for (let i = 0; i <= n; i++) { const u = i / n, x = fr + (bk - fr) * u + wv(i, 0.7), y = Math.min(-0.8, H[1] + drop * (1 - Math.max(0, fl) * 0.16 * u) + wv(i + 3, 0.5) + Math.sin(u * Math.PI) * 0.8); pts.push([x, y]); }
  const panel = (a, b, col, tear, lift = 0) => { const P = [...at(5 - a / n * 10, 0.04), ...at(5 - b / n * 10, 0.04)]; for (let i = b; i >= a; i--) { const [x, y] = pts[i]; P.push(x, Math.min(-0.5, y - lift)); if (i > a) P.push((x + pts[i - 1][0]) / 2, y - lift - tear * (0.55 + (i * 5 % 4) / 4)); } lcPoly(c, P, col); };
  if (ph === 1) { panel(0, n, O[0], 1.2); panel(0, 3, O[2], 1.2, 0.5); panel(4, n, O[1], 1.4, 0.6); panel(5, 7, O[2], 1.6, 1.2); panel(0, 1, O[3], 1, 1); }
  else { panel(3, n, O[0], 4.6); panel(0, 1.99 | 0, O[1], 4); panel(3, 6, O[1], 5, 0.6); panel(4, 7, O[2], 5, 1.4); panel(6, n, O[1], 4.4, 1); panel(0, 1, O[2], 3.6, 1); }
  for (const i of ph === 1 ? [1, 2, 5, 6, 7] : [1, 4, 5, 7]) { const [a, b] = at(5 - i / n * 10, 0), [x, y] = pts[i]; lcLine(c, [a, b + 1, (a + x) / 2 + fl, (b + y) / 2, x, y - 3.4], O[i % 2 ? 3 : 1], 0.8); }
  if (ph === 1) lcLine(c, [...at(1.6, 0), pts[3][0], pts[3][1] - 0.6], O[0], 1);
  // the chest, the strap and the belt with its buckle
  lcPoly(c, [...at(-5, -0.06), ...at(5, -0.06), ...at(5.6, 0.6), ...at(6, 1), ...at(-6, 1), ...at(-5.6, 0.6)], O[1]); lcPoly(c, [...at(-0.6, 0), ...at(4.2, 0), ...at(4.8, 0.9), ...at(0.4, 0.9)], O[2]); lcPoly(c, [...at(2.4, 0.04), ...at(4, 0.04), ...at(4.6, 0.8), ...at(3, 0.8)], O[3]);
  lcLine(c, [...at(0, 0.9), ...at(0.2, 0)], O[0], 0.8); if (ph > 1) { lcLine(c, [...at(-4.4, 0.85), ...at(3.6, 0.1)], C.belt, 1.7); lcLine(c, [...at(-4.2, 0.9), ...at(3.8, 0.15)], W4[1], 0.5); }
  lcLine(c, [...at(-5.2, 0), ...at(5.2, 0)], C.belt, 2.7); lcLine(c, [...at(-5, 0.07), ...at(5, 0.07)], O[2], 0.5); { const [x, y] = at(1.4, 0); lcPoly(c, [x - 1.9, y - 1.9, x + 1.9, y - 1.9, x + 1.9, y + 1.9, x - 1.9, y + 1.9], C.metal[1]); lcPoly(c, [x - 0.9, y - 0.9, x + 0.9, y - 0.9, x + 0.9, y + 0.9, x - 0.9, y + 0.9], C.belt); } lcLine(c, [...at(-1.6, -0.06), at(-1.6, 0)[0] - fl * 1.4 - 0.4, H[1] + 7 + wv(1, 0.4)], C.belt, 1.4);
  // the head
  c.save(); c.translate(S[0] + 0.4 + o.ln * 0.12, S[1] - 0.6); c.rotate(o.nd * 0.55 + o.ln * 0.014);
  if (ph < 3) {
    const t = -1.6 - fl * 1.6 + wv(2, 0.4);   // the point of the hood leans back as he moves
    lcPoly(c, [-4.8, 2, -4.6, -4, -3, -8, t - 0.5, -13.6, t + 0.9, -13.8, 2.6, -8.6, 4.7, -5, 4.6, 2], O[0]); lcPoly(c, [-3.9, 2, -3.8, -4, -2.4, -7.6, t, -13.2, 1.8, -8.4, 3.9, -4.9, 3.8, 2], O[ph === 1 ? 2 : 1]); lcPoly(c, [0.4, 2, 0.6, -6, t + 0.6, -13, 2.2, -8.2, 4.1, -4.9, 3.9, 2], O[ph === 1 ? 3 : 2]);
    lcLine(c, [-2.6, 1, -2.4, -5, t, -11.6], O[1 - (ph > 1)], 0.7); lcLine(c, [1, -6.8, 2.5, -7.4, 4.1, -5.2], O[4], 0.6);
    lcLine(c, [0.2, -4.3, 4.3, -4.1], "#050203", 1.7); lcLine(c, [2.7, -4, 2.7, 0.4], "#0a0506", 0.9); lcLine(c, [2.5, -4.2, 3.7, -4.15], C.eye, 0.7);
    if (ph === 1) for (const y of [-1.6, 0]) lcLine(c, [1.4, y, 3.9, y + 0.1], O[1], 0.6); else lcLine(c, [-0.4, -1, 1.2, 0.6], "#5c0a16", 1.1);
  } else {
    const hair = (pts2, a, b, w) => { lcPoly(c, pts2(w), a); lcPoly(c, pts2(w * 0.45), b); }, lock = (x, y, len, d, w, a = "#150a0e", b = "#3c1c24") => hair(q => { const ex = x - Math.cos(d) * len - fl * len * 0.5 + wv(x + y, 0.7), ey = y + Math.sin(d) * len * (1 - Math.min(0.7, Math.abs(fl) * 0.4)) + wv(y, 0.5), mx = (x + ex) / 2 - 0.6, my = (y + ey) / 2 - 1.4; return [x - q * 0.4, y - q, mx, my - q, ex, ey, mx, my + q, x + q * 0.4, y + q]; }, a, b, w);
    for (const [x, y, l, d, w] of [[-1, -8, 10, 0.25, 1.9], [-2, -6, 11.5, 0.7, 2], [-2, -3.4, 10, 1.05, 2], [0, -9.4, 8.5, -0.25, 1.7]]) lock(x, y, l, d, w);
    lcPoly(c, [-1.6, 2, -1.4, -2, 2, -2, 2.2, 2], C.arm[0]);
    lcPoly(c, [-2.4, -3, -2.2, -7.4, 0, -9.2, 3, -8.8, 3.9, -6.2, 4.7, -4.3, 3.9, -3.8, 3.7, -1.6, 2.2, -0.4, 0.4, -0.9], C.arm[1]); lcPoly(c, [0.8, -3, 1, -7.6, 3, -8, 3.7, -6.2, 4.4, -4.4, 3.6, -3.9, 3.4, -2, 2.2, -1], C.arm[2]);
    lcLine(c, [1, -6.5, 3.6, -6], "#2a1014", 1); lcDot(c, 2.9, -5.4, 0.75, C.eye); lcLine(c, [2.2, -2.5, 3.6, -2.4], "#4a1a1c", 0.7); lcLine(c, [1.2, -7.6, 1.8, -4, 1.2, -2.2], "#a83038", 0.7);
    for (const [x, y, l, d, w] of [[2.8, -8.4, 7, -0.05, 1.9], [1, -9, 7, 0.35, 1.9], [-0.6, -6.6, 8, 0.95, 1.5]]) lock(x, y, l, d, w, "#1c0d12", "#54282f");
    lcPoly(c, [1.4, -9.6, 4.4, -9, 5.2, -5.6, 3.8, -7.4, 2, -7.8], "#1c0d12"); lcLine(c, [2, -9.2, 4.2, -8.2], "#6c3a40", 0.6); lcPoly(c, [-0.4, -9, 1, -12, 1.6, -9.2, 3.2, -11.2, 3.2, -8.6], "#1c0d12");
  }
  c.restore();
  // the shawl over the shoulders, its folds, and the end that hangs down
  const sw = wv(1, 0.6) - fl * 1.5, rag = ph === 1 ? 1 : 2.4;
  lcPoly(c, [S[0] - 8, S[1] + 4.6, S[0] - 6.6, S[1] - 0.4, S[0] - 3, S[1] - 2.6, S[0] + 3.4, S[1] - 2.4, S[0] + 7, S[1] + 0.2, S[0] + 7.6, S[1] + 4.2, S[0] + 5.4, S[1] + 4.2 + rag, S[0] + 3.4, S[1] + 4.4, S[0] + 0.8, S[1] + 6 + rag, S[0] - 2, S[1] + 5, S[0] - 4.6, S[1] + 6.4 + rag, S[0] - 6.4, S[1] + 4.8], W4[0]);
  lcPoly(c, [S[0] - 7, S[1] + 3.8, S[0] - 5.8, S[1], S[0] - 2.6, S[1] - 2, S[0] + 3, S[1] - 1.8, S[0] + 6.2, S[1] + 0.6, S[0] + 6.6, S[1] + 3.4, S[0] + 3, S[1] + 3.8, S[0] + 0.6, S[1] + 5.2 + rag * 0.5, S[0] - 3.4, S[1] + 4.6], W4[1]);
  lcPoly(c, [S[0] - 1, S[1] - 1.6, S[0] + 3, S[1] - 1.6, S[0] + 6, S[1] + 0.8, S[0] + 6, S[1] + 2.8, S[0] + 2, S[1] + 2.4], W4[2]);
  for (const [y, col] of [[0, W4[3]], [1.9, W4[0]], [3.2, W4[2]]]) lcLine(c, [S[0] - 5.4, S[1] + y + 0.6, S[0] - 0.6, S[1] + y + 1.5, S[0] + 5, S[1] + y * 0.8 + 0.3], col, 0.8);
  lcPoly(c, [S[0] - 5.6, S[1] + 3, S[0] - 2.6, S[1] + 3.6, S[0] - 4 + sw, S[1] + 12 + rag, S[0] - 5.4 + sw, S[1] + 10, S[0] - 7 + sw, S[1] + 11.6], W4[1]); lcLine(c, [S[0] - 4.4, S[1] + 4, S[0] - 5.4 + sw, S[1] + 10], W4[2], 0.8);
  // the sword arm: bandaged, in mail, or bare
  if (o.two > 0.5) offArm();
  const arm = argLimb(c, near, hand, Math.max(7.6, Math.hypot(hand[0] - near[0], hand[1] - near[1]) / 2 + 0.05), 1, ph === 2 ? 2.5 : 2.3, C.arm), [jn, e] = arm;
  const across = (a, b, u, col, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 2.2, ny = (b[0] - a[0]) / l * 2.2, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; lcLine(c, [x - nx, y - ny, x + nx + 0.7, y + ny + 0.5], col, w); };
  if (ph === 1) { for (const u of [0.3, 0.62, 0.95]) { across(near, jn, u, "#6a584c", 0.8); across(jn, e, u, "#6a584c", 0.8); } } else if (ph === 2) { lcDot(c, jn[0], jn[1], 2.4, "#8a7a86"); lcDot(c, jn[0], jn[1], 1.2, "#3a2e36"); for (const u of [0.4, 0.75]) across(jn, e, u, "#1a141c", 0.8); } else { for (const u of [0.25, 0.55, 0.85]) across(jn, e, u, "#7a1a26", 0.9); lcPoly(c, [near[0] - 2.8, near[1] - 2, near[0] + 2.8, near[1] - 2, jn[0] + 2, jn[1] - 0.6, jn[0] + 0.4, jn[1] - 2, jn[0] - 1.6, jn[1]], W4[1]); }
  lcDot(c, near[0], near[1] - 0.4, 2.9, W4[1]); lcDot(c, near[0] + 0.3, near[1] - 0.9, 2, W4[2]);
  if (!behind) sword();
  lcDot(c, e[0], e[1], 2.2, C.belt); lcDot(c, e[0] + 0.1, e[1] - 0.1, 1.7, ph === 1 ? C.arm[1] : C.hand); lcLine(c, [e[0] - 1, e[1] - 0.8, e[0] + 1.2, e[1] - 0.6], C.arm[2], 0.6);
  c.restore();
}
function argArt(key, ph, o) {   // placed like any 64-unit figure, feet at (32, 62), so that ds() and the scenes can use it as it is
  const s = mkSprite(key, 180, 96, ARG_AX, ARG_AY, c => { argPaint(c, o, ph); return [8, 46]; }, ARG_LOOK);
  if (!s.ag) { s.ag = 1; s.bx -= ARG_AX - 32; s.by -= ARG_AY - 62; }
  return s;
}
function mkArg(ph, pose, f) { const T = AP[pose] || AP.idle, i = ((f % T.length) + T.length) % T.length; return argArt("A" + ph + pose + i, ph, T[i]); }
// Any pose at all, kept while it is in use. What is asked for is rounded a little, so that the same moment of a movement is painted once.
const ARG_LRU = [], ARG_KEYS = Object.keys(ARG_P0);
function argPic(ph, o) {
  const q = {}; let key = "AG" + ph;
  for (const k of ARG_KEYS) { const m = k === "sa" ? 16 : k === "nd" ? 8 : k === "sp" ? 10 : k === "fl" ? 6 : k === "ph" ? 8 / (Math.PI * 2) : k === "gl" || k === "bury" ? 1 : k === "two" ? 4 : 2; let v = Math.round(o[k] * m); if (k === "ph") v = (v % 8 + 8) % 8; q[k] = v / m; key += "," + v; }
  if (!SC[key]) { ARG_LRU.push(key); if (ARG_LRU.length > 420) delete SC[ARG_LRU.shift()]; }
  return argArt(key, ph, q);
}
const argStill = (ph, k, t) => argPic(ph, { ...argAt(ARG_K[k], t), ph: t * 0.11 });   // a moment of a movement, for the scenes

// ---------- as he is seen in the fight ----------
// Nothing here changes the fight: it reads where the engine is in a move and paints that moment.
function argTime(e) {   // how far he is in his move, in pictures
  const M = ARG_M[e.mv], i = e.mi, tel = M.tel ? M.tel.includes(i) : i < (M.hit || 0);
  if (M.air === i) return i + (e.mv === "leapslam" ? Math.max(0.05, Math.min(0.99, (e.vy + 9.5) / 19)) : Math.min(0.99, e.mt / 20));
  if (M.hold === i) return i + Math.min(0.99, e.mt / 40);
  return i + Math.min(0.999, e.mt / Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && tel ? 0.72 : 1))));
}
function argWants(e, A) {   // [which movement, its pose now, over how many steps he flows into it]
  const since = k => { if (A.ck !== k) { A.ck = k; A.ct = tm; } return tm - A.ct; };
  if (e.stagger > 0) { const t = since("hurt"), o = argAt(ARG_K.hurt, t); if (t > 32) { const s = Math.sin((t - 32) / 46 * Math.PI * 2); o.ln += s * 0.7; o.hy += s * 0.5; } return ["hurt", o, 3]; }
  if (e.mv && ARG_K[e.mv]) { A.ck = ""; return [e.mv, argAt(ARG_K[e.mv], argTime(e)), ARG_M[e.mv].def || e.ripOn ? 3 : 5]; }
  if (e.hurtT > 0) return ["flinch", argAt(ARG_K.flinch, 8 - e.hurtT), 2];
  if (e.y < G) return ["fall", argAt(ARG_K.fall, since("fall")), 4];
  if (e.am === "guard") A.df = tm;
  if (A.df != null && tm - A.df < 26) return ["deflect", argAt(ARG_K.deflect, tm - A.df), 2];
  if (e.rg && !A.rg) { A.rg = 1; A.rt = tm; }
  const v = Math.abs(A.v), go = v > 1.55 ? "run" : v > 0.15 ? "walk" : "";
  if (A.rt != null && tm - A.rt < 50 && !go) return ["rage", argAt(ARG_K.rage, tm - A.rt), 6];
  A.ck = "";
  if (go) return [go, argGait({ ...ARG_P0, run: 0 }, go, A.w), 9];
  return ["idle", argIdle(tm), 10];
}
function argFeet(e, A, o) {   // a foot that is down stays where it is in the world; when the body has gone too far from it, it takes a step
  const d = A.d, free = e.y < G || Math.abs(d) > 9 * Math.max(1, A.dt) || A.f !== e.f || !A.ft;
  if (free) { A.ft = [o.fx, o.rx].map(x => ({ w: e.x + e.f * x, t: -1 })); return; }
  [["fx", "fy"], ["rx", "ry"]].forEach(([x, y], i) => {
    const q = A.ft[i], want = e.x + e.f * o[x], gap = Math.abs(want - q.w);
    if (o[y] < -0.8) { q.w = want; q.t = -1; return; }
    if (q.t < 0 && gap > 3.5 && (A.ft[1 - i].t < 0 || gap > 9)) { q.t = tm; q.a = q.w; }
    if (q.t >= 0) { const u = Math.min(1, (tm - q.t + 1) / (gap > 12 ? 4 : 6)), s = u * u * (3 - 2 * u); q.w = q.a + (want - q.a) * s; o[y] = -Math.sin(u * Math.PI) * 3; if (u >= 1) q.t = -1; }
    o[x] = Math.max(o.hx - 21, Math.min(o.hx + 21, (q.w - e.x) * e.f));
  });
}
function argFigure(e) {   // his picture for this frame
  const A = e.agd || (e.agd = { x: e.x, tm: tm - 1, w: 0, v: 0, d: 0, dt: 1, f: e.f, fl: 0.35, fv: 0, tr: [], t0: 0 });
  if (A.tm === tm && A.s) return A.s;
  const dt = A.dt = Math.max(0, tm - A.tm), d = A.d = e.x - A.x; A.x = e.x; A.tm = tm;
  const jump = Math.abs(d) > 14 * Math.max(1, dt);
  if (dt && !jump) A.v = A.v * 0.5 + d / dt * 0.5; else if (jump) A.v = 0;
  const [pose, par, n] = argWants(e, A), gait = pose === "run" || par.run ? "run" : "walk";
  if (!jump) { const q = ARG_GAIT[gait]; A.w = ((A.w + d * e.f * q[1] / q[0]) % 1 + 1) % 1; }
  let o = par; if (par.run) argGait(o, "run", A.w, 1);
  if (A.pose !== pose || e.mv && e.mi < A.mi) { A.from = A.o && dt < 12 && !(jump && e.mv) ? A.o : null; A.t0 = tm; A.pose = pose; }   // one movement flows into the next
  A.mi = e.mi;
  if (A.from) { const u = (tm - A.t0 + 1) / n; if (u < 1) o = argMix(A.from, par, u * u * (3 - 2 * u)); else A.from = null; }
  if (!par.run && pose !== "walk" && pose !== "run") argFeet(e, A, o); else A.ft = [o.fx, o.rx].map(x => ({ w: e.x + e.f * x, t: -1 }));
  A.f = e.f;
  const want = o.fl + Math.max(-0.5, Math.min(0.6, A.v * e.f * 0.07)) + (e.vy ? -Math.max(-0.5, Math.min(0.5, e.vy * 0.05)) : 0);   // the cloth follows late, and overshoots a little
  for (let i = 0; i < Math.min(4, dt); i++) { A.fv = (A.fv + (want - A.fl) * 0.14) * 0.8; A.fl += A.fv; }
  A.o = { ...o, sp: Math.atan2(Math.sin(o.sp), Math.cos(o.sp)) };
  // where the blade is, for the stroke of light behind it
  const k = Math.cos(o.sp), sa = argSa(o, o.ay), sx = o.hx + o.ln, hx = sx + (o.ax - sx) * k;
  if (jump) A.tr = [];
  A.tr = A.tr.filter(q => tm - q.t < 9); A.tr.push({ t: tm, x: e.x + e.f * hx, y: e.y + o.ay + Math.sin(o.sp) * 3, a: sa, k: k * e.f });
  const beat = (tm / (e.mv || e.stagger > 0 ? 2 : 3)) | 0;   // a new picture every second step in a fight move, every third at rest and on foot; at once when a blow lands
  if (!A.s || beat !== A.pt || A.pp !== pose || A.pi !== e.mi) { A.pt = beat; A.pp = pose; A.pi = e.mi; A.s = argPic(e.arg, { ...o, fl: Math.max(-1.1, Math.min(1.7, A.fl)), ph: tm * 0.105 }); }
  return A.s;
}
function argSweep(e) {   // the air the blade has gone through
  const A = e.agd; if (!A || A.tr.length < 2) return;
  const col = ARG_R[e.arg].trail, P = [];
  for (let i = 1; i < A.tr.length; i++) { const a = A.tr[i - 1], b = A.tr[i]; for (let j = i > 1 ? 1 : 0; j <= 4; j++) { const u = j / 4, g = a.a + (b.a - a.a) * u, k = a.k + (b.k - a.k) * u, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u; P.push({ t: a.t + (b.t - a.t) * u, x, y, tx: x + Math.cos(g) * ARG_LEN * k, ty: y + Math.sin(g) * ARG_LEN }); } }
  X.save(); X.fillStyle = col;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i]; if (Math.hypot(b.tx - a.tx, b.ty - a.ty) < 1.7 || Math.abs(b.y - a.y) > 30) continue;
    const q = 1 - (tm - b.t) / 9; if (q <= 0) continue;
    const m = 0.5 + 0.4 * (1 - q); X.globalAlpha = 0.36 * q * q;
    X.beginPath(); X.moveTo(a.tx, a.ty); X.lineTo(b.tx, b.ty); X.lineTo(b.x + (b.tx - b.x) * m, b.y + (b.ty - b.y) * m); X.lineTo(a.x + (a.tx - a.x) * m, a.y + (a.ty - a.y) * m); X.fill();
  }
  X.restore();
}
function argGone(e) {   // he vanishes: what is left of him breaks up where he stood
  const A = e.agd; if (!A) return;
  if (e.hid && !A.hid && A.s) A.ghost = { s: A.s, x: A.x, y: e.y, f: A.f, t: tm };
  if (!e.hid && A.hid) A.back = tm;
  A.hid = e.hid ? 1 : 0;
  const g = A.ghost; if (!g) return; const u = (tm - g.t) / 12; if (u >= 1 || u < 0) { A.ghost = null; return; }
  X.save(); for (let i = 0; i < 4; i++) { X.globalAlpha = (1 - u) * 0.5; ds(g.s, g.x + Math.cos(i * 1.57 + 0.7) * u * 9, g.y + Math.sin(i * 1.57 + 0.7) * u * 5 - u * 4, g.f, 1); } X.restore();
}
const argFade = e => { const A = e.agd; return A && A.back != null && tm - A.back < 4 ? 0.45 + 0.14 * (tm - A.back) : 1; };

// ===== Midas: gold-bound king. Phase 1 = gaunt human form (2 arms), phase 2 = monstrous six-armed form =====
// Arm angles are radians from +x (he faces right), y points down. Each arm = [upper-arm angle, forearm angle].
// P1 arms: [front, back]. P2 arms: front top/mid/low (0-2) then back top/mid/low (3-5).
const MD_C = [null,
  { skin: "#9a857a", sk2: "#6f5b52", robe: "#2b2236", rb2: "#44385a", dark: "#110b16", gold: "#cfa72c", gd2: "#8a6a1c", gl: "#ffe58a", eye: "#ffe58a" },
  { skin: "#86705f", sk2: "#5d4a40", bone: "#b3a18c", robe: "#241c2c", rb2: "#3b2f49", dark: "#0f0a13", gold: "#d9ac2a", gd2: "#8f6c1a", gl: "#fff2a6", eye: "#fff2a6" }
];

const MD_P = [null, (() => {
  const F = (bob, lean, cr, arms, x = {}) => ({ bob, lean, cr, arms, lg: 0, gl: 0, hold: -1, ...x });
  const walk = [];
  for (let k = 0; k < 5; k++) { const q = Math.sin(k / 5 * 6.283); walk.push(F(-Math.abs(q) * 1.2, 1.5, 0, [[1.35 + q * 0.4, 1.5 + q * 0.35], [1.85 - q * 0.4, 1.75 - q * 0.35]], { lg: q })); }
  return {
    idle: [0, 1, 2, 1].map(k => F(-k * 0.4, k * 0.2, 0, [[1.35 - k * 0.03, 1.5], [1.85 + k * 0.04, 1.75]])),
    walk,
    hurt: [F(-0.5, -3, 0, [[2.3, 2.9], [2.7, 2.5]]), F(0, -4, 1, [[2.5, 3.0], [2.9, 2.6]])],
    // reach down, grip the floor (turns to gold), lift the chunk, wind back, hurl
    gather: [F(0, 3, 5, [[0.95, 1.4], [1.9, 1.7]]), F(0.5, 4, 7, [[0.8, 1.3], [1.9, 1.8]], { gl: 1 }),
             F(-0.5, 0, 3, [[-0.2, -1.1], [1.85, 1.7]], { gl: 1, hold: 0 }), F(-1, -3, 0, [[-0.6, -1.25], [2.0, 2.3]], { hold: 0 }),
             F(1, 5, 1, [[0.1, 0.0], [1.9, 1.6]])],
    // cock back, then four fast jabs alternating hands, recover
    punch: [F(0, -3, 0, [[2.0, 2.7], [2.4, 2.0]]), F(0, 4, 0, [[0.0, 0.0], [2.4, 2.2]]), F(0, 4, 0, [[1.8, 2.5], [0.05, 0.05]]),
            F(0, 5, 0, [[0.0, -0.05], [2.2, 2.2]]), F(0, 5, 0, [[1.8, 2.4], [0.0, 0.0]]), F(0.5, 2, 0, [[1.4, 1.6], [1.7, 1.7]]),
            // 6..13: wind-up, hit, four times. The striking fist goes far back, then straight out.
            F(0, -3, 1, [[3.1, 2.85], [1.0, -0.5]], { tw: -1, lg: -0.4 }), F(0.5, 5, 3, [[0.0, -0.02], [2.3, 1.2]], { tw: 1.5, lg: 0.8 }),
            F(0, -2, 1, [[1.0, -0.5], [3.1, 2.85]], { tw: 1, lg: -0.4 }), F(0.5, 6, 3, [[2.3, 1.2], [-0.1, -0.08]], { tw: -1.5, lg: 0.8 }),
            F(0, -3, 2, [[3.35, 3.0], [1.0, -0.5]], { tw: -1, lg: -0.4 }), F(1, 5, 4, [[0.15, 0.1], [2.3, 1.2]], { tw: 1.5, lg: 0.8 }),
            F(0, -2, 2, [[1.0, -0.5], [3.35, 3.0]], { tw: 1, lg: -0.4 }), F(1, 6, 4, [[2.3, 1.2], [0.1, 0.08]], { tw: -1.5, lg: 0.8 })],
    slam: [F(-1, -3, 0, [[-1.6, -1.25], [-1.9, -1.4]]), F(-1.5, -4, -1, [[-1.7, -1.3], [-2.0, -1.5]]),
           F(1, 8, 10, [[1.05, 1.25], [0.95, 1.15]]), F(0, 2, 3, [[1.3, 1.5], [1.6, 1.6]]),
           // 4, 5: the arms come down
           F(-1, 0, 1, [[-0.75, -0.45], [-0.95, -0.65]]), F(0, 5, 5, [[0.15, 0.45], [0.0, 0.3]])]
  };
})(), (() => {
  const F = (bob, lean, cr, arms, x = {}) => ({ bob, lean, cr, arms, lg: 0, gl: 0, hold: -1, ...x });
  const B = [[-1.0, -0.6], [0.05, 0.5], [0.85, 1.25], [-2.2, -2.7], [3.0, 2.6], [2.3, 1.9]];
  const sway = (s, m = 0.1) => B.map(([a, b], i) => [a + s * m * (i & 1 ? 1 : -1), b + s * m * (i & 1 ? -1 : 1)]);
  const walk = [];
  for (let k = 0; k < 5; k++) { const q = Math.sin(k / 5 * 6.283); walk.push(F(-Math.abs(q) * 1.4, 2, 0, sway(q, 0.3), { lg: q })); }
  const R = [[2.1, 2.7], [2.4, 2.9], [2.3, 2.8], [2.4, 2.8], [2.7, 3.0], [2.5, 2.9]];      // curled-back fists
  const E = [[0.0, 0.0], [0.05, 0.1], [0.3, 0.3], [-0.2, -0.1], [0.2, 0.2], [0.5, 0.5]];    // extended strikes
  const order = [0, 3, 1, 4, 2, 5], punch = [F(0, -4, 1, R)];
  for (let j = 0; j < 6; j++) {
    const a = R.map(v => v.slice()), prev = order[j - 1], cur = order[j];
    if (prev !== undefined) a[prev] = [E[prev][0] * 0.5 + R[prev][0] * 0.5, E[prev][1] * 0.5 + R[prev][1] * 0.5];
    a[cur] = E[cur];
    punch.push(F(-(j & 1) * 0.8, 5, 1, a));
  }
  punch.push(F(0.5, 2, 0, sway(0, 0)));
  // 8..19: wind-up, hit for each of the six arms in turn, each at its own height; the other arms hold a tight guard
  const G6 = [[2.0, -0.4], [2.1, 0.1], [2.0, 0.7]], W = [[3.75, 3.2], [3.4, 2.75], [2.55, 2.35]];
  const HIT = [[-0.42, -0.36], [0.02, 0.0], [0.55, 0.38], [-0.7, -0.45], [0.2, 0.12], [0.8, 0.5]];
  for (const i of order) {
    const front = i < 3, row = i % 3, side = front ? 1 : -1, guard = () => [...G6, ...G6].map(v => v.slice());
    const wind = guard(), hit = guard();
    wind[i] = W[row]; hit[i] = HIT[i];
    punch.push(F(0, -2, row, wind, { tw: -0.5 * side, lg: -0.4 }), F(0.3 * row, 3, row * 2, hit, { tw: side, lg: 0.8 }));
  }
  const up = [[-1.0, -1.35], [-1.6, -1.7], [-0.5, -1.0], [-1.5, -1.9], [-2.2, -2.3], [-0.9, -1.5]];
  return {
    idle: [0, 1, 2, 1].map(k => F(-k * 0.5, k * 0.3, 0, sway([0, 1, 0, -1][k]))),
    walk,
    hurt: [F(-0.5, -3, 0, [[-2.4, -2.8], [2.6, 3.0], [2.2, 2.6], [-2.6, -3.0], [3.0, 2.7], [2.5, 2.2]]), F(0, -4, 1, [[-2.6, -3.0], [2.8, 3.1], [2.4, 2.8], [-2.8, -3.1], [3.1, 2.8], [2.6, 2.4]])],
    // gather gold from the floor with many hands, raise it, then hurl in two volleys
    volley: [F(0, 3, 4, [[0.6, 1.2], [0.9, 1.35], [1.1, 1.4], [2.5, 2.0], [2.3, 1.8], [2.1, 1.7]], { gl: 1 }),
             F(-1, 0, 1, [[-0.7, -1.1], [-0.4, -0.8], [-0.15, -0.5], [-2.0, -2.2], [-2.5, -2.1], [3.0, 2.5]], { gl: 1 }),
             F(-1.5, -3, 0, [[-0.8, -1.2], [-0.55, -0.95], [-0.3, -0.7], [-1.7, -1.9], [-2.2, -1.9], [-0.9, -1.2]], { gl: 2 }),
             F(1, 5, 1, [[-0.15, -0.05], [0.05, 0.1], [0.25, 0.3], [-0.5, -0.3], [0.3, 0.4], [0.6, 0.7]]),
             F(0.5, 3, 0, sway(0, 0))],
    punch, 
    slam: [F(-1, -3, 0, up), F(-3, -4, -1, up),
           F(1, 8, 10, [[1.35, 1.45], [0.85, 0.85], [0.6, 0.5], [1.3, 1.4], [0.9, 0.85], [0.65, 0.55]]), F(0, 2, 3, sway(0, 0)),
           // 4, 5: the arms come down
           F(-1, 0, 2, [[-0.45, -0.6], [-0.9, -1.0], [0.0, -0.4], [-0.8, -1.1], [-1.4, -1.5], [-0.3, -0.8]]),
           F(0, 5, 6, [[0.5, 0.55], [0.2, 0.15], [0.45, 0.35], [0.3, 0.35], [0.0, -0.05], [0.55, 0.45]])],
    reach: [F(0, -5, 2, [[2.3, 3.0], [2.5, 3.0], [2.2, 2.9], [2.6, 3.0], [2.9, 2.8], [2.4, 2.2]]),
            F(0, 6, 1, [[-0.05, 0.0], [0.1, 0.05], [0.35, 0.2], [-0.9, -0.3], [-0.5, -0.1], [0.5, 0.4]])],
    hold: [F(0, 5, 2, [[-0.1, 0.05], [0.1, 0.1], [0.4, 0.2], [-1.8, -1.2], [-1.4, -0.9], [-1.0, -0.6]]),
           F(-1, 5, 3, [[-0.15, 0.0], [0.05, 0.05], [0.45, 0.25], [-1.9, -1.3], [-1.5, -1.0], [-1.1, -0.7]])]
  };
})()];

function mdArm(c, x, y, a, u, fl, w, col, C, ph, glow) {
  const ex = x + Math.cos(a[0]) * u, ey = y + Math.sin(a[0]) * u, hx = ex + Math.cos(a[1]) * fl, hy = ey + Math.sin(a[1]) * fl;
  ln(c, x, y, ex, ey, w, col); ln(c, ex, ey, hx, hy, w - 0.4, col);
  const band = (px, py, ang) => { const nx = -Math.sin(ang) * (w / 2 + 0.7), ny = Math.cos(ang) * (w / 2 + 0.7); ln(c, px - nx, py - ny, px + nx, py + ny, 1.6, C.gold); };
  band(ex + Math.cos(a[1]) * fl * 0.55, ey + Math.sin(a[1]) * fl * 0.55, a[1]);
  if (ph === 2) band(x + Math.cos(a[0]) * u * 0.5, y + Math.sin(a[0]) * u * 0.5, a[0]);
  if (ph === 1) { rc(c, C.sk2, hx - 1.7, hy - 1.7, 3.4, 3.4); rc(c, C.gd2, hx - 1.7, hy - 0.4, 3.4, 1); }
  else {
    for (const d of [-0.6, 0, 0.6]) {
      const tx = hx + Math.cos(a[1] + d) * 5, ty = hy + Math.sin(a[1] + d) * 5;
      ln(c, hx, hy, tx, ty, 1.5, col); ln(c, tx, ty, tx + Math.cos(a[1] + d * 2.1) * 2.2, ty + Math.sin(a[1] + d * 2.1) * 2.2, 1.1, col);
    }
  }
  if (glow) { c.fillStyle = C.gd2; c.beginPath(); c.arc(hx, hy, 2.2 + glow * 1.6, 0, 7); c.fill(); c.fillStyle = C.gl; c.beginPath(); c.arc(hx, hy, 1.2 + glow * 0.8, 0, 7); c.fill(); }
  return [hx, hy];
}

function mdChunk(c, x, y, C) {
  pg(c, C.gd2, x - 5, y + 1, x - 3, y - 5, x + 3, y - 5.5, x + 6, y - 1, x + 3, y + 4.5, x - 3, y + 4);
  pg(c, C.gold, x - 3.5, y, x - 2, y - 3.5, x + 2, y - 3.5, x + 4, y - 0.5, x + 2, y + 2.5, x - 2, y + 2.5);
  rc(c, C.gl, x - 1.5, y - 2.5, 2.5, 1.2);
}

function mkMid(ph, pose, f) {
  const tab = MD_P[ph][pose] || MD_P[ph].idle, n = tab.length, fi = ((f % n) + n) % n, q = tab[fi];
  return spr("M" + ph + pose + fi, c => {
    const C = MD_C[ph], cx = 30, p1 = ph === 1;
    const hip = (p1 ? 41 : 37) + q.cr, sy = hip - (p1 ? 17 : 16) + q.bob + q.cr * 0.3, sx = cx + q.lean, sw = q.lg * 3;
    const AL = p1 ? [11, 12, 3.2] : [10, 11, 3.8];
    // tw twists the torso: positive drives the front shoulder forward and the back one away, negative the reverse
    const tw = q.tw || 0, shoulder = i => p1 ? [sx + (i ? -2 - tw : 2 + tw), sy + 3] : [sx + (i > 2 ? -2 - tw : 2 + tw), sy + 0.5 + (i % 3) * 4.6];
    const arm = i => {
      const [ax, ay] = shoulder(i), back = i > (p1 ? 0 : 2);
      const h = mdArm(c, ax, ay, q.arms[i], AL[0], AL[1], AL[2], back ? C.sk2 : C.skin, C, ph, q.gl && !back ? q.gl : 0);
      if (q.hold === i) mdChunk(c, h[0] + 2, h[1] - 2, C);
    };
    if (p1) {
      arm(1);
      rc(c, C.skin, cx - 5 + sw, 59.5, 4, 2.5); rc(c, C.skin, cx + 2 - sw, 59.5, 4, 2.5);
      pg(c, C.robe, sx - 6.5, sy + 1, sx + 5.5, sy + 1, cx + 8 + sw * 0.4, 59, cx + 6, 62, cx + 3, 58.5, cx, 62, cx - 3, 58.5, cx - 6, 62, cx - 9 - sw * 0.4, 58, cx - 8, hip);
      pg(c, C.gd2, cx - 0.5, hip - 2, cx + 3.5, hip - 2, cx + 4.5, 60, cx + 1.5, 62, cx - 0.5, 59);
      ln(c, cx - 4, hip, cx - 6, 58, 1, C.dark); ln(c, cx + 6, hip, cx + 7, 58, 1, C.dark);
      pg(c, C.skin, sx - 3.8, sy + 1, sx + 3.8, sy + 1, sx + 0.5, sy + 9);
      ln(c, sx - 5, sy + 2, cx + 4, hip, 1, C.gold); ln(c, sx + 4, sy + 2, cx - 4, hip, 1, C.gold);
      rc(c, C.gd2, cx - 6, hip - 2, 12, 2); rc(c, C.gold, cx - 2, hip - 2.5, 4, 3.4); rc(c, C.dark, cx - 0.6, hip - 1.4, 1.2, 1.2);
      ln(c, sx - 3.5, sy + 0.5, sx + 3.5, sy + 1.5, 1.6, C.gold); ln(c, sx - 2, sy + 1.5, sx, sy + 6, 1, C.gold); ln(c, sx + 2, sy + 1.5, sx, sy + 6, 1, C.gold);
      rc(c, C.gold, sx - 7, sy + 1, 2.5, 4.5);
      ln(c, sx, sy + 1, sx + 2.5, sy - 3, 3, C.sk2);
      c.fillStyle = C.skin; c.beginPath(); c.arc(sx + 3.5, sy - 6, 4.3, 0, 7); c.fill();
      rc(c, C.dark, sx + 4.6, sy - 7.5, 3, 2.5); rc(c, C.eye, sx + 6.2, sy - 6.6, 1.2, 1);
      ln(c, sx + 5.8, sy - 4.5, sx + 6.2, sy + 1.5, 0.9, C.dark);
      arm(0);
    } else {
      arm(3); arm(4); arm(5);
      const L = 62.5 - hip;
      leg(c, cx - 2, hip, L, -0.08 + q.lg * 0.5, 2.6, C.sk2); leg(c, cx + 2, hip, L, 0.08 - q.lg * 0.5, 2.6, C.skin);
      for (const [x0, t] of [[cx - 2, -0.08 + q.lg * 0.5], [cx + 2, 0.08 - q.lg * 0.5]]) rc(c, C.gold, x0 + Math.sin(t) * L - 1.6, Math.min(62, hip + Math.cos(t) * L) - 6, 4, 1.6);
      pg(c, C.robe, cx - 7, hip - 2, cx + 7, hip - 2, cx + 11 + sw * 0.4, 56, cx + 8, 62, cx + 4.5, 56, cx + 1, 62, cx - 3, 55.5, cx - 6.5, 62, cx - 11 - sw * 0.4, 55);
      pg(c, C.rb2, cx - 1, hip - 2, cx + 3, hip - 2, cx + 4, 58, cx + 1, 61);
      rc(c, C.gold, cx - 7, hip - 3, 14, 2.2);
      ln(c, cx - 5, hip - 1, cx - 3, hip + 9, 0.9, C.gold); ln(c, cx + 5, hip - 1, cx + 3.5, hip + 8, 0.9, C.gold);
      pg(c, C.sk2, sx - 5, sy, sx + 5, sy, cx + 3.4, hip - 1, cx - 3.4, hip - 1);
      ln(c, sx, sy, cx, hip - 2, 1, C.bone);
      for (let k = 0; k < 4; k++) { rc(c, C.bone, sx - 4 + k * 0.15, sy + 1.2 + k * 3, 8, 1.1); rc(c, C.gold, sx - 3.2 + k * 0.15, sy + 1.9 + k * 3, 6.4, 1.1); }
      ln(c, sx - 5, sy + 0.5, sx + 5, sy + 0.5, 2, C.sk2);
      ln(c, sx - 4, sy + 1, cx - 3, hip, 0.9, C.gold); ln(c, sx + 4, sy + 1, cx + 3, hip, 0.9, C.gold);
      ln(c, sx + 0.5, sy, sx + 2.5, sy - 5, 3, C.sk2);
      c.fillStyle = C.bone; c.beginPath(); c.arc(sx + 3, sy - 9, 4.6, 0, 7); c.fill();
      rc(c, C.dark, sx + 3.4, sy - 10.8, 3.6, 2.8); rc(c, C.eye, sx + 5.6, sy - 9.9, 1.3, 1.1); rc(c, C.dark, sx + 3, sy - 6.8, 3, 2.8);
      arm(2); arm(1); arm(0);
    }
    return [0, hip];
  });
}

// ===== Virgil: bespoke boss sprite (variant 0 = the boss, 1 = his blue Echo) =====
// Authored facing right. The staff is held in his front hand; the tome floats beside him on dark tendrils.
// Each frame: bob/lean/cr (crouch) shift the body, sw sways the hem, gx/gy/t place the staff grip and tilt (ld 0 = base rests on the floor),
// oh = off-hand target (or null), bk = [x, y, rotation, open, glow] for the tome relative to his centre, bf = 1 draws the tome in front,
// eg lights the staff's eyes, tp phases the tendrils, wd/sq squash the whole figure (teleporting).
const VR_C = [
  { r1: "#2a2433", r2: "#3d3750", r3: "#544e69", r4: "#7d7592", skin: "#a79b97", sk2: "#7e7370", beard: "#cbc0bb", stf: "#4b3037", stf2: "#73505a", eye: "#e6dacb", pup: "#1a0f14", bk: "#4c3d48", bk2: "#8f7f7e", tend: "#5a4a70", glow: "#78b8ff", glow2: "#d4eaff", dark: "#0e0a12" },
  { r1: "#2d2c58", r2: "#4b4b88", r3: "#7c80c4", r4: "#bcc0ee", skin: "#b9bde8", sk2: "#8f93cc", beard: "#e4e6fb", stf: "#363468", stf2: "#5a58a0", eye: "#ffffff", pup: "#14122e", bk: "#4f7da6", bk2: "#a9c9e4", tend: "#6e6cb8", glow: "#a8ccff", glow2: "#ffffff", dark: "#0c0c22" }
];

const VR_P = (() => {
  const F = o => ({ bob: 0, lean: 0, cr: 0, sw: 0, hw: 0, gx: 11, gy: 13, t: 0.04, ld: 0, oh: null, bk: [-15, 2, -0.2, 1, 0], bf: 0, tp: 0, eg: 0, sq: 1, wd: 1, ...o });
  const idle = [], walk = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283, s = Math.sin(a);
    idle.push(F({ bob: -1 - s * 0.9, sw: s * 0.8, hw: a, tp: a, bk: [-15, 2 + Math.sin(a + 1.3) * 1.8, -0.2 + s * 0.06, 1, 0], eg: k === 4 ? 1 : 0 }));
    walk.push(F({ bob: -1 - Math.abs(s) * 1.1, lean: 1.8, sw: s * 2.6, hw: a * 2, tp: a * 2, t: 0.04 + s * 0.1, bk: [-17, 3 + s * 1.5, -0.35, 1, 0] }));
  }
  const up = { oh: [8, -6] };
  return {
    idle, walk,
    hurt: [F({ bob: 0, lean: -4, sw: -3, t: -0.25, gx: 9, eg: 2, bk: [-18, -1, -0.7, 1, 0] }), F({ bob: 1, lean: -5, cr: 1, sw: -4, t: -0.35, gx: 8, eg: 2, bk: [-19, 0, -0.8, 1, 0] })],
    // Attack 1: lift the tome, open it, thrust it forward and loose five bolts
    bolts: [F({ lean: -1, t: -0.3, bk: [-8, -1, -0.4, 1, 1], oh: [7, -2], eg: 1 }),
            F({ lean: -2, t: -0.4, bk: [3, -5, -0.1, 1, 1], oh: [10, -5], eg: 1, bf: 1 }),
            F({ lean: 3, t: -0.45, bk: [12, -2, 0.1, 1, 2], oh: [14, -2], eg: 2, bf: 1 }),
            F({ lean: 3, t: -0.45, bk: [13, -2, 0.1, 1, 2], oh: [14, -2], eg: 2, bf: 1 }),
            F({ lean: 2, t: -0.35, bk: [9, 0, 0, 1, 1], oh: [11, 0], eg: 1, bf: 1 }),
            F({ lean: 0, bk: [-4, 2, -0.2, 1, 0] })],
    // Attack 2: heave the staff overhead and drive it into the floor
    slam: [F({ lean: -2, gx: 8, gy: 4, t: -0.9, ld: 20, eg: 1, bk: [-14, -6, -0.5, 1, 1] }),
           F({ lean: -4, gx: 7, gy: 0, t: -1.25, ld: 20, eg: 2, bk: [-14, -9, -0.6, 1, 1] }),
           F({ lean: 4, cr: 3, gx: 14, gy: 12, t: -0.5, eg: 2, bk: [-13, 0, -0.3, 1, 1] }),
           F({ lean: 4, cr: 3, gx: 14, gy: 12, t: -0.5, eg: 2, bk: [-13, 0, -0.3, 1, 1] }),
           F({ lean: 1, cr: 1, gx: 12, gy: 13, t: -0.2, bk: [-14, 1, -0.2, 1, 0] })],
    // Attack 3: raise the tome high; light falls from above in sequence
    smite: [F({ lean: -1, t: -0.2, bk: [-5, -6, -0.3, 1, 1], oh: [5, -10], eg: 1 }),
            F({ lean: -2, t: -0.25, bk: [4, -17, 0, 1, 1], oh: [5, -14], eg: 1, bf: 1 }),
            F({ lean: -2, t: -0.25, bk: [5, -19, 0, 1, 2], oh: [6, -15], eg: 2, bf: 1 }),
            F({ lean: -1, t: -0.25, bk: [5, -18, 0.1, 1, 2], oh: [6, -14], eg: 2, bf: 1, bob: -1 }),
            F({ lean: -2, t: -0.25, bk: [5, -20, -0.1, 1, 2], oh: [6, -15], eg: 2, bf: 1, bob: 0 }),
            F({ lean: -1, t: -0.25, bk: [5, -18, 0.1, 1, 2], oh: [6, -14], eg: 2, bf: 1, bob: -1 }),
            F({ lean: 0, bk: [-6, -4, -0.2, 1, 0], oh: [4, -6] })],
    // Casting: hold the tome to the chest while it glows, then release
    heal: [F({ lean: -1, bk: [-2, 3, -0.1, 1, 1], oh: [8, 4], eg: 1, bf: 1 }),
           F({ lean: -1, bob: -1.5, bk: [5, 6, 0, 1, 2], oh: [8, 5], eg: 2, bf: 1, tp: 1 }),
           F({ lean: -1, bob: -2.5, bk: [5, 5, 0, 1, 1], oh: [8, 5], eg: 1, bf: 1, tp: 2 }),
           F({ lean: -1, bob: -1.5, bk: [5, 6, 0, 1, 2], oh: [8, 5], eg: 2, bf: 1, tp: 3 }),
           F({ lean: 1, bob: -3, bk: [2, -2, 0, 1, 2], oh: [6, -3], eg: 2, bf: 1, tp: 4 })],
    // Teleport: robes fold into themselves and unfurl somewhere else
    tele: [F({ lean: -1, cr: 1, wd: 1.08, sq: 0.9, eg: 1, bk: [-12, 3, -0.3, 1, 1] }),
           F({ cr: 2, wd: 1.3, sq: 0.55, eg: 2, bk: [-8, 8, -0.5, 1, 2] }),
           F({ cr: 2, wd: 1.6, sq: 0.18, eg: 2, bk: [-4, 14, -0.5, 1, 2] }),
           F({ cr: 2, wd: 1.45, sq: 0.45, eg: 2, bk: [-8, 8, -0.4, 1, 2] }),
           F({ cr: 1, wd: 1.12, sq: 0.85, eg: 1, bk: [-13, 3, -0.2, 1, 1] })]
  };
})();

function vrArm(c, sx, sy, tx, ty, col, hand) {
  const l1 = 7.5, l2 = 7.5;
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 0.01;
  const k = Math.min(1, (l1 + l2 - 0.2) / d); dx *= k; dy *= k; d *= k;
  const a = Math.atan2(dy, dx), A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), e = a + A;
  const ex = sx + Math.cos(e) * l1, ey = sy + Math.sin(e) * l1, hx = sx + dx, hy = sy + dy;
  ln(c, sx, sy, ex, ey, 4.4, col); ln(c, ex, ey, hx, hy, 3.4, col);
  rc(c, hand, hx - 1.5, hy - 1.5, 3, 3);
}

function vrStaff(c, C, gx, gy, t, lu, ld, f, eg) {
  const ux = Math.sin(t), uy = -Math.cos(t), px = Math.cos(t), py = Math.sin(t);
  const pt = s => { const w = Math.sin(s * 0.5 + f * 0.9) * 0.9; return [gx + ux * s + px * w, gy + uy * s + py * w]; };
  let prev = pt(-ld);
  for (let s = -ld + 3; s <= lu + 2; s += 3) { const q = pt(s); ln(c, prev[0], prev[1], q[0], q[1], 2.1, C.stf); ln(c, prev[0] + 0.5, prev[1], q[0] + 0.5, q[1], 0.7, C.stf2); prev = q; }
  for (let s = -ld + 6, i = 0; s < lu - 2; s += 6, i++) { const q = pt(s), d = i & 1 ? 1 : -1; ln(c, q[0], q[1], q[0] + px * d * 3.2 - ux * 1.5, q[1] + py * d * 3.2 - uy * 1.5, 0.9, C.stf2); }
  const top = pt(lu);
  ln(c, top[0], top[1], top[0] + px * 5 + ux * 2, top[1] + py * 5 + uy * 2, 1.5, C.stf);
  ln(c, top[0], top[1], top[0] - px * 5 + ux * 2, top[1] - py * 5 + uy * 2, 1.5, C.stf);
  ln(c, top[0], top[1], top[0] + ux * 5, top[1] + uy * 5, 1.3, C.stf2);
  for (const s of [lu * 0.3, lu * 0.5, lu * 0.7, lu * 0.88]) {
    const q = pt(s);
    if (eg) { c.strokeStyle = C.glow; c.lineWidth = 0.9; c.beginPath(); c.arc(q[0], q[1], 2.4, 0, 7); c.stroke(); }
    c.fillStyle = eg > 1 ? C.glow2 : C.eye; c.beginPath(); c.arc(q[0], q[1], 1.5, 0, 7); c.fill();
    rc(c, C.pup, q[0] - 0.4, q[1] - 0.5, 1, 1);
  }
  return { base: pt(-ld), top };
}

const vrH = (i, j) => { const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); };

function vrRobe(c, C, cx, sx, sy, sw, hw) {
  const half = y => 5.2 + (y - sy) / (62 - sy) * 7;
  const depth = y => Math.pow(Math.max(0, (y - sy) / (62 - sy)), 1.3);
  const off = y => sw * depth(y) + (cx - sx) * (1 - depth(y)) * 0;
  pg(c, C.r1, sx - 5, sy, sx + 5, sy, cx + 12.5 + off(62), 62, cx - 12.5 + off(62), 62);
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const y = sy + 1 + r * 5.4, m = 3 + (r >> 1) + (r > 5 ? 1 : 0);
    const mid = sx + (cx - sx) * depth(y) + off(y), hf = half(y);
    for (let k = 0; k < m; k++) {
      const u = m === 1 ? 0 : k / (m - 1) * 2 - 1, h1 = vrH(r, k), h2 = vrH(k + 9, r);
      const xc = mid + u * (hf - 1.2), w = (hf * 2 / m) * 0.95 + 0.8;
      const len = 9.5 + h1 * 5, tipY = Math.min(62.4, y + len), tipX = xc - 1.3 - u * 1.4 + Math.sin(hw + r + k * 1.7) * 0.9 + sw * 0.25;
      const lit = u > -0.15 ? 1 : 0;
      const col = h2 < 0.3 ? C.r1 : h2 < 0.62 ? C.r2 : C.r3;
      pg(c, col, xc - w / 2, y, xc + w / 2, y + 0.6, tipX, tipY);
      if (lit && h1 > 0.25) ln(c, xc + w / 2 - 0.6, y + 1.2, tipX + 0.6, tipY - 1.5, 0.8, C.r4);
      else if (!lit && h1 > 0.7) ln(c, xc, y + 2, tipX, tipY - 1.5, 0.6, C.r3);
    }
  }
}

function vrBook(c, C, bx, by, rot, glow, f) {
  c.save(); c.translate(bx, by); c.rotate(rot);
  pg(c, C.bk, -10, -4.5, 0, -1.5, 10, -4.5, 10, 5, 0, 8.5, -10, 5);
  pg(c, glow > 1 ? C.glow : C.bk2, -8.5, -3.2, -0.7, -0.4, -0.7, 7, -8.5, 3.6);
  pg(c, glow > 1 ? C.glow2 : C.bk2, 8.5, -3.2, 0.7, -0.4, 0.7, 7, 8.5, 3.6);
  ln(c, 0, -1.5, 0, 8, 0.9, C.dark);
  for (let k = 0; k < 3; k++) { ln(c, -7, -1 + k * 1.8, -2, 0.4 + k * 1.8, 0.5, glow ? C.glow : C.bk); ln(c, 2, 0.4 + k * 1.8, 7, -1 + k * 1.8, 0.5, glow ? C.glow : C.bk); }
  c.restore();
  if (glow) for (let k = 0; k < 5; k++) { const a = f * 1.7 + k * 1.26; rc(c, glow > 1 ? C.glow2 : C.glow, bx + Math.cos(a) * (9 + k) - 0.5, by - 4 - ((f * 3 + k * 5) % 12) , 1.2, 1.2); }
}

function vrTend(c, C, bx, by, tp) {
  for (let k = 0; k < 3; k++) {
    let x = bx + (k - 1) * 3, y = by - 1, a = [-1.9, -0.2, 1.5][k];
    for (let j = 1; j <= 8; j++) {
      a += Math.sin(tp + j * 0.7 + k * 2.1) * 0.35 + (k === 0 ? 0.05 : k === 2 ? -0.05 : 0);
      const nx = x + Math.cos(a) * 2.7, ny = y + Math.sin(a) * 2.7;
      ln(c, x, y, nx, ny, 1.6 - j * 0.1, C.tend); x = nx; y = ny;
    }
  }
}

function mkVir(v, pose, f) {
  const tab = VR_P[pose] || VR_P.idle, n = tab.length, fi = ((f % n) + n) % n, q = tab[fi];
  return spr("VR" + v + pose + fi, c => {
    const C = VR_C[v], cx = 26;
    c.save(); c.translate(cx, 62); c.scale(q.wd, q.sq); c.translate(-cx, -62);
    const sx = cx + q.lean, sy = 25 + q.bob + q.cr, hx = sx + 1.5, hy = sy - 7.5;
    const book = () => vrBook(c, C, cx + q.bk[0], sy + q.bk[1] + 2, q.bk[2], q.bk[4], fi);
    const tend = () => vrTend(c, C, cx + q.bk[0], sy + q.bk[1] + 2, q.tp + fi);
    if (!q.bf) { tend(); book(); }
    vrRobe(c, C, cx, sx, sy, q.sw, q.hw);
    for (let k = 0; k < 8; k++) { const ang = -2.75 + k * 0.33, L = 8 + vrH(k, 3) * 5, bx0 = sx - 1 + Math.cos(ang) * 3.5, by0 = sy + 2.5 + Math.sin(ang) * 1.5; pg(c, k & 1 ? C.r3 : C.r2, bx0 - 2.2, by0 + 1.5, bx0 + 2.2, by0 + 1.5, bx0 + Math.cos(ang) * L, by0 + Math.sin(ang) * L * 0.95); }
    if (q.oh) vrArm(c, sx - 3, sy + 3, cx + q.oh[0], sy + q.oh[1], C.r2, C.sk2);
    rc(c, C.sk2, sx - 1, sy - 3, 3.5, 4);
    c.fillStyle = C.skin; c.beginPath(); c.ellipse(hx, hy, 4.8, 5.4, 0, 0, 7); c.fill();
    rc(c, C.dark, hx + 0.3, hy - 1.6, 3.8, 2.2); if (q.eg) rc(c, q.eg > 1 ? C.glow2 : C.glow, hx + 2.6, hy - 1.1, 1.1, 1);
    pg(c, C.dark, hx - 3.8, hy - 3, hx - 1, hy - 4.8, hx - 2.6, hy + 0.5);
    pg(c, C.beard, hx + 1, hy + 3, hx + 4.4, hy + 2.2, hx + 3.2, sy + 13, hx + 2.3, hy + 21);
    pg(c, C.r3, sx + 2, sy + 1, sx + 8, sy + 3, sx + 5, sy - 3);
    pg(c, C.r2, sx - 1, sy + 1, sx + 4, sy + 1, sx + 1, sy - 5);
    const gx = sx + q.gx + 3, gy = sy + q.gy, lu = 29;
    const ld = q.ld || Math.max(8, (62 - gy) / Math.max(0.35, Math.cos(q.t)));
    vrStaff(c, C, gx, gy, q.t, lu, ld, fi, q.eg);
    vrArm(c, sx + 3, sy + 3, gx, gy, C.r2, C.sk2);
    if (q.bf) { tend(); book(); }
    c.restore();
    return [cx, 62];
  });
}

// ===== Homer: bespoke boss sprite (Limbo 5) =====
// Authored facing right. A blind, hunched old poet in ragged sepia robes who leans on a gnarled staff.
// Each frame: bob/lean/cr shift the body, hd/hx dip and shift the bowed head, sw sways the hem, hw phases the tatters, lg strides the bare feet,
// gx/gy/t/lu/ld place the staff grip, tilt, length above the grip and tail below it (ld 0 = the base rests on the floor),
// oh = off-hand target (or null = hangs at the hip), os = offset along the staff where the off-hand grips it (two-handed swings),
// fg = fireball in the off-hand (1 small, 2 big), eg = staff tip lightning (1 / 2), su = summoning glow on the raised hand.
const HM_C = {
  r1: "#241a1f", r2: "#40323a", r3: "#6e5d57", r4: "#9d8b79", r5: "#c3b29b",
  skin: "#a68f73", sk2: "#76624f", beard: "#bdb1a4", bd2: "#8c8076", hair: "#7d7266",
  stf: "#4d3a28", stf2: "#7f6444", eye: "#d9d2c4", dark: "#0f0a0e",
  glow: "#ffe36a", glow2: "#ffffff", fire: "#ff6a22", fire2: "#ffc23a", soul: "#b58cff"
};

const HM_P = (() => {
  const F = o => ({ bob: 0, lean: 0, cr: 0, sw: 0, hw: 0, lg: 0, hd: 0, hx: 0, gx: 9, gy: 11, t: 0.04, lu: 15, ld: 0, oh: null, os: null, fg: 0, eg: 0, su: 0, sq: 1, wd: 1, ...o });
  const idle = [], walk = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283, s = Math.sin(a);
    idle.push(F({ bob: -0.3 - s * 0.45, hd: 0.4 + s * 0.35, sw: s * 0.7, hw: a, t: 0.03 + s * 0.012 }));
    walk.push(F({ bob: -Math.abs(s) * 1.0, lean: 2.2, hd: 0.8, sw: s * 2.0, hw: a * 2, lg: s * 3.2, t: 0.05 + s * 0.1, gx: 10 + s * 1.2 }));
  }
  return {
    idle, walk,
    hurt: [F({ lean: -4, hd: 1.5, hx: -1, sw: -3, t: -0.25, gx: 8, oh: [-2, 14] }), F({ lean: -5, cr: 1, hd: 2, hx: -1, sw: -4, t: -0.35, gx: 7, oh: [-3, 14] })],
    // Attack 1: three staff blows. Back-swing / strike pairs, ending in an overhead slam.
    smack: [F({ lean: -3, hd: -1, gx: 6, gy: 2, t: -1.0, lu: 28, ld: 4, os: 9 }),
            F({ lean: 4, cr: 1, hd: 1.5, gx: 13, gy: 8, t: 1.6, lu: 28, ld: 4, os: 9 }),
            F({ lean: -2, hd: 0, gx: 9, gy: 12, t: -1.75, lu: 28, ld: 4, os: 9 }),
            F({ lean: 4, cr: 1, hd: 1.5, gx: 14, gy: 10, t: 1.25, lu: 28, ld: 4, os: 9 }),
            F({ lean: -5, hd: -2, gx: 7, gy: 3, t: -0.35, lu: 23, ld: 8, os: 8 }),
            F({ lean: 6, cr: 3, hd: 2.5, gx: 14, gy: 12, t: 1.95, lu: 28, ld: 4, os: 9 }),
            F({ lean: 6, cr: 3, hd: 2.5, gx: 14, gy: 12, t: 1.95, lu: 28, ld: 4, os: 9 }),
            F({ lean: 1, cr: 1, hd: 0.8, gx: 11, gy: 12, t: 0.5, lu: 20, ld: 6 })],
    // Attack 2: raise the staff to the sky, it crackles, then he points it down at Dante
    bolt: [F({ lean: -2, hd: -1, gx: 8, gy: 4, t: -0.15, lu: 20, ld: 16, os: 8 }),
           F({ lean: -3, hd: -2, gx: 7, gy: -1, t: -0.05, lu: 18, ld: 22, eg: 1, os: 8 }),
           F({ lean: -3, hd: -2.5, gx: 7, gy: -2, t: 0.0, lu: 18, ld: 22, eg: 2, os: 8 }),
           F({ lean: 3, hd: 0, gx: 12, gy: 6, t: 0.95, lu: 26, ld: 10, eg: 2, os: 10 }),
           F({ lean: 0, hd: 0.6, gx: 10, gy: 11, t: 0.2, lu: 16, eg: 0 })],
    // Attack 3: conjure a fireball in the free hand, cock it back and hurl it, three times
    fire: [F({ gx: 3, t: -0.1, lean: -1, hd: 0, oh: [8, 13], fg: 1 }),
           F({ gx: 3, t: -0.1, lean: -3, hd: -0.5, oh: [-2, 11], fg: 2 }),
           F({ gx: 3, t: -0.1, lean: 4, hd: 1, oh: [22, 8], fg: 0 }),
           F({ gx: 3, t: -0.1, lean: 3, hd: 1, oh: [17, 12], fg: 0 }),
           F({ gx: 3, t: -0.1, lean: -3, hd: -0.5, oh: [-2, 11], fg: 2 }),
           F({ gx: 3, t: -0.1, lean: 4, hd: 1, oh: [22, 8], fg: 0 }),
           F({ gx: 3, t: -0.1, lean: 3, hd: 1, oh: [17, 12], fg: 0 }),
           F({ gx: 3, t: -0.1, lean: -3, hd: -0.5, oh: [-2, 11], fg: 2 }),
           F({ gx: 3, t: -0.1, lean: 5, hd: 1.2, oh: [23, 7], fg: 0 }),
           F({ gx: 3, t: -0.1, lean: 1, hd: 0.5, oh: [4, 20] })],
    // Summon: lift the staff, slam it down and spread the free hand while wraiths rise
    summon: [F({ lean: -3, hd: -2, gx: 8, gy: 2, t: -0.1, lu: 24, ld: 18, oh: [-4, 4], su: 1 }),
             F({ lean: 3, cr: 2, hd: 1, gx: 12, gy: 12, t: 0.1, lu: 18, oh: [11, 12] }),
             F({ lean: -2, hd: -2.5, gx: 10, gy: 11, t: 0.05, lu: 18, oh: [-8, -2], su: 2, eg: 1 }),
             F({ lean: -2, hd: -2.5, gx: 10, gy: 11, t: 0.05, lu: 18, oh: [-9, -3], su: 2, eg: 1 }),
             F({ lean: 0, hd: 0.5, gx: 10, gy: 11, t: 0.05, lu: 16, oh: [2, 20] })]
  };
})();

// Raised sepia robe: a hump at the back, hanging ragged strips, and a lighter shawl thrown diagonally over the chest.
function hmRobe(c, C, cx, sx, sy, sw, hw) {
  const depth = y => Math.pow(Math.max(0, (y - sy) / (62 - sy)), 1.25);
  const off = y => sw * depth(y);
  pg(c, C.r1, sx - 8, sy + 4, sx - 5, sy - 2, sx + 5, sy - 1, sx + 8, sy + 6, cx + 13 + off(62), 62, cx - 13 + off(62), 62);
  pg(c, C.r2, sx - 9, sy + 7, sx - 6, sy - 2, sx + 1, sy - 3, sx - 1, sy + 10); // hunched back
  const rows = 7;
  for (let r = 0; r < rows; r++) {
    const y = sy + 3 + r * 5.6, m = 3 + (r >> 1);
    const mid = sx + (cx - sx) * depth(y) + off(y), hf = 5 + depth(y) * 8;
    for (let k = 0; k < m; k++) {
      const u = m === 1 ? 0 : k / (m - 1) * 2 - 1, h1 = vrH(r + 3, k), h2 = vrH(k + 5, r + 1);
      const xc = mid + u * (hf - 1), w = (hf * 2 / m) * 0.95 + 0.9;
      const len = 9 + h1 * 6, tipY = Math.min(62.4, y + len), tipX = xc - 1 - u * 1.2 + Math.sin(hw + r + k * 1.5) * 0.8 + sw * 0.25;
      const col = h2 < 0.35 ? C.r1 : h2 < 0.7 ? C.r2 : C.r3;
      pg(c, col, xc - w / 2, y, xc + w / 2, y + 0.6, tipX, tipY);
      if (u > -0.1 && h1 > 0.3) ln(c, xc + w / 2 - 0.6, y + 1.2, tipX + 0.5, tipY - 1.6, 0.8, C.r4);
    }
  }
  // the lighter shawl: back shoulder, across the chest, hanging past the front hip in torn tails
  const fx = sx + 9 + sw * 0.5, fy = sy + 27;
  pg(c, C.r3, sx - 6, sy - 1, sx + 3, sy - 2, sx + 9, sy + 5, fx + 2, fy, fx - 5, fy + 5, sx + 1, sy + 20, sx - 6, sy + 9);
  pg(c, C.r4, sx - 3, sy, sx + 3, sy - 1, sx + 8, sy + 5, fx, fy - 3, sx + 2, sy + 15);
  pg(c, C.r5, sx, sy + 1, sx + 4, sy, sx + 7, sy + 5, sx + 3, sy + 9);
  ln(c, sx - 4, sy + 4, fx - 3, fy - 2, 0.9, C.r2);
  ln(c, sx - 1, sy + 3, fx - 1, fy - 6, 0.7, C.r2);
  ln(c, sx + 1, sy + 10, fx - 6, fy + 3, 0.7, C.r3);
  for (let k = 0; k < 4; k++) { const bx = fx - 6 + k * 2.6, l = 3 + vrH(k, 9) * 5; pg(c, k & 1 ? C.r3 : C.r4, bx, fy + 3, bx + 2.8, fy + 3.4, bx + 1 + Math.sin(hw + k) * 0.6, fy + 3 + l); }
}

function hmStaff(c, C, gx, gy, t, lu, ld, f, eg) {
  const ux = Math.sin(t), uy = -Math.cos(t), px = Math.cos(t), py = Math.sin(t);
  const pt = s => { const w = Math.sin(s * 0.45 + 1.2) * 0.7; return [gx + ux * s + px * w, gy + uy * s + py * w]; };
  let prev = pt(-ld);
  for (let s = -ld + 3; s <= lu + 2; s += 3) { const q = pt(s); ln(c, prev[0], prev[1], q[0], q[1], lu > 22 ? 2.5 : 2.0, C.stf); ln(c, prev[0] + 0.5, prev[1], q[0] + 0.5, q[1], 0.8, C.stf2); prev = q; }
  for (const s of [lu * 0.25, lu * 0.62]) { const q = pt(s); rc(c, C.stf2, q[0] - 1.6, q[1] - 1, 3.2, 2); }
  const top = pt(lu);
  // a gnarled knob and a small crook at the top
  ln(c, top[0], top[1], top[0] + px * 3.4 + ux * 2.2, top[1] + py * 3.4 + uy * 2.2, 1.6, C.stf);
  ln(c, top[0] + px * 3.4 + ux * 2.2, top[1] + py * 3.4 + uy * 2.2, top[0] + px * 4.2 + ux * 5, top[1] + py * 4.2 + uy * 5, 1.4, C.stf2);
  c.fillStyle = C.stf2; c.beginPath(); c.arc(top[0] + ux * 1.2, top[1] + uy * 1.2, 1.7, 0, 7); c.fill();
  if (eg) {
    const tx = top[0] + ux * 3, ty = top[1] + uy * 3;
    c.save(); c.globalAlpha = eg > 1 ? 0.45 : 0.28; c.fillStyle = C.glow; c.beginPath(); c.arc(tx, ty, eg > 1 ? 7 : 5, 0, 7); c.fill(); c.restore();
    c.fillStyle = eg > 1 ? C.glow2 : C.glow; c.beginPath(); c.arc(tx, ty, eg > 1 ? 2.6 : 1.9, 0, 7); c.fill();
    for (let k = 0; k < (eg > 1 ? 5 : 3); k++) {
      const a = f * 1.3 + k * 1.25, r1 = 4, r2 = 7 + (k & 1) * 3;
      const mx = tx + Math.cos(a) * (r1 + r2) * 0.5 + Math.sin(a * 3) * 1.3, my = ty + Math.sin(a) * (r1 + r2) * 0.5 - Math.cos(a * 3) * 1.3;
      ln(c, tx + Math.cos(a) * r1, ty + Math.sin(a) * r1, mx, my, 0.9, C.glow);
      ln(c, mx, my, tx + Math.cos(a + 0.2) * r2, ty + Math.sin(a + 0.2) * r2, 0.9, C.glow2);
    }
  }
  return { base: pt(-ld), top, pt };
}

// Two-segment arm like vrArm, but each segment is long enough to throw a fireball well clear of the body.
function hmArm(c, sx, sy, tx, ty, col, hand, L) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 0.01;
  const k = Math.min(1, (2 * L - 0.2) / d); dx *= k; dy *= k; d *= k;
  const a = Math.atan2(dy, dx), A = Math.acos(Math.max(-1, Math.min(1, d / (2 * L)))), e = a + A;
  const ex = sx + Math.cos(e) * L, ey = sy + Math.sin(e) * L, hx = sx + dx, hy = sy + dy;
  ln(c, sx, sy, ex, ey, 4.2, col); ln(c, ex, ey, hx, hy, 3.4, col);
  rc(c, hand, hx - 1.7, hy - 1.7, 3.4, 3.4);
}

function hmFlame(c, C, x, y, lv, f) {
  const r = lv > 1 ? 5.2 : 3.4;
  c.save(); c.globalAlpha = 0.35; c.fillStyle = C.fire; c.beginPath(); c.arc(x, y, r + 2.4, 0, 7); c.fill(); c.restore();
  pg(c, C.fire, x - r, y + 1, x - r * 0.6, y - r * 0.4 - 1, x - r * 0.2, y - r * 1.2 - 1, x + r * 0.2, y - r * 0.3, x + r * 0.7, y - r * 1.5, x + r, y - 0.5, x + r * 0.7, y + r * 0.9, x - r * 0.4, y + r);
  c.fillStyle = C.fire2; c.beginPath(); c.arc(x, y + 0.5, r * 0.62, 0, 7); c.fill();
  c.fillStyle = "#fff4c8"; c.beginPath(); c.arc(x, y + 0.7, r * 0.28, 0, 7); c.fill();
}

function mkHom(pose, f) {
  const tab = HM_P[pose] || HM_P.idle, n = tab.length, fi = ((f % n) + n) % n, q = tab[fi];
  return spr("HM" + pose + fi, c => {
    const C = HM_C, cx = 26;
    c.save(); c.translate(cx, 62); c.scale(q.wd, q.sq); c.translate(-cx, -62);
    const sx = cx + q.lean, sy = 29 + q.bob + q.cr, hx = sx + 4.5 + q.hx, hy = sy - 3.5 + q.hd;
    const gx = sx + q.gx + 3, gy = sy + q.gy;
    const ux = Math.sin(q.t), uy = -Math.cos(q.t);
    // back (off) arm first so the robe overlaps its shoulder
    const ohT = q.oh ? [cx + q.oh[0], sy + q.oh[1]] : q.os !== null ? [gx + ux * q.os, gy + uy * q.os] : [sx + 1, sy + 21];
    hmRobe(c, C, cx, sx, sy, q.sw, q.hw);
    // bare feet peeking out under the hem
    const l1 = q.lg, l2 = -q.lg;
    rc(c, C.sk2, cx - 6 + l2 - 1, 60.2, 5.5, 2.4); rc(c, C.skin, cx - 5.5 + l2, 60.4, 4.2, 1.2);
    rc(c, C.sk2, cx + 3 + l1 - 1, 60.2, 6, 2.4); rc(c, C.skin, cx + 3.5 + l1, 60.4, 4.6, 1.2);
    hmArm(c, sx + 1.5, sy + 4, ohT[0], ohT[1], C.r3, C.skin, 11);
    if (q.fg) hmFlame(c, C, ohT[0] + 1, ohT[1] - 3.5, q.fg, fi);
    if (q.su) {
      const hxp = ohT[0], hyp = ohT[1] - 4;
      c.save();
      for (let k = 3; k >= 1; k--) { c.globalAlpha = (q.su > 1 ? 0.2 : 0.12) * (4 - k) * 0.7; c.fillStyle = C.soul; c.beginPath(); c.arc(hxp, hyp, k * (q.su > 1 ? 3.2 : 2.2), 0, 7); c.fill(); }
      c.restore();
      c.fillStyle = "#efe2ff"; c.beginPath(); c.arc(hxp, hyp, q.su > 1 ? 1.8 : 1.1, 0, 7); c.fill();
    }
    // neck, bowed head, long beard
    rc(c, C.sk2, sx + 0.5, sy - 4, 3.6, 4.4);
    c.fillStyle = C.sk2; c.beginPath(); c.ellipse(hx - 0.4, hy + 0.2, 4.9, 5.4, 0, 0, 7); c.fill();
    c.fillStyle = C.skin; c.beginPath(); c.ellipse(hx, hy, 4.7, 5.3, 0, 0, 7); c.fill();
    // tufts of wispy hair at the back and temple
    pg(c, C.hair, hx - 4.8, hy - 2.4, hx - 2.4, hy - 4.4, hx - 1.8, hy + 2.6, hx - 5.4, hy + 4.2);
    pg(c, C.bd2, hx - 4.2, hy + 1, hx - 2, hy + 1.2, hx - 3.4, hy + 5.6);
    // closed, milky blind eye, deep brow
    rc(c, C.sk2, hx + 0.4, hy - 2.2, 4.4, 1.2);
    rc(c, C.dark, hx + 1.2, hy - 0.8, 3, 1);
    rc(c, C.eye, hx + 2, hy - 0.6, 1.1, 0.7);
    pg(c, C.sk2, hx + 4.3, hy - 0.4, hx + 6, hy + 1.6, hx + 4, hy + 2.2);
    rc(c, C.sk2, hx + 0.2, hy + 1.4, 2.4, 1.4);
    pg(c, C.beard, hx + 0.6, hy + 2.2, hx + 5, hy + 1.6, hx + 4.2, hy + 7, hx + 3.2, sy + 13, hx + 1.6, hy + 19, hx - 0.8, sy + 9);
    pg(c, C.bd2, hx + 0.6, hy + 4, hx + 2.2, hy + 4, hx + 1.6, hy + 18, hx - 0.3, sy + 8);
    ln(c, hx + 2.6, hy + 3.6, hx + 2.4, sy + 11, 0.5, C.r5);
    // front hand on the staff, then the staff itself
    if (!q.ns) hmStaff(c, C, gx, gy, q.t, q.lu, q.ld || Math.max(8, (62 - gy) / Math.max(0.35, Math.cos(q.t))), fi, q.eg);   // ns: he has let go of it
    vrArm(c, sx + 2, sy + 3.5, gx, gy, C.r3, C.sk2);
    if (q.os !== null && !q.oh) hmArm(c, sx - 1, sy + 4.5, ohT[0], ohT[1], C.r3, C.skin, 9);
    c.restore();
    return [cx, 62];
  });
}

// Where the staff tip and the free hand are in sprite space for a pose (so runtime effects can anchor to them).
function hmPts(pose, f) {
  const tab = HM_P[pose] || HM_P.idle, q = tab[((f % tab.length) + tab.length) % tab.length];
  const sx = 26 + q.lean, sy = 29 + q.bob + q.cr, gx = sx + q.gx + 3, gy = sy + q.gy;
  const ux = Math.sin(q.t), uy = -Math.cos(q.t);
  return {
    tip: [gx + ux * (q.lu + 4), gy + uy * (q.lu + 4)],
    base: [gx - ux * (q.ld || 14), gy - uy * (q.ld || 14)],
    hand: q.oh ? [26 + q.oh[0], sy + q.oh[1] - 3] : [gx, gy]
  };
}

// ===== Cleopatra: bespoke boss sprite (Lust 5) =====
// Authored facing right, feet at (30, 62), as tall as Julius Caesar (about 60 px with the crescent). Drawn at scale 1 everywhere.
// Whip arm = front arm. The sprite draws only the coil that hangs at rest; a lash in motion is drawn at runtime (cleFx, src/render.js).
// Frame: bob/lean/cr shift the body, sw sways gown and scarves, hw phases the hems, lg strides, hp shifts the hips,
// wa/oa = [upper, fore] angles of the whip arm and the off arm, coil = 1 while the whip hangs from her hand.
const CL_C = { sk: "#8d7486", sk2: "#66505f", hair: "#140d17", hair2: "#2a1c2e", gold: "#c99a52", gd2: "#85602f", gl: "#f2d08a", red: "#7c2238", rd2: "#4e1224", rd3: "#a83450", blk: "#221726", blk2: "#362538", eye: "#ff3a52", lip: "#5a1c32", whip: "#35203a", whip2: "#82607e", pink: "#ff7ab8" };

const clLerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => clLerp(v, b[i], t)) : typeof a === "number" ? a + (b - a) * t : t < 0.5 ? a : b;
const clTween = (keys, n) => Array.from({ length: n }, (_, i) => {   // n frames eased through a list of key poses
  const u = i / (n - 1) * (keys.length - 1), s = Math.min(keys.length - 2, Math.floor(u)), v = u - s, e = v * v * (3 - 2 * v), q = {};
  for (const k in keys[s]) q[k] = clLerp(keys[s][k], keys[s + 1][k], e);
  return q;
});

const CL_P = (() => {
  const F = o => ({ bob: 0, lean: 0, cr: 0, sw: 0, hw: 0, lg: 0, hp: 0, wa: [1.45, 1.05], oa: [2.1, 3.75], coil: 0, ...o });
  const rest = o => F({ coil: 1, ...o });
  const idle = [], walk = [], dance = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283, s = Math.sin(a);
    idle.push(rest({ bob: -Math.abs(s) * 0.4, sw: s * 0.8, hw: a, hp: s * 0.5, oa: [2.1 + s * 0.05, 3.75 + s * 0.1] }));
    walk.push(rest({ bob: -Math.abs(s) * 0.9, lean: 1, sw: s * 2, hw: a * 2, lg: s, hp: s * 0.8, wa: [1.4 + s * 0.12, 1.1] }));
    dance.push(F({ bob: -0.8 - Math.abs(s) * 0.8, lean: s * 1.6, sw: s * 3.6, hw: a * 1.5, hp: s * 2.4, wa: [-1.3 + s * 0.45, -0.9 - s * 0.4], oa: [-1.8 - s * 0.45, -2.2 + s * 0.4] }));
  }
  const back = F({ lean: -3, hp: -1.5, wa: [2.75, 3.05], oa: [0.5, -0.2], sw: 2 }), out = F({ lean: 4, hp: 2, wa: [0.06, 0.0], oa: [2.5, 2.9], sw: -3 });
  const across = F({ lean: 2, hp: 1, wa: [-0.5, -0.9], oa: [2.4, 3.3], sw: -1.5 }), swept = F({ lean: -3.5, hp: -2, wa: [2.6, 2.9], oa: [0.7, -0.4], sw: 3.5 });
  const up = F({ lean: -2, hp: -1, wa: [-2.0, -2.5], oa: [0.6, -0.2], sw: 1 }), down = F({ lean: 6, cr: 3, hp: 2, wa: [0.7, 1.0], oa: [2.4, 3.1], sw: -3 });
  return {
    idle, walk, dance,
    hurt: [F({ lean: -4, sw: -3, hp: -2, wa: [2.0, 2.4], oa: [-2.5, -2.9] }), F({ bob: 1, lean: -5, cr: 1, sw: -4, hp: -3, wa: [2.2, 2.6], oa: [-2.7, -3.0] })],
    draw: clTween([rest({}), F({ lean: -1, wa: [2.0, 1.7] }), back], 8),     // Whiplash: the arm goes back
    lash: clTween([back, F({ lean: 2, hp: 1, wa: [0.9, 0.3], oa: [1.8, 2.2] }), out], 5),   // and whips forward
    follow: clTween([out, across], 7),
    sweep: clTween([across, F({ lean: 0, wa: [0.4, 0.2], oa: [1.6, 2.4] }), swept], 6),   // the second stroke, dragged back
    settle: clTween([swept, F({ lean: -1, wa: [1.9, 1.8] }), rest({})], 8),
    cast: clTween([rest({}), F({ lean: -3, hp: -1, wa: [2.3, 2.0], oa: [0.8, 0.2] }), up, out], 14),   // Snare: uncoils and throws
    pull: clTween([out, F({ lean: -5, hp: -2.5, wa: [0.5, -0.2], oa: [0.4, 0.0], cr: 1 })], 8),        // pulls taut
    lift: clTween([F({ lean: -5, hp: -2.5, wa: [0.5, -0.2], oa: [0.4, 0.0], cr: 1 }), F({ lean: -2, bob: -1.5, wa: [-1.2, -1.9], oa: [-1.0, -1.7] })], 8),
    slam: clTween([F({ lean: -2, bob: -1.5, wa: [-1.2, -1.9], oa: [-1.0, -1.7] }), down], 6),
    rise: clTween([down, F({ lean: 2, wa: [1.0, 1.2] }), rest({})], 8),
    raise: clTween([rest({}), F({ lean: -2, wa: [2.2, 2.4] }), up, F({ lean: -3, bob: -1, hp: -1, wa: [-1.7, -2.3], oa: [0.5, -0.4] })], 12),   // Asp Strike
    strike: clTween([up, down], 5)
  };
})();

function clPts(q) {
  const cx = 30, sx = cx + q.lean, sy = 22 + q.bob + q.cr;
  const arm = (x0, y0, a) => { const ex = x0 + Math.cos(a[0]) * 8, ey = y0 + Math.sin(a[0]) * 8; return [x0, y0, ex, ey, ex + Math.cos(a[1]) * 8, ey + Math.sin(a[1]) * 8]; };
  const f = arm(sx + 4, sy + 1.5, q.wa), b = arm(sx - 4, sy + 1.5, q.oa);
  return { cx, sx, sy, f, b, hand: [f[4], f[5]] };
}

const CL_AX = 26, CL_AY = 26;   // room round the 64 px canvas for raised arms and trailing cloth
function mkCle(pose, fr) {
  const tab = CL_P[pose] || CL_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi], key = "CL" + pose + fi;
  if (SC[key]) return SC[key];
  const s = mkSprite(key, 64 + CL_AX * 2, 64 + CL_AY + 4, CL_AX, CL_AY, c => {
    const C = CL_C, P = clPts(q), cx = P.cx, sx = P.sx, sy = P.sy, hy = sy + 14 + q.cr * 0.2, hx = cx + q.hp;
    const off = y => q.sw * Math.pow(Math.max(0, (y - hy) / (62 - hy)), 1.3);
    const wave = (y, k) => Math.sin(q.hw + y * 0.22 + k) * 1.4 * Math.max(0, (y - sy) / 40);
    const scarf = (a, side, len, col, col2) => {   // a red scarf falling from the crook of an arm, ragged at its end
      const x0 = a[2], y0 = a[3], pts = [], rev = [];
      for (let i = 0; i <= 7; i++) {
        const u = i / 7, y = Math.min(61, y0 + u * len), x = x0 + side * (u * 5 + Math.sin(u * 5 + q.hw) * 1.6) - q.sw * u * 1.2, w = 1.2 + Math.sin(u * 3.1) * 2.2 + (i === 7 ? -0.8 : 0);
        pts.push(x - w, y); rev.unshift(x + w, y - (i === 7 ? 3 : 0));
      }
      pg(c, col, ...pts, ...rev);
      for (let i = 0; i < 7; i++) ln(c, pts[i * 2] + 1.4, pts[i * 2 + 1], pts[i * 2 + 2] + 1.4, pts[i * 2 + 3], 0.8, col2);
    };
    // veil of the headdress and her long hair, behind everything
    const hdx = sx + 0.8, hdy = sy - 7;
    pg(c, C.hair, hdx - 2, hdy - 6, hdx + 3.6, hdy - 4.6, hdx + 6.4, hdy + 8, hdx + 9 + q.sw * 0.2, hdy + 12, hdx + 2, hdy + 9, hdx - 4, hdy + 13, hdx - 10 - q.sw * 0.3, hdy + 14, hdx - 6.6, hdy + 5, hdx - 4.8, hdy - 4);
    scarf(P.b, -1, 38, C.rd2, C.red);
    const arm = a => {
      ln(c, a[0], a[1], a[2], a[3], 2.7, C.sk2); ln(c, a[2], a[3], a[4], a[5], 2.2, C.sk2);
    };
    const jewels = a => {
      const at = (i, u) => [a[i] + (a[i + 2] - a[i]) * u, a[i + 1] + (a[i + 3] - a[i + 1]) * u];
      for (const [i, u] of [[0, 0.55], [0, 0.75], [2, 0.82]]) { const [x, y] = at(i, u); rc(c, C.gold, x - 1.4, y - 0.6, 2.8, 1.2); }
      const [wx, wy] = at(2, 0.82); ln(c, wx, wy + 0.6, wx - q.sw * 0.2, Math.min(61, wy + 7), 0.6, C.gd2); rc(c, C.gold, wx - q.sw * 0.2 - 0.8, Math.min(60, wy + 6.4), 1.6, 1.8);
      const [ax, ay] = a.slice(4); c.fillStyle = C.sk; c.beginPath(); c.arc(ax, ay, 1.2, 0, 7); c.fill();
    };
    arm(P.b); jewels(P.b);
    // the gown behind, sweeping the floor
    pg(c, C.blk, hx - 4.6, hy, hx + 4.6, hy, hx + 8 + off(56) * 0.7, 52, hx + 12 + off(62) + wave(62, 1), 62.4, hx + 3 + off(62), 60.5, hx - 4 + off(62), 62.4, hx - 14 + off(62) * 1.3 + wave(62, 2), 62.4, hx - 8 + off(50), 50);
    // legs: long, the front one shown by the slit
    const leg1 = (x0, fx, knee, col, w) => {
      const kx = (x0 + fx) / 2 + knee, ky = (hy + 61) / 2 + 0.5;
      ln(c, x0, hy, kx, ky, w, col); ln(c, kx, ky, fx, 60.4, w * 0.68, col); pg(c, col, fx - 1.1, 60, fx + 2.8, 61.4, fx + 2.6, 62.2, fx - 1.2, 62.2);
      rc(c, C.gold, fx - 1.3, 58, 2.8, 1); 
    };
    leg1(hx - 1.6, cx - 3 - q.lg * 4, -0.4, C.sk2, 3.6);
    leg1(hx + 2, cx + 3 + q.lg * 4, 1.1, C.sk, 4);
    rc(c, C.gold, hx + 1.2, hy + 8.4, 3.6, 0.9);
    // the front panels of the gown, parting over the leg
    pg(c, C.blk2, hx - 4.6, hy, hx + 0.8, hy, hx - 0.4 + off(48), 48, hx + 0.4 + off(62) + wave(62, 3), 62.3, hx - 8 + off(62) + wave(62, 4), 62.3, hx - 5.4 + off(48), 46);
    pg(c, C.blk, hx - 2.4, hy, hx - 0.6, hy, hx - 4 + off(62), 61, hx - 6.6 + off(62), 60.4);
    pg(c, C.blk, hx + 4, hy + 0.5, hx + 5.6, hy + 2, hx + 7 + off(46) * 0.6, 46, hx + 11 + off(62) + wave(62, 5), 62.3, hx + 7 + off(62), 62, hx + 5.6 + off(46) * 0.5, 45);
    for (const [x0, x1, y1] of [[hx - 4.4, hx - 7.4, 61], [hx + 5.2, hx + 10, 61]]) ln(c, x0, hy + 1, x1 + off(62) + wave(62, x0), y1, 0.7, C.gd2);
    ln(c, hx - 1, hy + 2, hx + 4.6 + off(50), hy + 14, 0.7, C.gold); ln(c, hx + 4.6 + off(50), hy + 14, hx + 9 + off(62), 60, 0.7, C.gold);
    // torso: narrow waist, bare midriff
    pg(c, C.sk, sx - 4.2, sy, sx + 4.2, sy, sx + 3.6, sy + 4, sx + 2.2, sy + 8.4, hx + 4, hy - 0.4, hx - 4, hy - 0.4, sx - 2.4, sy + 8.4, sx - 3.8, sy + 4);
    pg(c, C.sk2, sx - 4.2, sy, sx - 2, sy + 1, sx - 1.2, sy + 8.4, hx - 1.6, hy - 0.4, hx - 4, hy - 0.4, sx - 2.4, sy + 8.4, sx - 3.8, sy + 4);
    rc(c, C.sk2, hx + 0.2, hy - 4.6, 0.8, 1.2);
    // the dark top, laced with gold
    pg(c, C.blk, sx - 3.8, sy + 2.6, sx - 0.4, sy + 3.4, sx + 0.4, sy + 3.4, sx + 4, sy + 2.6, sx + 3.4, sy + 6.2, sx + 0.8, sy + 6.6, sx, sy + 5.6, sx - 0.8, sy + 6.6, sx - 3.2, sy + 6.2);
    ln(c, sx - 3.8, sy + 2.6, sx + 1.4, sy - 1.4, 0.6, C.gold); ln(c, sx + 4, sy + 2.6, sx - 1, sy - 1.4, 0.6, C.gold); ln(c, sx - 3.4, sy + 6.6, sx + 3.6, sy + 6.6, 0.7, C.gd2); ln(c, sx - 3.8, sy + 2.8, sx + 4, sy + 2.8, 0.5, C.gd2);
    // belt of gold with its pendants
    pg(c, C.gd2, hx - 5, hy - 2, hx + 5, hy - 2.4, hx + 4.4, hy + 0.4, hx + 0.4, hy + 2.8, hx - 4.6, hy + 0.6);
    ln(c, hx - 4.8, hy - 1.6, hx + 4.8, hy - 2, 0.9, C.gold); ln(c, hx - 4.6, hy + 0.4, hx + 0.4, hy + 2.6, 0.7, C.gold); ln(c, hx + 0.4, hy + 2.6, hx + 4.4, hy + 0.2, 0.7, C.gold);
    rc(c, C.rd3, hx - 0.4, hy - 1.2, 1.6, 1.8);
    ln(c, hx + 0.4, hy + 2.8, hx + 0.4 + q.sw * 0.15, hy + 10, 0.6, C.gold); rc(c, C.gl, hx - 0.5 + q.sw * 0.15, hy + 9.4, 1.8, 2.2);
    // neck, collar, face
    rc(c, C.sk2, sx - 0.4, sy - 3.6, 2.4, 4);
    ln(c, sx - 2.2, sy - 0.6, sx + 3.6, sy - 0.8, 1.3, C.gold); ln(c, sx - 1.2, sy + 0.8, sx + 2.6, sy + 0.8, 0.6, C.gd2);
    c.fillStyle = C.sk; c.beginPath(); c.ellipse(hdx + 1.2, hdy + 0.4, 3, 3.8, 0, 0, 7); c.fill();
    pg(c, C.hair, hdx - 2.4, hdy - 4.2, hdx + 4.4, hdy - 3.6, hdx + 4.3, hdy - 1.2, hdx + 2.4, hdy - 1.8, hdx + 0.2, hdy - 1, hdx - 1, hdy + 4, hdx - 3, hdy + 5);
    rc(c, C.hair, hdx + 1.6, hdy - 0.9, 2.6, 0.6); rc(c, C.eye, hdx + 2.4, hdy - 0.1, 1.4, 1); rc(c, C.lip, hdx + 2.2, hdy + 2.6, 1.6, 0.8);
    // striped lappets on either side of the face, the gold band, the crescent
    for (const [x0, x1, len] of [[-2.6, -5.4, 11], [4.6, 5.8, 9]]) for (let k = 0; k < len; k += 1.6) rc(c, (k / 1.6 | 0) % 2 ? C.gd2 : C.gold, hdx + x0 + (x1 - x0) * k / len - 0.9, hdy - 2.4 + k, 1.9, 1.4);
    ln(c, hdx - 3.6, hdy - 2.8, hdx + 0.8, hdy - 4.6, 1, C.gold); ln(c, hdx + 0.8, hdy - 4.6, hdx + 5, hdy - 2.6, 1, C.gold);
    rc(c, C.gold, hdx + 0.2, hdy - 7.4, 1.6, 3); rc(c, C.gl, hdx + 0.1, hdy - 5.4, 1.8, 1.4);
    c.strokeStyle = C.gold; c.lineWidth = 1.2; c.beginPath(); c.arc(hdx + 1, hdy - 9.8, 2.9, -0.45, 3.6); c.stroke();
    // whip arm, the second scarf, and the coil hanging from her hand
    arm(P.f); scarf(P.f, 1, 30, C.rd2, C.rd3);
    ln(c, P.f[0], P.f[1], P.f[2], P.f[3], 2.7, C.sk); ln(c, P.f[2], P.f[3], P.f[4], P.f[5], 2.2, C.sk); jewels(P.f);
    const [wx, wy] = P.hand;
    ln(c, wx - 0.6, wy, wx + 2, wy + 0.8, 1.7, C.gold);
    if (q.coil) {
      const sway = q.sw * 0.5;
      c.strokeStyle = C.whip; c.lineWidth = 1.3; c.beginPath(); c.moveTo(wx + 2, wy + 0.8);
      c.bezierCurveTo(wx + 9, wy + 3, wx + 10 + sway, wy + 14, wx + 6 + sway, 46);
      c.bezierCurveTo(wx + 2 + sway, 55, wx + 12, 56, wx + 9, 60.6);
      c.bezierCurveTo(wx + 7, 63, wx - 1, 62.6, wx + 1, 60); c.bezierCurveTo(wx + 2, 58.4, wx + 5, 59, wx + 4, 60.6); c.stroke();
      ln(c, wx + 6 + sway, 45, wx + 5 + sway, 50, 0.6, C.whip2);
    }
    return [cx, 62];
  });
  if (!s.cl) { s.cl = 1; s.bx -= CL_AX; s.by -= CL_AY; }   // so that ds() and the scenes place her like any 64 px figure
  return s;
}

function mkB(i, m, t, form = 1, skin = 0) {
  if (i === 7) return mkMid(form >= 2 ? 2 : 1, m === "walk" ? "walk" : "idle", m === "walk" ? t % 5 : (t >> 1) % 4);
  if (i === 8 || i === 9) return mkArg(i === 8 ? 1 : form >= 3 ? 3 : 2, m === "walk" ? "walk" : "idle", m === "walk" ? t % 5 : (t >> 1) % 4);
  const d = { ...BD[i] };
  if (skin === 1) { d.c = "#51234b"; d.a = "#ff9ebf"; }
  if (skin === 2) { d.c = "#36204f"; d.a = "#c8a8ff"; }
  if (i === 7 && form >= 2) { d.c = "#80621b"; d.a = "#fff0a0"; d.arms = 4; }
  if (i === 9 && form >= 3) { d.c = "#541018"; d.a = "#ff5265"; d.hr = 2; d.s = 1.72; }
  if (i === 17 && form >= 2) { d.c = "#38060d"; d.a = "#ff3022"; d.k = "b"; d.h = 3; d.t = 2; d.hr = 2; d.s = 2; }

  return spr("B" + i + "-" + form + "-" + skin + m + t, c => {
    const o = pz(m === "walk" ? "walk" : m === "atk" ? "atk" : "idle", t / 8);
    const K = d.c, A = d.a, wu = m === "wu", ak = m === "atk", b = d.k === "b", hy = (b ? 42 : 44) + o.bob, sw = Math.sin(t * 0.8);
    if (d.w) {
      pg(c, K, 28, hy - 24, 4, hy - 40 + sw * 4, 8, hy - 12, 26, hy - 8);
      pg(c, K, 36, hy - 24, 60, hy - 40 + sw * 4, 56, hy - 12, 38, hy - 8);
    }
    if (d.t) {
      ln(c, b ? 10 : 24, hy - 4, 3, hy - 18 + sw * 3, 3, K);
      if (d.t > 1) { c.fillStyle = A; c.beginPath(); c.arc(3, hy - 20 + sw * 3, 3, 0, 7); c.fill(); }
    }
    if (b) {
      for (const [x, a] of [[17, o.b], [23, o.f], [41, o.f], [47, o.b]]) leg(c, x, hy, 20, a, 6, K);
      pg(c, K, 10, hy - 14, 52, hy - 14, 54, hy + 2, 8, hy + 2);
    } else {
      leg(c, 28, hy, 18, o.b, 6, K); leg(c, 36, hy, 18, o.f, 6, K);
      const hm = d.r ? hy + 14 : hy;
      pg(c, K, 20, hm, 44, hm, 38, hy - 26, 26, hy - 26);
    }
    if (d.u) pg(c, K, 40, hy - 14, 54, hy - 14, 50, hy - 38, 42, hy - 38);
    rc(c, A, b ? 12 : 22, hy - 8, b ? 38 : 20, 3);
    const fy = b ? (d.u ? hy - 36 : hy - 20) : hy - 32, fx = b ? (d.u ? 46 : 52) : 34;
    for (let h = 0; h < d.h; h++) {
      const u = h - (d.h - 1) / 2;
      const x = d.h > 1 && !b ? fx + u * 9 : fx + (b ? Math.abs(u) * 2 : 0);
      const y = d.h > 1 && b ? fy + u * 12 : fy - (d.h > 1 ? (1 - Math.abs(u)) * 3 : 0);
      rc(c, K, x - 6, y - 6, 12, 12);
      if (b && !d.u) rc(c, K, x + 5, y - 1, 6, 5);
      if (d.blind) rc(c, "#171018", x - 5, y - 2, 10, 3);
      else rc(c, "#fc3", x + 1, y - 2, 3, 2);
      if (d.hr === 1 || d.hr === 2) for (const s of [-1, 1]) pg(c, "#d8c9a3", x + s * 6, y - 4, x + s * (d.hr === 2 ? 12 : 8), y - (d.hr === 2 ? 11 : 12), x + s * 2, y - 6);
      if (d.hr === 3) for (let q = -2; q < 3; q++) pg(c, "#c9a227", x + q * 2.5 - 1, y - 6, x + q * 2.5, y - 11, x + q * 2.5 + 1, y - 6);
      if (d.hr === 4) pg(c, K, x - 7, y + 6, x + 7, y + 6, x, y - 11);
      if (d.hr === 5) { rc(c, A, x - 6, y - 7, 12, 5); rc(c, "#c22", x - 1, y - 12, 3, 6); }
    }
    if (!b) {
      const hx = ak ? 53 : 49, hy2 = wu ? 14 : ak ? 34 + o.f * 4 : 32 + o.f * 2, tx = ak ? 61 : 57, ty = wu ? 0 : ak ? 44 + o.f * 5 : 56;
      ln(c, 40, 22, hx, hy2, 6, K);
      if (d.arms) for (const [x1, y1, x2, y2] of [[23, 20, 14, 31], [41, 20, 50, 31], [23, 29, 13, 43], [41, 29, 51, 43]]) {
        ln(c, x1, y1, x2, y2, 3, K); ln(c, x1, y1, x2, y2, 1, A); rc(c, A, x2 - 2, y2 - 1, 4, 4);
      }
      if (d.p === 1 || d.p === 2) {
        ln(c, hx, hy2, tx, ty, 2, "#8a6a40");
        if (d.p === 1) rc(c, A, tx - 4, ty - 2, 8, 4);
        else pg(c, A, tx - 4, ty - 5, tx + 4, ty - 5, tx, ty + 3);
      }
      if (d.p === 3) { c.fillStyle = A; c.beginPath(); c.arc(hx + 2, hy2 + 6, 6, 0, 7); c.fill(); }
      if (d.p === 4) { // Homer's golden lyre / scroll
        c.strokeStyle = "#e2b85b"; c.lineWidth = 2; c.beginPath(); c.arc(hx + 2, hy2 - 2, 6, 0, Math.PI); c.stroke();
        ln(c, hx - 3, hy2 - 2, hx - 3, hy2 - 9, 1.5, "#f0d18b");
        ln(c, hx + 7, hy2 - 2, hx + 7, hy2 - 9, 1.5, "#f0d18b");
        ln(c, hx + 2, hy2 - 8, hx + 2, hy2 + 3, 1, "#fff4c2");
      }
      if (d.p === 5) { // Virgil's tome & laurel staff
        ln(c, hx, hy2 + 8, hx + 4, hy2 - 14, 2, "#8a6a40");
        rc(c, "#7a1818", hx - 3, hy2 + 2, 7, 9); rc(c, "#c9a227", hx - 3, hy2 + 2, 7, 2);
        rc(c, "#5cb864", hx + 2, hy2 - 16, 4, 4);
      }
    }
  });
}

function dV() {
  // Virgil's Echo: the blue, ghostly form that waits in later circles
  const f = (tm / 9 | 0) % 6, k = 1.2, s = mkVir(1, "idle", f);
  const ex = vg.x, gy = G - lift(ex), ey = gy, fc = Math.sign(p.x - ex) || 1;   // on the land, hills and all (his particles are lifted by drawFx)
  X.globalAlpha = 0.16 + 0.05 * Math.sin(tm / 18); X.fillStyle = "#8ab4ff"; X.beginPath(); X.arc(ex, gy - 28, 34, 0, 7); X.fill();
  X.globalAlpha = 0.86 + 0.08 * Math.sin(tm / 14);
  ds(s, ex + fc * 6 * k, ey, fc, k);
  X.globalAlpha = 1;
  X.fillStyle = "#a8ccff"; X.font = FONT(8); X.textAlign = "center";
  X.fillText("Echo of Virgil", ex, gy - 72);
}
