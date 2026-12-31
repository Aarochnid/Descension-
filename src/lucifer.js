// ===== Lucifer: the final boss (Circle 9, trial 10) =====
// One health bar of two layers. Phase I: the Angel, flying (golden wings, white robe, blond hair). Phase II: the True Fallen, teleporting and much faster
// (four tattered wings, blue horns, a blue X on the chest, a ragged robe). He starts seated on a throne, stands and spreads his wings, changes in blue flame at half health,
// and on death the floor breaks apart beneath him and he falls into the lake of fire.
// Sprite: front-on like Plutus / Antaeus, facing +x, baseline on y = 0 (the hem of the robe), body centre on x = 0, own 150x130-unit canvas drawn at LC_K.
//   ta torso lean (+ forward), by body drop, fa / ba = [upper, fore] absolute angles of the front / back arm (0 = forward, +pi/2 = down, -pi/2 = up),
//   w wing spread 0..1, wf wing flap (radians), hd head pitch, sw sword angle (null = none), sl sword length, rt robe sway, ey eye glow, mo mouth.

const LC_C = {
  skin: "#f0d2b0", skinMd: "#c79f7c", skinDk: "#8a6650",
  hair: "#f1cf6a", hairMd: "#d1a83c", hairDk: "#8a6a1e",
  robe: "#f4f1ea", robeMd: "#cfc9bd", robeDk: "#8f8a85", robeVd: "#5a5658", gold: "#e8b84a", goldHi: "#ffe9a0", goldDk: "#9a6c1a",
  wing: "#d9ae6a", wingHi: "#f6dba0", wingMd: "#b3834a", wingDk: "#7a5326",
  fskin: "#5a4468", fskinMd: "#3e2d4d", fskinDk: "#241a30", fhair: "#1c1426",
  frobe: "#241b33", frobeMd: "#352748", frobeDk: "#110c1a", fmem: "#2d2140", fmemHi: "#4b3768", fbone: "#1a1226",
  blue: "#4fb6ff", blueHi: "#c6ecff", blueMd: "#2a78d8", blueDk: "#16407e",
  fire: "#ff8a2a", fireHi: "#ffd36a", fireDk: "#c2330f", steel: "#e8eef6", steelDk: "#8f9db4"
};
const LC_K = 1.05;                                        // draw scale (the body is ~42 units tall = ~59 px; Dante is ~32)
const LC_UW = 150, LC_UH = 130, LC_AX = 75, LC_AY = 112; // canvas units and the anchor (centre, baseline)

const LC_LOOK = { hi: 1.25, lo: 0.7, out: [10, 6, 18], white: "rgba(255,240,240,0.78)" };   // also Dante and the circle NPCs
function lcSpr(k, fn) { return SC[k] || mkSprite(k, LC_UW, LC_UH, LC_AX, LC_AY, fn, LC_LOOK); }
function dsLuc(s, x, y, f, k = LC_K, flash = 0, al = 1) {
  if (seOn()) k *= SE_LK;
  X.save();
  if (al < 1) X.globalAlpha = Math.max(0, al);
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  blit(X, s, -LC_AX, -LC_AY, flash);
  X.restore();
}

// ===== Poses =====
const lcLerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lcLerp(v, b[i], t)) : typeof a === "number" ? a + (b - a) * t : (t < 0.5 ? a : b);
const lcSm = t => t * t * (3 - 2 * t);
const LC_D = { ph: 0, sp: 0, ta: 0, by: 0, fa: [1.25, 1.35], ba: [1.1, 1.2], w: 0.35, wf: 0, hd: 0, sw: null, sl: 1, rt: 0, ey: 0.4, mo: 0, hl: 0, fo: 0 };
const lcF = o => Object.assign({}, LC_D, o);
const lcTw = (a, b, n) => Array.from({ length: n }, (_, i) => { const t = lcSm(n === 1 ? 0 : i / (n - 1)), r = {}; for (const k in a) r[k] = lcLerp(a[k], b[k], t); return r; });
const LC_P = (() => {
  const P = {};
  P.idle = [0, 1, 2, 3, 2, 1].map(i => lcF({ by: -Math.sin(i / 6 * 6.28) * 1.2, w: 0.5, wf: Math.sin(i / 3) * 0.1, rt: Math.sin(i / 2) * 1, fa: [1.2 + i * 0.03, 1.3], ba: [1.15, 1.25] }));
  P.sit = [lcF({ by: 9, w: 0.12, fa: [0.7, 0.2], ba: [0.9, 0.5], ta: -0.05, ey: 0.1, hd: 0.15, fo: 1 }), lcF({ by: 9, w: 0.12, fa: [0.7, 0.2], ba: [0.9, 0.5], ta: -0.05, ey: 0.1, hd: 0.1, fo: 1 })];
  P.stand = lcTw(P.sit[0], lcF({ by: 0, w: 0.2, fa: [1.2, 1.3], ba: [1.15, 1.25], ey: 0.5, fo: 0 }), 4);
  P.spread = lcTw(lcF({ w: 0.2, fa: [1.2, 1.3], ba: [1.15, 1.25] }), lcF({ w: 1, hd: -0.35, fa: [0.4, 0.2], ba: [0.55, 0.3], by: -3, ey: 1, hl: 1 }), 4);
  P.spreadHold = [lcF({ w: 1, hd: -0.35, fa: [0.4, 0.2], ba: [0.55, 0.3], by: -3, ey: 1, hl: 1, wf: 0 }), lcF({ w: 1, hd: -0.35, fa: [0.4, 0.2], ba: [0.55, 0.3], by: -4, ey: 1, hl: 1, wf: -0.14 }), lcF({ w: 1, hd: -0.35, fa: [0.4, 0.2], ba: [0.55, 0.3], by: -3, ey: 1, hl: 1, wf: 0.08 })];
  P.fly = [0, 1, 2, 3].map(i => lcF({ ta: 0.2, by: -Math.sin(i / 4 * 6.28) * 1.5, w: 0.8, wf: [0.3, 0, -0.3, 0][i], rt: -2.5, fa: [0.9, 0.7], ba: [1.3, 1.3], ey: 0.6 }));
  P.aim = [lcF({ ta: -0.08, w: 0.9, fa: [-0.55, -0.9], ba: [-0.7, -1.0], hl: 0.6, ey: 0.8 }), lcF({ ta: -0.1, w: 0.95, fa: [-0.8, -1.1], ba: [-0.9, -1.2], hl: 1, ey: 1, wf: -0.1 })];
  P.shoot = [lcF({ ta: 0.12, w: 1, fa: [0, 0.02], ba: [0.15, 0.1], hl: 1, ey: 1, mo: 0.5 }), lcF({ ta: 0.1, w: 0.9, fa: [0.05, 0.05], ba: [0.2, 0.2], hl: 0.5, ey: 1 })];
  P.sword0 = [lcF({ ta: -0.1, w: 0.7, fa: [-0.9, -1.4], ba: [0.3, 0.5], sw: -1.5, sl: 0.3, ey: 0.9 }), lcF({ ta: -0.12, w: 0.8, fa: [-1.0, -1.3], ba: [0.3, 0.5], sw: -1.25, sl: 0.7, ey: 1 }), lcF({ ta: -0.12, w: 0.85, fa: [-1.0, -1.25], ba: [0.25, 0.5], sw: -1.1, sl: 1, ey: 1, wf: -0.1 })];
  P.sword1 = [lcF({ ta: -0.3, w: 0.9, fa: [-1.6, -2.5], ba: [0.6, 0.8], sw: -2.4, sl: 1, ey: 1, hd: -0.1 })];
  P.slashA = [lcF({ ta: 0.35, w: 0.6, fa: [-0.2, 0.7], ba: [1.0, 1.2], sw: 0.7, sl: 1, ey: 1, mo: 0.4 }), lcF({ ta: 0.3, w: 0.6, fa: [0.2, 0.9], ba: [1.0, 1.2], sw: 1.0, sl: 1, ey: 1 })];
  P.slashB = [lcF({ ta: 0.3, w: 0.6, fa: [0.9, 0.1], ba: [0.9, 1.2], sw: 0.1, sl: 1, ey: 1, mo: 0.4 }), lcF({ ta: 0.3, w: 0.6, fa: [0.7, -0.1], ba: [0.9, 1.2], sw: -0.1, sl: 1, ey: 1 })];
  P.slashC = [lcF({ ta: 0.35, w: 0.6, fa: [-0.9, -0.2], ba: [1.0, 1.2], sw: -0.3, sl: 1, ey: 1, mo: 0.4 }), lcF({ ta: 0.35, w: 0.6, fa: [-0.3, 0.5], ba: [1.0, 1.2], sw: 0.5, sl: 1, ey: 1 })];
  P.raise = [lcF({ ta: -0.1, w: 0.9, by: -2, fa: [-1.35, -1.55], ba: [-1.75, -1.6], ey: 1, hl: 0.7 }), lcF({ ta: -0.12, w: 1, by: -4, fa: [-1.45, -1.55], ba: [-1.7, -1.6], ey: 1, hl: 1, wf: -0.15 })];
  P.point = [lcF({ ta: 0.12, w: 1, by: -3, fa: [1.2, 1.4], ba: [1.5, 1.5], hl: 1, ey: 1, hd: 0.2, wf: -0.05 }), lcF({ ta: 0.14, w: 1, by: -3, fa: [1.45, 1.5], ba: [1.45, 1.5], hl: 1, ey: 1, hd: 0.25, mo: 0.6 })];
  P.flare = [lcF({ ta: -0.05, w: 0.9, fa: [-1.0, -2.2], ba: [-1.2, -2.3], hl: 0.5, ey: 1 }), lcF({ ta: -0.2, w: 1, by: -3, fa: [-0.5, 0.1], ba: [-2.6, -2.6], hl: 1, ey: 1, hd: -0.4, mo: 0.8, wf: 0.1 }), lcF({ ta: -0.25, w: 1, by: -3, fa: [-0.3, 0.2], ba: [-2.8, -2.8], hl: 1, ey: 1, hd: -0.5, mo: 1 })];
  P.cast = [lcF({ ta: -0.05, w: 0.8, fa: [0.15, -0.5], ba: [0.3, -0.5], hl: 0.6, ey: 0.9 }), lcF({ ta: -0.05, w: 0.9, fa: [0.1, -0.7], ba: [0.2, -0.7], hl: 1, ey: 1, wf: -0.1 })];
  P.hurt = [lcF({ ta: -0.35, w: 0.6, fa: [0.9, 1.2], ba: [0.5, 0.9], hd: -0.2, ey: 0.2, mo: 0.6 }), lcF({ ta: -0.45, w: 0.5, by: 2, fa: [0.7, 1.0], ba: [0.4, 0.8], hd: -0.3, ey: 0.2, mo: 0.8 })];
  P.vanish = [lcF({ ta: 0.1, w: 0.8, fa: [-0.4, -1.0], ba: [-0.5, -1.1], ey: 1 }), lcF({ ta: -0.1, w: 0.5, by: -2, ey: 1 })];
  P.dive = [lcF({ ta: 1.2, by: -4, w: 0.45, wf: 0.5, fa: [0.2, 0.3], ba: [0.4, 0.5], hd: 0.5, ey: 1, mo: 0.7, rt: 4 })];
  P.land = [lcF({ ta: 0.4, by: 6, w: 0.9, fa: [1.8, 1.8], ba: [1.7, 1.8], ey: 1, hd: 0.3, mo: 0.8 }), lcF({ ta: 0.2, by: 3, w: 0.8, fa: [1.5, 1.6], ba: [1.4, 1.6], ey: 1, hd: 0.1 })];
  P.burn = [lcF({ w: 0.9, fa: [-0.3, -0.1], ba: [-2.8, -2.9], hd: -0.4, hl: 1, ey: 1, mo: 1, by: -3 }), lcF({ w: 1, fa: [-0.1, 0.1], ba: [-3.0, -3.0], hd: -0.55, hl: 1, ey: 1, mo: 1, by: -4, wf: 0.15 }), lcF({ w: 1, fa: [-0.5, -0.2], ba: [-2.7, -2.8], hd: -0.5, hl: 1, ey: 1, mo: 1, by: -4, wf: -0.12 })];
  P.panic = [lcF({ ta: -0.2, by: -1, w: 1, wf: 0.35, fa: [-1.1, -0.6], ba: [-0.6, -0.2], hd: -0.4, ey: 0.9, mo: 1, rt: 3 }), lcF({ ta: 0.2, by: 1, w: 0.7, wf: -0.35, fa: [-0.4, 0.3], ba: [-1.4, -0.9], hd: 0.1, ey: 0.9, mo: 1, rt: -3 }), lcF({ ta: -0.1, by: -2, w: 1, wf: 0.3, fa: [0.2, -0.4], ba: [-1.0, -1.4], hd: -0.2, ey: 0.9, mo: 1, rt: 4 }), lcF({ ta: 0.25, by: 0, w: 0.6, wf: -0.4, fa: [-1.3, -1.1], ba: [0.1, 0.6], hd: 0.2, ey: 0.9, mo: 1, rt: -4 })];
  P.fall = [lcF({ ta: -0.3, by: 0, w: 0.9, wf: 0.5, fa: [-1.6, -1.2], ba: [-1.9, -1.4], hd: -0.6, ey: 1, mo: 1, rt: 5 }), lcF({ ta: -0.3, by: 0, w: 0.9, wf: -0.5, fa: [-1.4, -1.0], ba: [-2.0, -1.6], hd: -0.6, ey: 1, mo: 1, rt: -5 })];
  // the change, the fall, and the new moves
  P.clutch = [lcF({ ta: -0.25, w: 0.35, by: 1, fa: [2.2, -2.5], ba: [1.0, -0.6], hd: -0.35, ey: 0.3, mo: 0.7 })];
  P.kneel = [lcF({ ta: 0.25, w: 0.5, by: 13, fa: [1.5, 1.5], ba: [1.6, 1.6], hd: 0.4, ey: 0.4, mo: 0.5, wf: 0.2 })];
  P.claw = [lcF({ ta: 0.55, w: 0.95, by: 12, wf: -0.3, fa: [0.6, 1.3], ba: [1.0, 1.5], hd: 0.1, mo: 0.8, sp: 0.6 }), lcF({ ta: 0.35, w: 1, by: 8, wf: 0.35, fa: [-0.1, 0.9], ba: [0.8, 1.4], hd: -0.2, ey: 1, mo: 1, sp: 0.2 })];
  P.hang = [lcF({ w: 0.25, wf: 0.3, fa: [-1.45, -1.55], ba: [-1.7, -1.6], hd: -0.4, ey: 0.9, mo: 0.8, rt: 2 }), lcF({ w: 0.45, wf: -0.2, fa: [-1.5, -1.6], ba: [-1.65, -1.55], hd: -0.5, ey: 1, mo: 1, rt: -2 })];
  P.slip = [lcF({ w: 0.7, wf: 0.4, fa: [-1.45, -1.55], ba: [2.6, 2.2], hd: -0.5, ey: 1, mo: 1, rt: 3 })];
  return P;
})();

// ----- skeleton -----
function lcPts(q) {
  const S0 = [0, -48 + q.by * 0.7], H = [0, -31 + q.by * 0.4];
  const sx = Math.sin(q.ta) * 6, S = [S0[0] + sx, S0[1] + (1 - Math.cos(q.ta)) * 4];
  const a1 = 10.5, a2 = 10;
  const arm = (a, side) => {
    const sh = [S[0] + side * 3.2, S[1] + 1], e = [sh[0] + Math.cos(a[0]) * a1, sh[1] + Math.sin(a[0]) * a1];
    return { sh, e, h: [e[0] + Math.cos(a[1]) * a2, e[1] + Math.sin(a[1]) * a2] };
  };
  const head = [S[0] + Math.sin(q.ta) * 2.5, S[1] - 8.5 + Math.abs(q.hd) * 0.8];
  return { S, H, head, F: arm(q.fa, 1), B: arm(q.ba, -1) };
}
const lcPose = e => { const t = LC_P[e.am || "idle"] || LC_P.idle; return t[((e.af | 0) % t.length + t.length) % t.length]; };
const lcWorld = (e, pt) => [e.x + e.f * LC_K * pt[0], e.y + LC_K * pt[1]];

// ----- drawing helpers -----
const lcPoly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const lcLine = (c, pts, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
const lcDot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
function lcBone(c, x0, y0, x1, y1, w0, w1, cols) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  lcPoly(c, [x0 + nx * w0, y0 + ny * w0, x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1, x0 - nx * w0, y0 - ny * w0], cols[1]);
  lcPoly(c, [x0 + nx * w0, y0 + ny * w0, x1 + nx * w1, y1 + ny * w1, x1 + nx * w1 * 0.1, y1 + ny * w1 * 0.1, x0 + nx * w0 * 0.1, y0 + ny * w0 * 0.1], cols[2]);
  lcPoly(c, [x0 - nx * w0, y0 - ny * w0, x1 - nx * w1, y1 - ny * w1, x1 - nx * w1 * 0.4, y1 - ny * w1 * 0.4, x0 - nx * w0 * 0.4, y0 - ny * w0 * 0.4], cols[0]);
}

// Feathered angel wing: n feathers fanned from the shoulder between angles a0..a1 (measured from straight up, outward), length L.

function lcFeathers(c, s, bx, by, a0, a1, L, n, col, hi, dk) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1), a = a0 + (a1 - a0) * t, l = L * (0.72 + 0.28 * Math.sin(t * 2.2 + 0.7)), w = 3.2 + l * 0.05;
    const dx = Math.sin(a) * s, dy = -Math.cos(a), nx = -dy, ny = dx;
    const tx = bx + dx * l, ty = by + dy * l, mx = bx + dx * l * 0.55, my = by + dy * l * 0.55;
    lcPoly(c, [bx, by, mx + nx * w, my + ny * w, tx, ty, mx - nx * w * 0.8, my - ny * w * 0.8], i % 2 ? col : hi);
    lcLine(c, [bx + dx * 4, by + dy * 4, tx - dx * 2, ty - dy * 2], dk, 0.55);
  }
}
// ----- the painter -----
// Both forms: tall, two pairs of wings, a long robe to the floor. q.ph phases the hair, the hems and the feather tips.
// m is the change from one form to the other (null when he is wholly one): crack, burn, ash, horn, tear, x (each 0..1).
const LUD = { sk: "#e8c4a8", skd: "#b88c74", hair: "#e8b873", hairMd: "#c08e54", hairDk: "#8a5e38", robe: "#e6d2c6", robeMd: "#bfa59a", robeDk: "#8c716a", gold: "#d9a85a",
  wing: "#c99a68", wingHi: "#e8c28a", wingDk: "#8a6244", fsk: "#4c4260", fskd: "#2c2440", frobe: "#4a3a58", frobeMd: "#64506c", frobeDk: "#2a2038",
  mem: "#3c3050", memHi: "#56486c", memDk: "#251c34", blue: "#5a9cff", blueHi: "#d6e8ff", blueDk: "#1c4ea8", ash: "#6e6670" };
const lcHex = (a, b, t) => { const n = i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0"); return "#" + n(1) + n(3) + n(5); };
const lcQ = (p0, p1, p2, t) => [(1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]];

// One wing. The leading edge sweeps from the back up and out to the wrist; feathers (or torn membrane) hang from it.
function lcWing(c, s, root, up, spread, wf, ph, fallen, burn, open) {
  const o = open, a = wf * 0.7 * -1, L = (up ? 36 : 31) * (0.62 + 0.38 * spread) * o;
  const elev = (up ? 1.02 : 0.28) * (0.55 + 0.45 * spread) - a, wx = root[0] + s * Math.cos(elev) * L * 0.86, wy = root[1] - Math.sin(elev) * L * 0.86;
  const mid = [root[0] + s * L * 0.22, wy - (up ? 7 : 5) * o], tip = [wx + s * 6 * o, wy - 3 * o];
  const edge = t => lcQ(root, mid, [wx, wy], t), drop = (up ? 30 : 30) * o;
  if (!fallen) {
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), gone = burn > (1 - t) * 0.86 + 0.07;   // the fire takes the longest feathers first
      if (gone) { if (burn < (1 - t) * 0.86 + 0.2) { const [x, y] = edge(t); lcDot(c, x + s * 2, y + 6 + i % 3 * 3, 1.3, i % 2 ? LC_C.blue : LC_C.blueHi); } continue; }
      const [bx, by] = edge(t), len = drop * (0.42 + 0.62 * t * t), sway = Math.sin(ph + i * 0.8) * 1.1;
      const ex = bx + s * (2 + 7 * t) * o + sway, ey = by + len, w = 2.5 * o;
      lcPoly(c, [bx - w, by - 1, bx + w, by - 1, (bx + ex) / 2 + s * 3.6 * o + w, (by + ey) / 2, ex, ey, (bx + ex) / 2 + s * 0.6 - w, (by + ey) / 2 + 1], i % 3 === 0 ? LUD.wingDk : i % 2 ? LUD.wing : LUD.wingHi);
      lcLine(c, [bx, by + 2, ex, ey - 2], LUD.wingDk, 0.5);
    }
    for (let i = 0; i < 7; i++) { const t = i / 6; if (burn > (1 - t) * 0.86 + 0.07) continue; const [bx, by] = edge(t); lcPoly(c, [bx - 2.6, by - 1, bx + 2.6, by - 1.6, bx + s * 4, by + 9 * o], i % 2 ? LUD.wingHi : LUD.wing); }   // coverts
    if (burn < 0.9) { c.strokeStyle = LUD.wingHi; c.lineWidth = 2.6; c.beginPath(); c.moveTo(root[0], root[1]); c.quadraticCurveTo(mid[0], mid[1], wx, wy); c.lineTo(tip[0], tip[1]); c.stroke(); }
    else { c.strokeStyle = "#3a2a2a"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(root[0], root[1]); c.quadraticCurveTo(mid[0], mid[1], wx, wy); c.stroke(); }
  } else {
    const pts = [], n = 6;
    for (let i = n; i >= 0; i--) {   // the ragged lower edge, from the wrist home
      const t = i / n, [bx, by] = edge(t), len = drop * (0.34 + 0.7 * t * t), sway = Math.sin(ph + i) * 1.2;
      pts.push(bx + s * (3 + 6 * t) * o + sway, by + len * (i % 2 ? 1.06 : 0.9));
      if (i) pts.push(bx - s * 2.4, by + len * 0.42);
    }
    c.fillStyle = LUD.mem; c.beginPath(); c.moveTo(root[0], root[1]); c.quadraticCurveTo(mid[0], mid[1], wx, wy); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill();
    for (let i = 1; i <= n; i += 1) { const t = i / n, [bx, by] = edge(t), len = drop * (0.34 + 0.7 * t * t); lcLine(c, [bx, by, bx + s * (3 + 6 * t) * o + Math.sin(ph + i) * 1.2, by + len * (i % 2 ? 1.06 : 0.9)], i % 2 ? LUD.memHi : LUD.memDk, 1.1); }
    c.globalCompositeOperation = "destination-out";   // holes burnt through
    for (const [t, d, r] of [[0.55, 0.45, 2.1], [0.82, 0.3, 1.7], [0.36, 0.5, 1.3]]) { const [bx, by] = edge(t); c.beginPath(); c.ellipse(bx + s * 4, by + drop * d, r * o, r * 1.7 * o, s * 0.5, 0, 7); c.fillStyle = "#000"; c.fill(); }
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = LUD.memHi; c.lineWidth = 2.4; c.beginPath(); c.moveTo(root[0], root[1]); c.quadraticCurveTo(mid[0], mid[1], wx, wy); c.stroke();
    lcLine(c, [wx, wy, tip[0], tip[1] - 2], LUD.memDk, 1.6);
  }
}
function lcWings(c, q, F, P, m) {
  const S = P.S, sp = q.w;
  for (const s of [-1, 1]) for (const up of [true, false]) {
    const root = [S[0] + s * 3, S[1] + (up ? 2 : 10)], wf = q.wf;
    if (m) { if (m.tear > 0) lcWing(c, s, root, up, sp, wf, q.ph, 1, 0, 0.35 + 0.65 * m.tear); if (m.burn < 1) lcWing(c, s, root, up, sp, wf, q.ph, 0, m.burn, 1); }
    else lcWing(c, s, root, up, sp, wf, q.ph, F, 0, 1);
  }
}

function lcSword(c, q, P, F) {
  if (q.sw == null || q.sl <= 0.05) return;
  const h = P.F.h, L = 26 * q.sl, a = q.sw, dx = Math.cos(a), dy = Math.sin(a);
  const bl = F ? [LC_C.blueDk, LC_C.blue, LC_C.blueHi] : [LC_C.goldDk, LC_C.fire, LC_C.fireHi];
  lcLine(c, [h[0] - dx * 3.5, h[1] - dy * 3.5, h[0] + dx * 1.5, h[1] + dy * 1.5], LC_C.goldDk, 2);
  lcLine(c, [h[0] + dy * 4, h[1] - dx * 4, h[0] - dy * 4, h[1] + dx * 4], LC_C.gold, 1.6);
  lcLine(c, [h[0] + dx * 2, h[1] + dy * 2, h[0] + dx * (2 + L), h[1] + dy * (2 + L)], bl[0], 4.2);
  lcLine(c, [h[0] + dx * 2, h[1] + dy * 2, h[0] + dx * (2 + L), h[1] + dy * (2 + L)], bl[1], 3);
  lcLine(c, [h[0] + dx * 3, h[1] + dy * 3, h[0] + dx * (1 + L), h[1] + dy * (1 + L)], bl[2], 1.1);
}

function lcArm(c, A, k) {   // k: 0 the angel .. 1 the fallen
  const col = lcHex(LUD.sk, LUD.fsk, k), dk = lcHex(LUD.skd, LUD.fskd, k);
  lcLine(c, [A.sh[0], A.sh[1], A.e[0], A.e[1]], dk, 3); lcLine(c, [A.e[0], A.e[1], A.h[0], A.h[1]], dk, 2.3);
  lcLine(c, [A.sh[0], A.sh[1] - 0.4, A.e[0], A.e[1] - 0.4], col, 2); lcLine(c, [A.e[0], A.e[1] - 0.4, A.h[0], A.h[1] - 0.4], col, 1.4);
  const an = Math.atan2(A.h[1] - A.e[1], A.h[0] - A.e[0]);
  for (const d of [-0.45, 0, 0.45]) lcLine(c, [A.h[0], A.h[1], A.h[0] + Math.cos(an + d) * (3 + k * 1.6), A.h[1] + Math.sin(an + d) * (3 + k * 1.6)], col, 0.9);
  lcDot(c, A.h[0], A.h[1], 1.6, col);
  if (k < 0.5) { const x = (A.sh[0] + A.e[0]) / 2, y = (A.sh[1] + A.e[1]) / 2; lcLine(c, [x - 2, y - 0.6, x + 2, y + 0.6], LUD.gold, 1.2); }
  else for (const t of [0.35, 0.8]) { const x = A.sh[0] + (A.e[0] - A.sh[0]) * t, y = A.sh[1] + (A.e[1] - A.sh[1]) * t; lcLine(c, [x - 1.8, y + 0.8, x + 1.8, y - 0.8], LC_C.blue, 0.9); }
}

function lcDraw(c, q, F, m) {
  const P = lcPts(q), S = P.S, H = P.H, k = m ? m.crack : F ? 1 : 0, ash = m ? m.ash : F ? 1 : 0, horn = m ? m.horn : F ? 1 : 0, ex = m ? m.x : F ? 1 : 0;
  const hx = P.head[0], hy = P.head[1] + q.hd * 1.6, ph = q.ph, rt = q.rt * 1.6;
  lcWings(c, q, F, P, m);
  // long waving hair behind him (burns short and grey as he falls)
  if (ash < 1) {
    for (const [x0, len, side, w] of [[-4, 40, -1, 3], [-2, 30, -1, 2.4], [4, 38, 1, 3], [2, 26, 1, 2.2], [-6, 22, -1, 1.8], [6, 24, 1, 1.8], [0, 34, -1, 2]]) {
      const L = len * (1 - ash * 0.8), col = lcHex(x0 % 4 ? LUD.hair : LUD.hairMd, LUD.ash, ash);
      c.strokeStyle = col; c.lineWidth = w * (1 - ash * 0.5); c.beginPath(); c.moveTo(hx + x0 * 0.6, hy - 2);
      for (let i = 1; i <= 8; i++) { const t = i / 8; c.lineTo(hx + x0 * 0.6 + side * (t * 7) + Math.sin(t * 8 + ph + x0) * 2.8 * t - q.ta * 6 * t + rt * t * 0.5, hy - 2 + L * t); }
      c.stroke();
    }
    if (ash > 0.3) for (let i = 0; i < 8; i++) lcDot(c, hx - 9 + i * 2.6, hy + 8 + ((i * 7 + (ph * 3 | 0)) % 14), 0.8, LUD.ash);
  }
  // the skirt of the robe: layered falls of cloth to the floor, hems curling
  const top = H[1] - 1, rc0 = lcHex(LUD.robe, LUD.frobe, k), rc1 = lcHex(LUD.robeMd, LUD.frobeMd, k), rc2 = lcHex(LUD.robeDk, LUD.frobeDk, k);
  const hem = (x, i) => x * 1.0 + rt + Math.sin(ph + i * 1.7) * 1.4;
  lcPoly(c, [-5, top, 5, top, 8 + rt * 0.4, -14, hem(13, 1), 0.5, hem(6, 2), -3, hem(2, 3), 1, hem(-5, 4), -2, hem(-14, 5), 0.5, -9 + rt * 0.4, -14], rc1);
  for (const [x0, x1, y1, col, i] of [[-4, -11, -6, rc0, 0], [3, 10, -2, rc0, 1], [-1, -3, 0, rc2, 2], [4, 6, -8, rc2, 3], [0, 3, 0, rc0, 4], [-3, -8, 0, rc0, 5]]) {
    const ex1 = hem(x1, i);
    c.fillStyle = col; c.beginPath(); c.moveTo(x0 - 1.8, top + 2); c.quadraticCurveTo(x1 * 0.5 - 2 + rt * 0.4, (top + y1) / 2, ex1, y1); c.quadraticCurveTo(ex1 + (x1 < 0 ? -3.4 : 3.4), y1 - 3 + Math.sin(ph + i) * 1.5, ex1 + (x1 < 0 ? -4.6 : 4.6), y1 - 1.6);
    c.quadraticCurveTo(ex1 + (x1 < 0 ? -1 : 1), y1 + 1.8, x1 * 0.5 + 2.6 + rt * 0.4, (top + y1) / 2 + 3); c.lineTo(x0 + 2.2, top + 2); c.fill();
  }
  for (const x of [-3, 1.6]) lcLine(c, [x, top + 4, x * 2 + rt * 0.5, -5], rc2, 0.6);
  // back arm, torso, front arm
  lcArm(c, P.B, k);
  const sk = lcHex(LUD.sk, LUD.fsk, k), skd = lcHex(LUD.skd, LUD.fskd, k);
  lcPoly(c, [S[0] - 6, S[1] + 0.5, S[0] - 2.5, S[1] - 1.5, S[0] + 2.5, S[1] - 1.5, S[0] + 6, S[1] + 0.5, S[0] + 4.2, S[1] + 8, H[0] + 4.2, H[1], H[0] - 4.2, H[1], S[0] - 4.2, S[1] + 8], sk);
  lcPoly(c, [S[0] - 6, S[1] + 0.5, S[0] - 3.4, S[1] + 2, S[0] - 1.8, S[1] + 8, H[0] - 2, H[1], H[0] - 4.2, H[1], S[0] - 4.2, S[1] + 8], skd);
  if (k < 0.5) {   // the toga over one shoulder, and gold laced on the breast
    lcPoly(c, [S[0] + 2, S[1] - 1, S[0] + 6, S[1] + 0.5, S[0] + 4.4, S[1] + 8, H[0] + 4.6, H[1] + 1, H[0] - 4.6, H[1] + 1, S[0] - 4.4, S[1] + 10], LUD.robe);
    for (let i = 0; i < 3; i++) lcLine(c, [S[0] + 5 - i, S[1] + 2 + i * 4, S[0] - 4.4 + i * 0.6, S[1] + 11 + i * 2.6], i % 2 ? LUD.robeDk : LUD.robeMd, 0.9);
    lcLine(c, [S[0] - 3.6, S[1] + 2, S[0] - 0.6, S[1] + 5.6], LUD.gold, 0.9); lcLine(c, [S[0] - 0.6, S[1] + 2, S[0] - 3.6, S[1] + 5.6], LUD.gold, 0.9); lcLine(c, [S[0] - 4, S[1] + 1.4, S[0] + 1.6, S[1] - 0.4], LUD.gold, 0.8);
    lcLine(c, [H[0] - 4.6, H[1], H[0] + 4.6, H[1] - 0.6], LUD.gold, 1.4);
  } else {
    for (let i = 0; i < 4; i++) { lcLine(c, [S[0] - 3.6 + i * 0.3, S[1] + 8.4 + i * 2.2, S[0] - 0.4, S[1] + 9.2 + i * 2.2], skd, 0.6); lcLine(c, [S[0] + 3.6 - i * 0.3, S[1] + 8.4 + i * 2.2, S[0] + 0.4, S[1] + 9.2 + i * 2.2], skd, 0.6); }
    lcPoly(c, [H[0] - 4.6, H[1] - 2, H[0] + 4.6, H[1] - 6, H[0] + 6, H[1] + 2, H[0] - 6, H[1] + 2], LUD.frobeDk); lcLine(c, [H[0] - 5, H[1] - 1, H[0] + 4.6, H[1] - 6], LUD.frobeMd, 1.6);
  }
  if (k > 0.05) {   // blue cracks spreading over him
    const lines = [[0, 6, -4, 10, -3, 15], [0, 6, 4, 9, 2, 14], [0, 6, -5, 2, -8, 3], [0, 6, 5, 3, 8, 6], [-3, 15, -4, 20, -1, 24], [2, 14, 5, 19, 3, 26], [0, 6, 1, 0, -2, -4]];
    const n = Math.ceil(lines.length * Math.min(1, m ? k * 1.2 : 0.55));
    for (let i = 0; i < n; i++) { const l = lines[i]; lcLine(c, [S[0] + l[0], S[1] + l[1], S[0] + l[2], S[1] + l[3], S[0] + l[4], S[1] + l[5]], LC_C.blue, 0.8); }
  }
  if (ex > 0) {   // the X
    c.globalAlpha = ex;
    for (const [col, w] of [[LUD.blueDk, 3.2], [LC_C.blue, 2], [LUD.blueHi, 0.8]]) { lcLine(c, [S[0] - 4.6, S[1] + 1.6, S[0] + 4.2, S[1] + 11], col, w); lcLine(c, [S[0] + 4.6, S[1] + 1.6, S[0] - 4.2, S[1] + 11], col, w); }
    c.globalAlpha = 1;
  }
  if (ash < 0.6) for (const [s0, len] of [[-1, 30], [1, 24]]) {
    c.strokeStyle = lcHex(LUD.hair, LUD.ash, ash); c.lineWidth = 1.9; c.beginPath(); c.moveTo(hx + s0 * 4, hy);
    for (let i = 1; i <= 8; i++) { const t = i / 8; c.lineTo(hx + s0 * (4 + t * 3.4) + Math.sin(t * 9 + ph + s0) * 2.2, hy + len * (1 - ash * 0.8) * t); }
    c.stroke();
  }
  lcArm(c, P.F, k);
  lcSword(c, q, P, F);
  // head
  lcLine(c, [S[0], S[1] - 1, hx, hy + 3], skd, 2.6);
  c.fillStyle = sk; c.beginPath(); c.ellipse(hx + 0.4, hy, 3.6, 4.5, q.hd * 0.3, 0, 7); c.fill();
  if (ash < 0.6) {   // the fall of golden hair over his eyes
    const h0 = lcHex(LUD.hair, LUD.ash, ash), h1 = lcHex(LUD.hairMd, LUD.ash, ash);
    lcPoly(c, [hx - 5.4, hy + 2, hx - 4.6, hy - 4, hx - 1, hy - 7, hx + 3, hy - 6.4, hx + 5.4, hy - 2.4, hx + 5, hy + 3, hx + 3.2, hy - 0.6, hx + 1.8, hy + 1.2, hx + 0.6, hy - 1.6, hx - 1.4, hy + 1.6, hx - 3, hy - 1.4, hx - 3.6, hy + 4.4], h0);
    for (const [x, y] of [[-4.6, -5], [-1, -7], [2.6, -6.4]]) lcPoly(c, [hx + x, hy + y + 1.6, hx + x - 2.2, hy + y - 2, hx + x + 2, hy + y], h1);
    lcLine(c, [hx - 3, hy - 4, hx - 0.6, hy - 5.4, hx + 2.6, hy - 4], LUD.wingHi, 0.6);
  } else { lcDot(c, hx + 2.3, hy - 0.1, 0.9, q.ey > 0.7 ? LUD.blueHi : LC_C.blue); lcDot(c, hx - 1, hy - 0.1, 0.9, q.ey > 0.7 ? LUD.blueHi : LC_C.blue); lcLine(c, [hx - 2.6, hy - 1.8, hx + 3.8, hy - 2], skd, 0.8); }
  if (ash < 0.6 && q.ey > 0.8) { lcDot(c, hx + 2.4, hy + 0.6, 0.8, "#fff6c8"); lcDot(c, hx - 0.8, hy + 0.6, 0.8, "#fff6c8"); }
  lcLine(c, [hx - 0.4, hy + 2.8, hx + 1.8, hy + 2.8 + q.mo], q.mo > 0.3 ? "#5a2030" : skd, 0.7);
  if (horn > 0.02) {   // horns of blue fire, curling up
    const g = horn * (1 - (q.sp || 0) * 0.6);
    for (const s of [-1, 1]) {
      const bx = hx + s * 2.8, by = hy - 3, w = Math.sin(ph + s) * 1.2;
      const pts = [[bx, by], [bx + s * 4.6 * g, by - 1.6 * g], [bx + s * 5.4 * g, by - 6.4 * g], [bx + s * (3 * g) + w * g, by - 10.4 * g], [bx + s * 5 * g - w * g, by - 14.6 * g]];
      for (const [col, w0] of [[LUD.blueDk, 3.6], [LC_C.blue, 2.3], [LUD.blueHi, 0.9]]) for (let i = 0; i < 4; i++) lcLine(c, [...pts[i], ...pts[i + 1]], col, w0 * (1 - i * 0.2) * (q.sp && (i + (ph * 2 | 0)) % 3 === 0 ? 0.35 : 1));
    }
  }
}

// A drawing of him: a pose at one of four moments of the sway of hair, hems and wing tips; or partway between two poses.
// The in-between drawings are many, so only the latest are kept.
const LC_LRU = [];
function lcKeep(key) { if (!LC_LRU.includes(key)) { LC_LRU.push(key); if (LC_LRU.length > 140) delete SC[LC_LRU.shift()]; } }
const lcTab = (pose, fr) => { const t = LC_P[pose] || LC_P.idle, n = t.length; return t[((fr % n) + n) % n]; };
function mkLuc(F, pose, fr, ph = 0) {
  const tab = LC_P[pose] || LC_P.idle, n = tab.length, fi = ((fr % n) + n) % n, f = F ? 1 : 0, w = ph & 3, key = "LC" + f + pose + fi + "p" + w;
  if (!SC[key]) lcKeep(key);
  return lcSpr(key, c => lcDraw(c, Object.assign({}, tab[fi], { ph: w * 1.5708 }), f));
}
function mkLucBetween(F, a, b, k, ph) {   // k of 3 steps from pose a to pose b
  const f = F ? 1 : 0, w = ph & 3, key = "LCb" + f + a[0] + a[1] + "_" + b[0] + b[1] + "_" + k + "p" + w;
  if (!SC[key]) lcKeep(key);
  return lcSpr(key, c => { const A = lcTab(a[0], a[1]), B = lcTab(b[0], b[1]), q = {}; for (const i in B) q[i] = lcLerp(A[i], B[i], lcSm(k / 3)); q.ph = w * 1.5708; lcDraw(c, q, f); });
}
// his change, in 24 drawings over the whole of it
function mkLucTurn(t) {
  const n = Math.min(24, t * 25 / LC_TF | 0), at = n / 25 * LC_TF, key = "LCt" + n;
  if (!SC[key]) lcKeep(key);
  return lcSpr(key, c => {
    const r = (a, b) => Math.max(0, Math.min(1, (at - a) / (b - a)));
    const q = {}, A = LC_P.hurt[1], B = LC_P.clutch[0], C = LC_P.burn[1];
    const u = r(0, 30), v = r(150, 190);
    for (const i in B) q[i] = v > 0 ? lcLerp(B[i], C[i], lcSm(v)) : lcLerp(A[i], B[i], lcSm(u));
    q.ph = n * 1.3;
    lcDraw(c, q, at > 120 ? 1 : 0, { crack: r(10, 80), burn: r(55, 140), ash: r(70, 135), horn: r(100, 160), tear: r(125, 175), x: r(165, 182) });
  });
}

// ===== Tuning =====
const LC_SPOT = 250;           // he stands up when Dante comes this close
const LC_FLY = 2.5;            // phase I flight speed (px per frame)
const LC_HOV1 = 26, LC_HOV2 = 6;   // resting height above the floor
const LC_TF = 200;             // frames of the blue-flame transformation
const LC_DIE = { crack: 90, split: 210, fall: 420, fade: 520 };
let lucDead = [], lucMd = null, lucFlash = 0;
const lcClamp = x => Math.max(50, Math.min(LW - 50, x));
const lcDm = (e, m) => e.dm * m;
const lcMsg = (a, b) => (SET.keys.atk ? a : b);

function lucInit(e) {
  Object.assign(e, { luc: 1, ph: 1, form: 1, ab: [], w: 26, h: 68, mv: 0, cmb: [], cn: 0, rec: 60, am: "sit", af: 0, apT: 0, lc: -1, chain: 0,
    ts: null, sph: 0, ent: 1, eph: 0, et: 0, ghost: 1, f: -1, hy: 0, hyT: 0, al: 1, tf: 0, blCd: 540, clCd: 600, fu: 0, cl: null, dcol: null, wk: 0, spd: 1 });
  e.x = Math.min(e.x, LW - 110);
  lucMd = { x: e.x }; lucSpears = [];
}

// Entrance: seated on the throne; when Dante comes near he stands, spreads his wings and the hall brightens. Untouchable until it is over.
function lucEntrance(e, ad) {
  e.mv = 0; if (e.eph < 3) { e.y = G; e.hy = 0; }
  const t = ++e.et;
  if (e.eph === 0) {
    e.am = "sit"; e.af = (e.bt / 50 | 0) & 1; e.f = -1;
    if (ad < LC_SPOT || e.bt > 1500) { e.eph = 1; e.et = 0; SFX.telegraph(); say("Lucifer stirs upon his throne..."); }
    return;
  }
  if (e.eph === 1) {   // stands up
    e.am = "stand"; e.af = Math.min(3, (t / 22) | 0); e.f = Math.sign(p.x - e.x) || e.f;
    if (t % 14 === 0) { sh = Math.max(sh, 2); }
    if (t >= 92) { e.eph = 2; e.et = 0; e.hyT = 0; }
    return;
  }
  if (e.eph === 2) {   // spreads his wings
    e.am = "spread"; e.af = Math.min(3, (t / 14) | 0); e.f = Math.sign(p.x - e.x) || e.f;
    if (t === 1) { SFX.wing && SFX.wing(); sh = Math.max(sh, 8); }
    if (t === 40) { SFX.phase(); SFX.roar(); sh = Math.max(sh, 14); hitstop = Math.max(hitstop, 3); lucFlash = 40; burst(e.x, e.y - 30, 30, LC_C.goldHi); say("Lucifer, the Morning Star, spreads his wings!"); }
    if (t > 40 && t % 6 === 0) fx.push({ x: e.x + (R() - 0.5) * 70, y: e.y - 20 - R() * 60, vx: (R() - 0.5), vy: -0.5, l: 34, c: R() < 0.5 ? LC_C.goldHi : "#fff" });
    if (t >= 74) { e.eph = 3; e.et = 0; }
    return;
  }
  e.am = "spreadHold"; e.af = (t / 8 | 0) % 3; e.hyT = LC_HOV1;
  e.hy += (e.hyT - e.hy) * 0.08; e.y = G - e.hy;
  if (t % 5 === 0) fx.push({ x: e.x + (R() - 0.5) * 60, y: e.y - R() * 50, vx: 0, vy: -0.4, l: 26, c: LC_C.goldHi });
  if (t >= 46) { e.ent = 0; e.ghost = 0; e.rec = 50; e.am = "fly"; e.af = 0; }
}

// ===== Statuses =====
function lcBurn(frames, who) {
  if (!(p.brn > 0)) say(who || "Lucifer's fire sets you burning!");
  p.brn = Math.max(p.brn || 0, frames); p.brnD = Math.max(1, Math.round(lcDm(boss && en.find(b => b.luc) || { dm: 30 }, 0.08)));
  SFX.fire && SFX.fire();
}
function lcChill(frames) { if (!(p.chill > 0)) say("Frostfire chills you to the bone - you are slowed!"); p.chill = Math.max(p.chill || 0, frames); }
function lcStun(frames, msg, guard) {
  p.hs = Math.max(p.hs, frames); p.stun = frames;
  p.vx = 0; if (p.y >= G) p.vy = 0;
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0;
  p.inv = guard ? Math.max(p.inv, frames + 14) : 0;
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 5);
  burst(p.x, p.y - 24, 16, LC_C.goldHi);
  fx.push({ x: p.x, y: p.y - 58, vx: 0, vy: -0.8, l: 50, c: "#fff", t: "STUNNED!" });
  say(msg || "Stunned!");
}
// A projectile of his landed: apply what it carries (o.bn burn frames, o.fz frost frames, o.st stun frames)
function lucHit(o) {
  if (o.bn) lcBurn(o.bn);
  if (o.fz) lcChill(o.fz);
  if (o.st) lcStun(o.st, "The shockwave stuns you!", 1);
}

// ===== Phase I attacks =====
function lcFace(e) { e.f = Math.sign(p.x - e.x) || e.f; }
function lcHand(e) { const P = lcPts(lcPose(e)); return lcWorld(e, [P.F.h[0], P.F.h[1]]); }
// Light Beams: Divine Descent laid on its side. A band of light lies just above the floor, then a beam crosses the whole hall; only a jump clears it.
function lcBeam(e) {   // the marker: dl frames of warning, the last 16 brighter
  lcFace(e);
  const h = lcHand(e), dl = e.mi === 0 ? 44 : 36;
  pj.push({ x: LW / 2, y: G - 16, vx: 0, vy: 0, dm: lcDm(e, 1.1), l: 14, rw: 12, col: 1, hz: 1, np: 1, nr: 1, dl, pk: "lhz", lc: 1 });
  SFX.telegraph(); burst(h[0], h[1], 4, LC_C.goldHi);
}
function lcBeamFire(e) {
  const h = lcHand(e);
  SFX.cast && SFX.cast("light"); SFX.land(); sh = Math.max(sh, 8); lucFlash = Math.max(lucFlash, 6); burst(h[0], h[1], 8, LC_C.goldHi);
}
// Flaming sword: held, dashes in and slashes. `hit` checks reach at the slash frame. A parry is handled by hurt() (it staggers him within 65 px).
function lcSlash(e, m, kb, burnF, frostF, inv) {
  lcFace(e);
  const h = lcWorld(e, [20, -18]), dx = (p.x - e.x) * e.f;
  SFX.swing && SFX.swing(); sh = Math.max(sh, 4); burst(e.x + e.f * 40, e.y - 22, 8, e.ph === 2 ? LC_C.blue : LC_C.fire);
  e.slx = { t: 10, a: (e.slx && e.slx.a === 1) ? 2 : 1 };
  if (p.hp > 0 && dx > -16 && dx < 70 && Math.abs(p.y - e.y) < 56 && p.inv <= 0 && !p.grab) {
    const hp0 = p.hp;
    hurt(lcDm(e, m), Math.sign(p.x - e.x) || e.f, { kb, inv });
    if (p.hp < hp0 && p.hp > 0) { if (burnF) lcBurn(burnF); if (frostF) lcChill(frostF); }
  }
}
function lcDescentCol(e) {
  const o = { x: p.x, y: G, vx: 0, vy: 0, dm: lcDm(e, 1.7), l: 16, rw: 18, col: 1, np: 1, dl: 58, fol: 1, pk: "lcol", lc: 1 };
  pj.push(o); e.dcol = o; SFX.telegraph();
}
function lcDescentTick(e) {
  const o = e.dcol;
  if (!o) e.x = lcClamp(e.x + Math.max(-6, Math.min(6, p.x - e.x)));
  else if (o.dl > 16) e.x = lcClamp(e.x + Math.max(-5.5, Math.min(5.5, o.x - e.x)));
  else e.x = lcClamp(e.x + Math.max(-1, Math.min(1, o.x - e.x)));
}
function lcFire(e) {
  const o = e.dcol; SFX.land(); sh = Math.max(sh, 16); hitstop = Math.max(hitstop, 3); lucFlash = Math.max(lucFlash, 10);
  burst(o ? o.x : e.x, G - 6, 18, LC_C.goldHi);
}
function lcRain(e) {
  // The gap is just wide enough for Dante to stand in: swords are laid out around its centre, leaving ~68 px between the two nearest.
  const half = 34, gc = Math.max(70 + half, Math.min(LW - 70 - half, p.x + (R() - 0.5) * 280)), step = 26;
  e.gap = [gc - half, gc + half];
  let i = 0;
  for (let k = 0; ; k++) {
    const xl = gc - half - k * step, xr = gc + half + k * step;
    if (xl < 24 && xr > LW - 24) break;
    for (const x of [xl, xr]) {
      if (x < 24 || x > LW - 24) continue;
      const d = 96 + ((i * 7) % 12); i++;
      pj.push({ x, y: G, vx: 0, vy: 0, dm: lcDm(e, 2.0), l: 14, rw: 12, col: 1, np: 1, dl: d, dl0: d, pk: "lsword", lc: 1, seed: i });
    }
  }
  SFX.telegraph(); sh = Math.max(sh, 6); say("A rain of swords - find the narrow gap!");
}
function lcFlash(e) {
  lucFlash = 34; SFX.phase(); sh = Math.max(sh, 8); hitstop = Math.max(hitstop, 2);
  burst(e.x, e.y - 30, 26, "#fff");
  const d = Math.hypot(p.x - e.x, (p.y - e.y) * 0.6);
  if (p.hp > 0 && d < 240) {
    const hp0 = p.hp, par = p.parry > 0 && p.inv <= 0;
    hurt(lcDm(e, 0.3), Math.sign(p.x - e.x) || 1, { np: par ? 0 : 1, kb: 0, inv: 0 });
    if (p.hp < hp0 && p.hp > 0) { lcStun(82, "Blinded! The light stuns you!", 0); e.fu = 1; }
  }
}

// ===== Phase II attacks =====
function lcFireball(e, n, aimed) {
  lcFace(e);
  const h = lcHand(e);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    let vx = e.f * (1.6 + t * 4.2) * (R() < 0.18 ? -0.5 : 1), vy = -3.4 + R() * 1.6;
    if (aimed && i === (n >> 1)) { const T = 34; vx = (p.x - h[0]) / T; vy = (p.y - 20 - h[1]) / T - 0.5 * 0.1 * T; }
    pj.push({ x: h[0] + e.f * 6, y: h[1], vx, vy, cg: 0.1, dm: lcDm(e, 0.5), l: 240, rw: 7, rn: 1, pk: "lfire", lc: 1, bn: 300, fz: 180, seed: i });
  }
  SFX.cast && SFX.cast("fire"); burst(h[0], h[1], 8, LC_C.blue); sh = Math.max(sh, 2);
}
function lcWave(e) {
  lcFace(e);
  SFX.swing && SFX.swing(); sh = Math.max(sh, 8); e.slx = { t: 12, a: 1, big: 1 };
  pj.push({ x: e.x + e.f * 34, y: G - 22, vx: e.f * 6.2, vy: 0, dm: lcDm(e, 1.35), l: 200, rw: 14, pk: "lwave", lc: 1, bn: 300, dir: e.f });
  burst(e.x + e.f * 36, e.y - 20, 12, LC_C.blue);
}
function lcImpactTick(e) { e.x = lcClamp(e.x + Math.max(-6, Math.min(6, p.x - e.x))); }
function lcSlam(e) {
  e.y = G; e.hy = 0;
  SFX.land(); SFX.roar(); sh = Math.max(sh, 24); hitstop = Math.max(hitstop, 4);
  burst(e.x, G - 4, 24, LC_C.blue); burst(e.x, G - 6, 12, LC_C.blueHi); lucFlash = Math.max(lucFlash, 8);
  for (const s of [-1, 1]) pj.push({ x: e.x + s * 22, y: G - 4, vx: s * 5.2, vy: 0, dm: lcDm(e, 0.65), l: 220, rw: 14, pk: "lshock", np: 1, nr: 1, lc: 1, st: 66, dir: s });
  const dx = p.x - e.x;
  if (p.hp > 0 && Math.abs(dx) < 36 && p.y > G - 40) hurt(lcDm(e, 2.4), Math.sign(dx) || e.f, { kb: 2 });   // the slam itself; a parry staggers him (hurt)
}

// ===== Teleport / relocate =====
function lcTpTo(e, x, hy) {
  burst(e.x, e.y - 24, 12, e.ph === 2 ? LC_C.blue : LC_C.goldHi);
  e.x = lcClamp(x); if (hy != null) { e.hy = hy; e.y = G - hy; }
  e.f = Math.sign(p.x - e.x) || e.f; burst(e.x, e.y - 24, 12, e.ph === 2 ? LC_C.blue : LC_C.goldHi); SFX.wing && SFX.wing();
}
const lcNear = (e, d) => { const s = R() < 0.5 ? -1 : 1, x = p.x + s * d; return (x < 60 || x > LW - 60) ? p.x - s * d : x; };

// ===== Clones =====
function lcClone(e) {
  const cx = Math.max(130, Math.min(LW - 130, p.x + (p.x < LW / 2 ? 150 : -150))), sl = [cx - 72, cx, cx + 72];
  const mk = () => {
    const c = sp("imp", cx, 0);
    Object.assign(c, { lcl: 1, boss: 0, hp: 1, mh: 1, w: 30, h: 60, dm: lcDm(e, 1.0), ghost: 0, y: G - e.hy, f: e.f, am: "idle", af: 0, tx: cx, st: 0, bt: 0, al: 0, lcm: e });
    return c;
  };
  const who = [e, mk(), mk()];
  for (let i = who.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [who[i], who[j]] = [who[j], who[i]]; }
  who.forEach((w, i) => { w.x = sl[i]; w.tx = sl[i]; if (w !== e) { w.y = e.y; } });
  e.cl = { who, sl, t: 0, sw: 0 };
  e.al = 1; e.ghost = 0; e.f = Math.sign(p.x - e.x) || e.f;
  say("Which one is Lucifer?");
  SFX.phase(); sh = Math.max(sh, 6);
}
function lcCloneStep(e) {
  const C = e.cl; if (!C) return;
  C.t++;
  C.who = C.who.filter(w => w === e || !w.dead);
  if (C.t % 46 === 20 && C.who.length > 1) {   // two of them trade places (a destroyed clone leaves fewer to shuffle)
    const n = C.who.length, a = (R() * n) | 0, b = (a + 1 + ((R() * (n - 1)) | 0)) % n;
    const t = C.who[a].tx; C.who[a].tx = C.who[b].tx; C.who[b].tx = t;
    for (const w of [C.who[a], C.who[b]]) { w.tr = 8; burst(w.x, w.y - 24, 4, LC_C.blue); }
    SFX.wing && SFX.wing();
  }
  for (const w of C.who) {
    w.f = Math.sign(p.x - w.x) || w.f;
    const d = w.tx - w.x; if (Math.abs(d) > 1) w.x += Math.sign(d) * Math.min(Math.abs(d), 9);
    if (w.tr > 0) w.tr--;
    w.y = G - e.hy + Math.sin(tm / 18) * 1.5; w.am = "idle"; w.af = (tm / 9 | 0) % 6;
  }
  if (C.t > 380) lcCloneEnd(e, 0);
}
function lcCloneEnd(e, found) {
  if (!e.cl) return;
  for (const w of e.cl.who) if (w !== e) {
    w.dead = 1; burst(w.x, w.y - 26, found ? 14 : 8, LC_C.blue);
    if (found) fx.push({ x: w.x, y: w.y - 60, vx: 0, vy: -0.6, l: 36, c: LC_C.blueHi, t: "VANISH" });
  }
  e.cl = null;
  if (found) { SFX.parry(); say("You struck the real Lucifer - the clones vanish!"); e.rec = Math.min(e.rec || 0, 30); }
}
// a clone was struck: it explodes
function lucCloneDie(c) {
  c.dead = 1; SFX.land(); sh = Math.max(sh, 12); hitstop = Math.max(hitstop, 3);
  burst(c.x, c.y - 26, 24, LC_C.blue); burst(c.x, c.y - 26, 12, LC_C.blueHi);
  c.bx = 1; lucBoom.push({ x: c.x, y: c.y - 26, t: 0 });
  if (Math.hypot(p.x - c.x, (p.y - 20) - (c.y - 26)) < 62 && p.hp > 0) {
    const hp0 = p.hp; hurt(c.dm, Math.sign(p.x - c.x) || 1, { np: 1, kb: 1.2 });
    if (p.hp < hp0 && p.hp > 0) lcBurn(240, "The clone's blue fire sets you burning!");
  }
  const m = c.lcm; if (m && m.cl) m.cl.who = m.cl.who.filter(w => w !== c);
  say("A clone explodes!");
}
let lucBoom = [];

// ===== Move table =====
// sq = [pose, frame] per step, fr = frames (scaled by e.asp unless listed in fix), hit = first damaging step (steps before it are shortened when chained), warn = steps that
// show the warning flash and can be staggered, hy = height to rise to at the start of a step, al = [from,to] opacity (teleport fades), ev = per-step event, tick = every frame in a step.
// ----- Phase 1: the Flaming Spear -----  Dodge only. As heavy as the Divine Descent. No homing once the aim is locked.
const SPEAR_V = 17, SPEAR_H = 96, SPEAR_DM = 1.7, TS_DM = 50;
var lucSpears = [];
const lcSpearAt = e => [e.x + e.f * 6, e.y - 92];   // where it forms, above his raised hand (flat coords, as e.y)
function lcSpearAim(e) {   // from the spear to Dante's middle, along the line as it is drawn (the land counted in)
  const [x, y] = lcSpearAt(e); e.spa = Math.atan2(p.y - 22 - lift(p.x) - (y - lift(x)), p.x - x);
}
function lcThrow(e) {
  const [x, y] = lcSpearAt(e), a = e.spa;
  lucSpears.push({ x, y, a, vx: Math.cos(a) * SPEAR_V, vy: Math.sin(a) * SPEAR_V, dm: lcDm(e, SPEAR_DM), t: 0, hit: 0 });
  e.sph = 0; SFX.swing && SFX.swing(); sh = Math.max(sh, 8); burst(x, y, 14, LC_C.fireHi);
}
// does the straight run from (x0, y0) to (x1, y1) pass through Dante's body?
function lcRunsThrough(x0, y0, x1, y1, pad) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5));
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (Math.abs(x - p.x) <= 7 + pad && y >= p.y - 40 - pad && y <= p.y + pad) return true; }
  return false;
}
function stepLucSpears() {
  lucSpears = lucSpears.filter(o => {
    const x0 = o.x, y0 = o.y, under = lift(o.x);
    o.x += o.vx; o.y += o.vy + lift(o.x + o.vx) - under; o.t++;   // straight on screen: a slope in the way stops it
    if (!o.hit && p.hp > 0 && p.inv <= 0 && !p.grab && lcRunsThrough(x0, y0, o.x, o.y, 3)) { o.hit = 1; hurt(o.dm, Math.sign(o.vx) || 1, { np: 1, kb: 2 }); burst(p.x, p.y - 22, 14, LC_C.fire); }
    if (o.y >= G - 1) { burst(o.x, G - 3, 22, LC_C.fireHi); burst(o.x, G - 3, 12, LC_C.fire, "chip"); sh = Math.max(sh, 10); SFX.land(); return false; }
    return o.t < 90 && o.x > -40 && o.x < LW + 40 && o.y > -160;
  });
}
function lcSpearShape(x, y, a, len, al) {   // the flaming spear, its point at (x, y)
  X.save(); X.translate(x, y); X.rotate(a); X.globalAlpha = al; X.lineCap = "round";
  for (const [col, w] of [["#c2330f", 5], ["#ff8a2a", 3], ["#ffe9a0", 1.2]]) { X.strokeStyle = col; X.lineWidth = w; X.beginPath(); X.moveTo(-len, 0); X.lineTo(0, 0); X.stroke(); }
  X.fillStyle = "#ffd36a"; X.beginPath(); X.moveTo(9, 0); X.lineTo(-4, -5); X.lineTo(-1, 0); X.lineTo(-4, 5); X.fill();
  for (let i = 0; i < 6; i++) { const u = (tm * 0.13 + i / 6) % 1; X.globalAlpha = al * (1 - u); X.fillStyle = i % 2 ? "#ff8a2a" : "#ffd36a"; X.fillRect(-len * u - 3, Math.sin(tm / 2 + i * 2) * 4 - 1, 4, 2); }
  X.restore();
}

// ----- Phase 2: four slashes from nowhere -----  He appears, aims, locks with a flash, and cuts along that line. Dodge or parry each.
const LC_TS = { gone: 5, aim: 17, lock: 13, dash: 6, rest: 7 };
function lcTsAppear(e) {
  const air = R() < 0.5, side = R() < 0.5 ? -1 : 1, d = 105 + R() * 40;
  let x = p.x + side * d * (air ? 0.75 : 1); if (x < 50 || x > LW - 50) x = p.x - side * d * (air ? 0.75 : 1);
  e.x = lcClamp(x); e.hy = e.hyT = air ? 62 + R() * 55 : 0; e.y = G - e.hy; e.f = Math.sign(p.x - e.x) || e.f;
  burst(e.x, e.y - 34, 16, LC_C.blue); SFX.wing && SFX.wing();
}
function lcTsAim(e) {   // the line: from him, through Dante, and on past
  const x0 = e.x, y0 = e.y - 30, dx = p.x - x0, dy = p.y - 22 - y0, d = Math.hypot(dx, dy) || 1;
  let x1 = p.x + dx / d * 70, y1 = p.y - 22 + dy / d * 70;
  if (y1 > G - 8 && dy > 0) { const k = (G - 8 - y0) / (y1 - y0); x1 = x0 + (x1 - x0) * k; y1 = G - 8; }   // it does not go under the floor
  e.tl = [x0, y0, Math.max(40, Math.min(LW - 40, x1)), y1];
}
function lcTsTick(e) {
  const s = e.ts, t = ++s.t;
  e.hyT = e.hy;
  if (s.ph === "gone") { e.am = "vanish"; e.af = 1; e.al = 0; e.ghost = 1; if (t >= LC_TS.gone) { lcTsAppear(e); s.ph = "aim"; s.t = 0; } }
  else if (s.ph === "aim") { e.am = "sword0"; e.af = 2; e.al = Math.min(1, t / 6); e.ghost = 0; e.wu = 2; lcFace(e); lcTsAim(e); if (t >= LC_TS.aim) { s.ph = "lock"; s.t = 0; SFX.telegraph(); lucFlash = Math.max(lucFlash, 5); burst(e.x, e.y - 34, 12, LC_C.blueHi); } }
  else if (s.ph === "lock") { e.am = "sword1"; e.af = 0; e.al = 1; e.ghost = 0; e.wu = 2; if (t >= LC_TS.lock) { s.ph = "dash"; s.t = 0; s.hit = 0; SFX.swing && SFX.swing(); e.slx = { t: 10, a: s.n % 2 + 1 }; } }
  else if (s.ph === "dash") {
    const [x0, y0, x1, y1] = e.tl, u = t / LC_TS.dash, px = e.x, py = e.y - 30;
    e.am = "slashA"; e.af = t > 3 ? 1 : 0; e.al = 1; e.ghost = 0;
    e.x = x0 + (x1 - x0) * u; e.y = y0 + (y1 - y0) * u + 30; e.hy = e.hyT = Math.max(0, G - e.y); e.y = G - e.hy;
    burst(e.x, e.y - 30, 3, LC_C.blueHi, "spark");
    if (!s.hit && p.hp > 0 && p.inv <= 0 && !p.grab && lcRunsThrough(px, py, e.x + Math.sign(x1 - x0) * 18, e.y - 30, 6)) {
      s.hit = 1; hurt(TS_DM * (DIFFS[diff].dmgIn || 1), Math.sign(x1 - x0) || e.f, { kb: 1.4, inv: 14 });   // a parry staggers him (hurt) and ends the run
    }
    if (e.mv !== "tslash") return;
    if (t >= LC_TS.dash) { s.ph = "rest"; s.t = 0; }
  } else if (t >= LC_TS.rest) { if (++s.n >= 4) { e.ts = null; e.tl = null; e.mt = 1e6; } else { s.ph = "gone"; s.t = 0; burst(e.x, e.y - 34, 10, LC_C.blue); } }
}

const LUC_M = {
  beams: { sq: [["aim", 0], ["shoot", 0], ["aim", 1], ["shoot", 0], ["aim", 1], ["shoot", 0], ["idle", 0]], fr: [44, 12, 36, 12, 36, 12, 30], hit: 1, warn: [0, 2, 4], gap: 230,
    ev: { 0: e => lcBeam(e), 1: e => lcBeamFire(e), 2: e => lcBeam(e), 3: e => lcBeamFire(e), 4: e => lcBeam(e), 5: e => lcBeamFire(e) }, tick: (e, i) => { if (i === 0 || i === 2 || i === 4) lcFace(e); } },
  sword: { sq: [["sword0", 0], ["sword0", 2], ["sword1", 0], ["slashA", 0], ["slashA", 1], ["idle", 0]], fr: [36, 16, 8, 8, 14, 30], hit: 3, warn: [0, 1, 2], gap: 150, fu: [0.42, 0.4, 1],
    mv: [0, 0, 7.5, 3, 0, 0], stop: 34, ev: { 0: e => { if (e.mfu) lcTpTo(e, p.x - (Math.sign(p.x - e.x) || e.f) * 58); }, 3: e => lcSlash(e, 1.25, 1.4, 240, 0, 45) } },
  descent: { sq: [["raise", 0], ["point", 0], ["point", 1], ["idle", 0]], fr: [42, 58, 22, 34], hit: 2, warn: [0, 1], gap: 0, hy: { 0: 118, 3: 0 },
    tick: (e, i) => { if (i <= 1) lcDescentTick(e); }, ev: { 1: e => lcDescentCol(e), 2: e => lcFire(e) } },
  rain: { sq: [["raise", 0], ["raise", 1], ["raise", 1], ["idle", 0]], fr: [34, 20, 80, 46], hit: 2, warn: [0, 1, 2], gap: 0, hy: { 0: 62, 3: 0 }, fix: [2],
    ev: { 1: e => lcRain(e) } },
  blind: { sq: [["flare", 0], ["flare", 1], ["flare", 2], ["idle", 0]], fr: [50, 8, 6, 8], hit: 1, warn: [0], gap: 0, ev: { 1: e => lcFlash(e), 0: e => { SFX.telegraph(); say("Lucifer gathers a blinding light - roll or parry the flash!"); } } },
  spear: { sq: [["raise", 0], ["aim", 0], ["aim", 1], ["shoot", 0], ["idle", 0]], fr: [40, 34, 9, 7, 36], hit: 3, warn: [0, 1, 2], gap: 0, fix: [2, 3], hy: { 0: SPEAR_H, 4: LC_HOV1 },
    ev: { 0: e => { e.sph = tm; lcFace(e); lcSpearAim(e); }, 2: e => { SFX.telegraph(); lucFlash = Math.max(lucFlash, 4); }, 3: e => lcThrow(e) },
    tick: (e, i) => { if (i < 2) { lcFace(e); lcSpearAim(e); } if (!(i >= 3)) e.af = i === 0 ? (e.mt / 20 | 0) : e.af; } },
  // phase II
  tslash: { sq: [["vanish", 1]], fr: [99999], hit: 9, warn: [], gap: 0, fix: [0], ev: { 0: e => { e.ts = { n: 0, ph: "gone", t: 0, hit: 0 }; } }, tick: e => lcTsTick(e) },
  fire: { sq: [["cast", 0], ["shoot", 0], ["cast", 1], ["shoot", 0], ["idle", 0]], fr: [26, 10, 14, 10, 26], hit: 1, warn: [0, 2], gap: 0,
    ev: { 1: e => lcFireball(e, 4, 0), 3: e => lcFireball(e, 5, 1) } },
  combo4: { sq: [["vanish", 0], ["vanish", 1], ["sword0", 2], ["sword1", 0], ["slashA", 0], ["slashA", 1], ["slashB", 0], ["slashB", 1], ["slashC", 0], ["slashC", 1], ["slashA", 0], ["idle", 0]],
    fr: [7, 6, 24, 12, 8, 20, 8, 20, 8, 20, 10, 34], hit: 4, warn: [2, 3], gap: 0, al: { 0: [1, 0], 1: [0, 1] }, fix: [0, 1, 4, 5, 6, 7, 8, 9, 10],   // strike, a brief beat, strike: deliberate, not frantic
    mv: [0, 0, 0, 0, 3.4, 0, 3.2, 0, 3.2, 0, 3.6, 0], stop: 30, ev: {
      1: e => lcTpTo(e, lcNear(e, 52)), 4: e => lcSlash(e, 1.0, 0.5, 300, 180, 10), 6: e => lcSlash(e, 1.0, 0.5, 300, 180, 10),
      8: e => lcSlash(e, 1.0, 0.5, 300, 180, 10), 10: e => lcSlash(e, 1.3, 1, 300, 180, 10) } },
  wave: { sq: [["vanish", 0], ["vanish", 1], ["sword0", 2], ["sword1", 0], ["slashA", 0], ["slashA", 1], ["idle", 0]], fr: [7, 6, 28, 20, 8, 12, 38], hit: 4, warn: [2, 3], gap: 0,
    al: { 0: [1, 0], 1: [0, 1] }, fix: [0, 1], ev: { 1: e => lcTpTo(e, lcNear(e, 150)), 4: e => lcWave(e) } },
  impact: { sq: [["vanish", 0], ["vanish", 1], ["raise", 0], ["dive", 0], ["land", 0], ["land", 1], ["idle", 0]], fr: [7, 6, 24, 9, 12, 18, 36], hit: 4, warn: [2], gap: 0,
    al: { 0: [1, 0], 1: [0, 1] }, fix: [0, 1, 3], hy: { 2: 120 }, ev: { 1: e => lcTpTo(e, p.x, 120), 4: e => lcSlam(e) },
    tick: (e, i) => { if (i === 2) lcImpactTick(e); if (i === 3) { e.hy = Math.max(0, e.hy - 16); e.y = G - e.hy; } } },
  clone: { sq: [["vanish", 0], ["vanish", 1], ["cast", 1], ["cast", 0], ["idle", 0]], fr: [8, 8, 400, 12, 20], hit: 9, warn: [], gap: 0, al: { 0: [1, 0], 1: [0, 1] }, fix: [0, 1, 2],
    ev: { 1: e => { lcTpTo(e, lcClampSlot(e), LC_HOV2); }, 2: e => lcClone(e), 3: e => { if (e.cl) lcCloneEnd(e, 0); } },
    tick: (e, i) => { if (i === 2) { lcCloneStep(e); if (!e.cl) { e.mi = 3; e.mt = 0; } } } },
  tp: { sq: [["vanish", 0], ["vanish", 1]], fr: [7, 6], hit: 9, warn: [], gap: 0, al: { 0: [1, 0], 1: [0, 1] }, fix: [0, 1], ev: { 1: e => lcTpTo(e, lcNear(e, 100)) } }
};
const lcClampSlot = e => lcClamp(e.x);
const LUC_C1 = [["beams"], ["sword"], ["descent"], ["rain"], ["beams", "sword"], ["sword", "descent"], ["descent", "beams"], ["sword"], ["rain"], ["spear"], ["spear"], ["spear", "sword"]];
const LUC_C1R = [["beams", "beams"], ["descent", "sword"], ["sword", "beams", "descent"]];
const LUC_C2 = [["fire"], ["combo4"], ["wave"], ["impact"], ["fire", "wave"], ["wave", "combo4"], ["impact", "fire"], ["combo4"], ["fire", "impact"], ["tslash"], ["tslash"], ["wave", "tslash"]];
const LUC_C2R = [["combo4", "wave"], ["fire", "combo4"], ["impact", "wave", "fire"]];

function lucPick(e, ad) {
  let all = e.ph === 2 ? LUC_C2 : LUC_C1;
  if (e.rg) all = all.concat(e.ph === 2 ? LUC_C2R : LUC_C1R);
  let pool = all.map((c, i) => i).filter(i => all[i][0] !== e.lastMv);
  const sp = e.ph === 2 ? "clone" : "blind";
  const cdKey = e.ph === 2 ? "clCd" : "blCd";
  if (e[cdKey] <= 0 && (e.ph === 2 || ad < 300)) { e[cdKey] = e.ph === 2 ? 900 : 1000; return [sp]; }
  const pick = pool[(R() * pool.length) | 0];
  return [...all[pick]];
}
function lucBegin(e, name) {
  const M = LUC_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.chain = e.cn > 0; e.dcol = null; e.lastMv = name === "tp" ? e.lastMv : name;
  if (name !== "tp") SFX.telegraph();
  e.mfu = e.fu; e.fu = 0;
  lcStepInit(e, 0);
}
function lcStepInit(e, i) {
  const M = LUC_M[e.mv];
  if (M.hy && M.hy[i] != null) e.hyT = M.hy[i];
  if (M.ev && M.ev[i]) M.ev[i](e);
}
function lucEnd(e) {
  const nm = e.mv;
  e.mv = 0; e.wu = 0; e.al = 1; e.ghost = 0; e.hyT = e.ph === 2 ? LC_HOV2 : LC_HOV1; e.dcol = null;
  if (nm === "tp") return;
  e.cn = (e.cn || 0) + 1;
  if (e.fu && nm === "blind") { e.cmb = ["sword"]; e.cn = 1; e.rec = 4; return; }
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round((e.ph === 2 ? 38 : 64) * (e.rg ? 0.75 : 1) * DIFFS[diff].attackCooldown); }
}
function lucMove(e, dx) {
  const M = LUC_M[e.mv], i = e.mi, hit = M.hit == null ? 99 : M.hit;
  const fu = e.mfu && M.fu ? M.fu[i] != null ? M.fu[i] : 1 : 1;
  const dur = M.fix && M.fix.includes(i) ? M.fr[i] : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.85 : 1) * fu));
  const sq = M.sq[i]; e.am = sq[0]; e.af = sq[1];
  if (e.am === "idle") e.af = (e.bt / 12 | 0) % 6;
  e.wu = M.warn && M.warn.includes(i) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v && !(M.stop && (p.x - e.x) * e.f < M.stop && (p.x - e.x) * e.f > -8)) { lcFace(e); e.x = lcClamp(e.x + e.f * v * (e.chill > 0 ? 0.6 : 1)); if (e.mt % 3 === 0) burst(e.x - e.f * 10, e.y - 20, 1, e.ph === 2 ? LC_C.blue : LC_C.goldHi); }
  if (M.al && M.al[i]) { const a = M.al[i], t = e.mt / dur; e.al = a[0] + (a[1] - a[0]) * t; e.ghost = e.al < 0.35 ? 1 : 0; }
  else if (!e.ent && !e.tf) { e.al = 1; e.ghost = 0; }
  // keep facing him during wind-ups
  if (M.warn && M.warn.includes(i) && e.mv !== "descent" && e.mv !== "rain" && e.mv !== "impact") lcFace(e);
  if (M.tick) M.tick(e, i);
  e.hy += (e.hyT - e.hy) * (e.mv === "impact" ? 0.25 : 0.14); if (!e.cl) e.y = G - e.hy;
  if (!e.mv || e.mi !== i) return;
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) lucEnd(e);
    else { e.mi = i + 1; e.mt = 0; lcStepInit(e, e.mi); }
  }
}

// ===== Main step =====
function stepLuc(e, dx, ad) {
  const ph2 = e.ph === 2, ch = e.chill > 0 ? 0.6 : 1, bs = DIFFS[diff].bossSpeed || 1;
  e.asp = (ph2 ? 0.66 : 1) / bs * (e.rg ? 0.92 : 1);
  if (e.blCd > 0) e.blCd--; if (e.clCd > 0) e.clCd--;
  if (e.slx && e.slx.t > 0) e.slx.t--;
  if (lucSpears.length) stepLucSpears();
  if (e.ent) { lucEntrance(e, ad); return; }
  if (e.tf) { lucTransform(e); return; }
  if (e.mv) { lucMove(e, dx); return; }
  e.wu = 0; e.al = 1; e.ghost = 0;
  e.hyT = ph2 ? LC_HOV2 : LC_HOV1;
  e.hy += (e.hyT + (ph2 ? 0 : Math.sin(e.bt / 22) * 2.5) - e.hy) * 0.1; e.y = G - e.hy;
  lcFace(e);
  if (e.rec > 0) {
    e.rec--;
    if (!ph2) {   // flies: closes in fast, keeps a hunting distance, never stands still
      const want = 125, d = ad - want;
      e.x = lcClamp(e.x + Math.sign(dx) * Math.min(Math.abs(d), LC_FLY * 1.3 * bs * ch) * (d > 0 ? 1 : -0.5));
      e.am = "fly"; e.af = (e.bt / 6 | 0) % 4;
    } else { e.am = "idle"; e.af = (e.bt / 9 | 0) % 6; }
    return;
  }
  if (!e.cmb.length) { e.cmb = lucPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = LUC_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 160 && !ph2 && !e.fu) {   // fly into range
    e.x = lcClamp(e.x + Math.sign(dx) * LC_FLY * 1.5 * bs * ch); e.am = "fly"; e.af = (e.bt / 5 | 0) % 4; return;
  }
  if (ph2 && ad > 300 && M.gap !== 0 && !e.tpd) { e.tpd = 1; lucBegin(e, "tp"); lucMove(e, dx); return; }
  if (ph2 && nm === "fire" && ad < 80 && !e.tpd) { e.tpd = 1; lucBegin(e, "tp"); lucMove(e, dx); return; }
  e.tpd = 0; e.apT = 0; e.cmb.shift();
  lucBegin(e, nm);
  lucMove(e, dx);
}

// ===== Transformation =====
function lucTransformStart(e) {
  e.tf = 1; e.tft = 0; e.ghost = 1; e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.al = 1; e.hyT = 0; e.fu = 0;
  if (e.cl) lcCloneEnd(e, 0);
  pj = pj.filter(o => !o.lc); lucSpears = []; e.ts = null; e.tl = null; e.sph = 0; p.brn = 0;
  e.dcol = null;
  sh = 14; hitstop = 8; SFX.phase(); lucFlash = 30;
  burst(e.x, e.y - 30, 30, LC_C.goldHi);
  say("The light fails - Lucifer burns in blue flame!");
}
function lucTransform(e) {
  const t = ++e.tft;
  e.mv = 0; e.am = "burn"; e.af = (t / 8 | 0) % 3; e.ghost = 1; e.wu = 0;
  e.hy += (20 - e.hy) * 0.06; e.y = G - e.hy;
  if (t % 3 === 0) fx.push({ x: e.x + (R() - 0.5) * 36, y: e.y - R() * 62, vx: (R() - 0.5) * 0.8, vy: -1.3 - R(), l: 30, c: R() < 0.5 ? LC_C.blue : LC_C.blueHi });
  if (t % 10 === 0) { sh = Math.max(sh, 5); }
  if (t > 55 && t < 140 && t % 4 === 0) fx.push({ x: e.x + (R() < 0.5 ? -1 : 1) * (10 + R() * 34), y: e.y - 30 - R() * 45, vx: (R() - 0.5) * 0.9, vy: 0.4 + R() * 0.6, l: 44, c: R() < 0.6 ? "#c99a68" : "#8a8288" });   // feathers, and ash
  if (t === 130 || t === 150) { SFX.shatter(); sh = Math.max(sh, 10); }
  if (t === 172) { SFX.phase(); sh = 26; hitstop = 6; lucFlash = 22; burst(e.x, e.y - 36, 44, LC_C.blueHi); }
  if (t >= 172 && t <= 188 && t % 4 === 0) lucBoom.push({ x: e.x, y: e.y - 34, t: 0 });   // the shockwave that names him
  if (t === 80) {   // the angel is gone
    e.ph = 2; e.form = 2; e.dm = Math.round(e.dm * 1.2); e.bossName = "Lucifer · Phase II";
    SFX.roar(); sh = 24; hitstop = 6; lucFlash = 24; burst(e.x, e.y - 30, 40, LC_C.blue);
    fx.push({ x: e.x, y: e.y - 90, vx: 0, vy: -0.3, l: 60, c: LC_C.blueHi, t: "THE TRUE FALLEN" });
  }
  if (t >= LC_TF) { e.tf = 0; e.ghost = 0; e.rec = 40; e.am = "idle"; e.hyT = LC_HOV2; }
}

// ===== Stagger / death =====
function lucCancel(e) {
  if (e.ent || e.tf) return;
  if (e.cl) lcCloneEnd(e, 0);
  e.ts = null; e.tl = null; e.sph = 0;
  if (e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 40; e.fu = 0; }
  e.al = 1; e.ghost = 0; e.dcol = null;
  pj = pj.filter(o => o.pk !== "lcol" || o.dl <= 0);
  e.hyT = e.ph === 2 ? LC_HOV2 : LC_HOV1; e.hy = Math.min(e.hy, 40); e.y = G - e.hy;
}
function lucDeath(e) {
  if (e.cl) lcCloneEnd(e, 0);
  pj = pj.filter(o => !o.lc);
  for (const c of en) if (c.lcl) c.dead = 1;
  lucDead.push({ x: e.x, y: e.y, f: e.f, t: 0, hy: e.hy });
  e.y = G; hitstop = Math.max(hitstop, 8); sh = Math.max(sh, 14); SFX.roar();
  say("Lucifer's wings falter...");
}
function stepLucDead() {
  for (const z of lucDead) {
    z.t++;
    if (z.t < LC_DIE.crack && z.t % 8 === 0) { sh = Math.max(sh, 3 + z.t / 25); if (z.t % 24 === 0) { SFX.land(); } burst(z.x + (R() - 0.5) * 90, G - 2, 3, "#2a1620"); }
    if (z.t === LC_DIE.crack) { SFX.shatter(); sh = Math.max(sh, 20); hitstop = Math.max(hitstop, 3); burst(z.x, G - 4, 30, "#4a3a44"); }
    if (z.t > LC_DIE.crack && z.t < LC_DIE.fall && z.t % 9 === 0) { sh = Math.max(sh, 4); fx.push({ x: z.x + (R() - 0.5) * 120, y: G + 2, vx: (R() - 0.5), vy: -1.5 - R() * 1.5, l: 40, c: R() < 0.5 ? "#ff7a26" : "#ffd36a" }); }
    if (z.t === LC_DIE.split + 90) { SFX.roar(); sh = Math.max(sh, 18); }
  }
  lucDead = lucDead.filter(z => z.t < LC_DIE.fade + 20);
  for (const b of lucBoom) b.t++;
  lucBoom = lucBoom.filter(b => b.t < 16);
  if (lucFlash > 0) lucFlash--;
}

// ===== Drawing =====
const lcForm = e => e.ph === 2 ? 1 : 0;
function lucSprite(e) {
  const F = lcForm(e), ph = (tm / 8 | 0) + (e.cl ? 1 : 0);
  if (e.tf) return mkLucTurn(e.tft);
  const want = e.stagger > 0 ? ["hurt", 1] : e.hurtT > 0 && !e.mv && !e.ent ? ["hurt", 0] : [e.am || "idle", e.af | 0];
  // a change of pose is eased through two drawings between, so nothing snaps
  if (!e.lpNow || e.lpNow[0] !== want[0] || e.lpNow[1] !== want[1]) { e.lpWas = e.lpNow || want; e.lpNow = want; e.lpAt = tm; }
  const k = 1 + ((tm - e.lpAt) / 3 | 0);
  return k < 3 && e.lpWas !== e.lpNow ? mkLucBetween(F, e.lpWas, e.lpNow, k, ph) : mkLuc(F, want[0], want[1], ph);
}
function lucCloneSprite(c) { const m = c.lcm; return mkLuc(1, "idle", (tm / 9 | 0) % 6); }

function lucThrone() {
  if (!lucMd) return;
  const x = lucMd.x;
  X.save();
  const dk = "#1b1424", md = "#2e2340", hi = "#4a3a66", gd = "#c9a227";
  X.fillStyle = dk; X.fillRect(x - 30, G - 12, 60, 12); X.fillRect(x - 36, G - 5, 72, 5);
  X.fillStyle = md; X.fillRect(x - 24, G - 24, 48, 14);
  X.fillStyle = dk; X.fillRect(x - 22, G - 62, 44, 40); X.fillRect(x - 26, G - 30, 8, 22); X.fillRect(x + 18, G - 30, 8, 22);   // seat, arms
  X.fillStyle = md; X.beginPath(); X.moveTo(x - 24, G - 64); X.lineTo(x - 16, G - 106); X.lineTo(x - 8, G - 70); X.lineTo(x, G - 118); X.lineTo(x + 8, G - 70); X.lineTo(x + 16, G - 106); X.lineTo(x + 24, G - 64); X.closePath(); X.fill();   // tall back with spires
  X.fillStyle = hi; X.fillRect(x - 22, G - 62, 3, 38); X.fillRect(x - 3, G - 116, 2, 36);
  X.fillStyle = gd; X.fillRect(x - 24, G - 26, 48, 2); X.fillRect(x - 4, G - 96, 8, 2); X.fillRect(x - 1, G - 100, 2, 12);
  X.fillStyle = "#6bd2ff"; X.globalAlpha = 0.5 + 0.2 * Math.sin(tm / 20); X.fillRect(x - 21, G - 50, 2, 16); X.fillRect(x + 19, G - 50, 2, 16);
  X.restore();
}
function lucFx(e) {   // behind the sprite
  if (seOn()) seLucWings(e);
  const ph2 = e.ph === 2, g = ph2 ? LC_C.blue : LC_C.goldHi;
  const al = e.al == null ? 1 : e.al;
  if (e.tf) {   // blue flames engulf him
    X.save(); X.globalAlpha = 0.55;
    for (let i = 0; i < 14; i++) {
      const a = tm / 9 + i * 0.9, r = 12 + (i % 5) * 4 + Math.sin(tm / 5 + i) * 3;
      X.fillStyle = i % 3 ? LC_C.blue : LC_C.blueHi;
      X.beginPath(); X.ellipse(e.x + Math.cos(a) * r, e.y - 28 - (i * 6 % 40) + Math.sin(a) * 6, 5, 11 + (i % 3) * 4, Math.sin(a) * 0.3, 0, 7); X.fill();
    }
    X.restore();
  }
  if (e.ent && e.eph >= 2) { X.save(); X.globalAlpha = 0.22 * Math.min(1, e.et / 30); X.fillStyle = LC_C.goldHi; X.beginPath(); X.arc(e.x, e.y - 30, 60 + Math.sin(tm / 6) * 4, 0, 7); X.fill(); X.restore(); }
  if (!ph2 && al > 0.5 && (lcPose(e).hl || 0) > 0.4) { X.save(); X.globalAlpha = 0.22 * lcPose(e).hl; X.fillStyle = LC_C.goldHi; X.beginPath(); X.arc(e.x, e.y - 34, 28, 0, 7); X.fill(); X.restore(); }
  if (e.mv === "impact" && e.mi >= 2 && e.mi <= 3) {   // a shadow marks where he lands
    X.save(); X.globalAlpha = 0.5 + 0.2 * Math.sin(tm / 2); X.fillStyle = "#0a0614"; X.beginPath(); X.ellipse(e.x, G + 1, 30, 5, 0, 0, 7); X.fill();
    X.strokeStyle = LC_C.blue; X.lineWidth = 1; X.beginPath(); X.ellipse(e.x, G + 1, 32 + Math.sin(tm / 3) * 3, 6, 0, 0, 7); X.stroke(); X.restore();
  }
}
function lucFg(e) {   // in front of the sprite: sword flames, slash arcs, charge sparks
  const ph2 = e.ph === 2, q = lcPose(e), a0 = e.al == null ? 1 : e.al;
  if (a0 < 0.4) return;
  if (q.sw != null && q.sl > 0.1 && !e.stagger) {
    const P = lcPts(q), h = lcWorld(e, P.F.h), a = e.f > 0 ? q.sw : Math.PI - q.sw, L = 24 * q.sl * LC_K;
    X.save();
    for (let i = 0; i < 9; i++) {
      const t = (i + 1) / 9, fx0 = h[0] + Math.cos(a) * (3 + L * t), fy0 = h[1] + Math.sin(a) * (3 + L * t);
      const fl = Math.sin(tm / 2 + i * 1.7) * 1.8;
      X.globalAlpha = 0.85 - t * 0.2;
      X.fillStyle = ph2 ? (i % 2 ? LC_C.blue : LC_C.blueHi) : (i % 2 ? LC_C.fire : LC_C.fireHi);
      X.beginPath(); X.ellipse(fx0 - Math.sin(a) * fl, fy0 + Math.cos(a) * fl - 2, 2.4, 4.4 - t, a, 0, 7); X.fill();
    }
    X.restore();
  }
  if (e.slx && e.slx.t > 0) {   // slash arc
    const u = 1 - e.slx.t / (e.slx.big ? 12 : 10), big = e.slx.big ? 1.5 : 1;
    X.save(); X.translate(e.x + e.f * 24, e.y - 26); X.scale(e.f, 1);
    X.globalAlpha = 0.9 * (1 - u); X.strokeStyle = ph2 ? LC_C.blueHi : LC_C.fireHi; X.lineWidth = 4 * (1 - u * 0.5);
    const sa = e.slx.a === 2 ? 1.6 : -1.4, ea = e.slx.a === 2 ? -1.0 : 1.7;
    X.beginPath(); X.arc(0, 0, 34 * big, sa, sa + (ea - sa) * (0.35 + u * 0.65), e.slx.a !== 2); X.stroke();
    X.strokeStyle = ph2 ? LC_C.blue : LC_C.fire; X.lineWidth = 2; X.beginPath(); X.arc(0, 0, 30 * big, sa, sa + (ea - sa) * (0.35 + u * 0.65), e.slx.a !== 2); X.stroke();
    X.restore();
  }
  // charge sparks in the hands
  if (e.wu > 0 && e.am !== "idle") {
    const h = lcHand(e);
    X.save(); X.globalAlpha = 0.5 + 0.3 * Math.sin(tm / 2); X.fillStyle = ph2 ? LC_C.blueHi : "#fff"; X.beginPath(); X.arc(h[0], h[1], 3 + Math.sin(tm / 3) * 1.4, 0, 7); X.fill(); X.restore();
  }
  if (e.hy > 14 && !e.ent) { X.save(); X.globalAlpha = Math.max(0.08, 0.32 - e.hy / 400); X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G + 1, 17, 3, 0, 0, 7); X.fill(); X.restore(); }
}
function lucTrail(e) {   // afterimages while he dashes
  if (e.mv && LUC_M[e.mv].mv && LUC_M[e.mv].mv[e.mi] > 3) {
    X.save();
    for (let i = 1; i <= 2; i++) { X.globalAlpha = 0.28 / i; dsLuc(mkLuc(lcForm(e), e.am, e.af | 0), e.x - e.f * i * 14, e.y, e.f); }
    X.restore();
  }
}
function lucOverlay() {   // the screen flash of the Blinding Light / transformations
  if (lucFlash > 0) {
    X.save(); X.globalAlpha = Math.min(0.9, lucFlash / 22); X.fillStyle = "#fff8e0"; X.fillRect(0, 0, W, H); X.restore();
  }
}
function lucDeadDraw() {
  for (const z of lucDead) {
    const t = z.t, cx = z.x, sx = cx - cam | 0;
    // cracks spreading from his feet
    const spread = Math.min(1, t / LC_DIE.crack);
    X.save();
    X.strokeStyle = "#0c0710"; X.lineWidth = 2;
    const arms = [[-1, 0.4], [1, 0.5], [-1, 1.1], [1, 0.9], [-0.4, 0.2], [0.6, 0.3]];
    for (const [d, s] of arms) { X.beginPath(); X.moveTo(cx, G + 1); X.lineTo(cx + d * 70 * spread, G + 1 + 3 * s); X.lineTo(cx + d * 100 * spread, G + 4); X.stroke(); }
    if (t > 40) { X.fillStyle = "#ff7a26"; X.globalAlpha = Math.min(0.9, (t - 40) / 60); for (const [d] of arms) X.fillRect(cx + d * 40 * spread, G + 1, 3, 2); }
    X.restore();
    // the pit
    if (t >= LC_DIE.crack && t < LC_DIE.fade) {
      const open = Math.min(1, (t - LC_DIE.crack) / 60), close = t > LC_DIE.fall + 40 ? Math.max(0, 1 - (t - LC_DIE.fall - 40) / (LC_DIE.fade - LC_DIE.fall - 40)) : 1;
      const hw = 74 * open, o = open * close;
      X.save();
      X.fillStyle = "#07040a"; X.globalAlpha = o; X.fillRect(cx - hw, G, hw * 2, H - G);
      const g = X.createLinearGradient(0, G, 0, H); g.addColorStop(0, "rgba(255,90,20,0)"); g.addColorStop(1, "rgba(255,150,40,0.95)");
      X.fillStyle = g; X.fillRect(cx - hw, G, hw * 2, H - G);
      X.globalAlpha = o * (0.5 + 0.2 * Math.sin(tm / 5)); X.fillStyle = "#ffb348";
      for (let i = 0; i < 7; i++) { const lx = cx - hw + 8 + (i * 23 + tm * 0.4 * (i % 2 ? 1 : -1)) % Math.max(10, hw * 2 - 14); X.fillRect(lx, H - 10 - (i % 3) * 4 + Math.sin(tm / 6 + i) * 2, 10, 3); }
      X.globalAlpha = 1; X.fillStyle = "#1b1219";   // jagged lip + broken slabs sinking in
      for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, fall = Math.max(0, (t - LC_DIE.crack - 14 * i)) * 0.9; X.fillRect(cx + s * (hw - 10 - i * 11), G + fall * 0.5 - (i === 0 ? 0 : 0), 16, Math.max(0, 6 - fall * 0.05)); }
      X.restore();
      if (t > LC_DIE.crack + 20 && t < LC_DIE.fall + 30) {
        X.save(); X.globalAlpha = 0.8 * o; X.fillStyle = "#3b2c38";
        for (let i = 0; i < 8; i++) { const s = (i - 3.5) / 3.5, tt = Math.max(0, t - LC_DIE.crack - 20 - i * 5); X.fillRect(cx + s * 60 - 5, G - 2 + tt * tt * 0.04, 10, 6); }
        X.restore();
      }
    }
    lcDeathAct(z);
  }
}
// Lucifer's end: staggers, horns guttering; crashes to his knees; claws to rise as the floor cracks; the floor splits, he
// catches the edge, loses it and falls; blue flame bursts up out of the pit and dies away.
function lcDeathAct(z) {
  const t = z.t, cx = z.x, f = z.f, D = LC_DIE, sputter = (tm * 7) % 11 < 4;
  const spr = (pose, fr, sp) => sp ? lcSpr("LCs" + pose + fr, c => lcDraw(c, Object.assign({}, lcTab(pose, fr), { sp: 1 }), 1)) : mkLuc(1, pose, fr, tm / 8 | 0);
  if (t < D.crack) {
    let pose = "hurt", fr = (t / 14 | 0) % 2, y = G - (z.hy || 0) * (1 - ramp(t, 0, 40)), x = cx + Math.sin(t / 6) * 4 * (1 - ramp(t, 30, 50));
    if (t >= 40) { pose = "kneel"; fr = 0; x = cx; y = G; }
    if (t >= 58) { pose = "claw"; fr = (t / 9 | 0) % 2; y = G - (fr ? 3 : 0); }
    dsLuc(spr(pose, fr, sputter && t < 70), x, y, f);
  } else if (t < D.split) {
    const fr = (t / 8 | 0) % 2;
    dsLuc(spr("claw", fr, sputter), cx + (t & 2 ? 1 : -1) * ramp(t, D.split - 40, D.split), G - (fr ? 3 : 0) + ramp(t, D.split - 25, D.split) * 6, f);
  } else if (t < 300) {   // he drops, catches the lip, hangs; then one hand goes
    const catchIt = easeS(ramp(t, D.split, D.split + 26)), x = cx + f * 62 * catchIt, y = G + 6 + 60 * catchIt + (t > D.split + 26 ? Math.sin(t / 7) * 1.5 : 0);
    X.save(); X.beginPath(); X.rect(cx - 74, G - 3, 148, H - G + 3); X.clip();
    dsLuc(spr(t < 276 ? "hang" : "slip", t < 276 ? (t / 10 | 0) % 2 : 0, sputter), x + (t > 268 ? (t & 2 ? 1 : -1) : 0), y + ramp(t, 276, 300) * 12, f); X.restore();
  } else if (t < D.fall) {   // flailing into the fire
    const u = ramp(t, 300, D.fall - 10), x = cx + f * 62 - f * 26 * u;
    X.save(); X.beginPath(); X.rect(cx - 74, G - 3, 148, H - G + 3); X.clip();
    X.translate(x, G + 44 + 150 * u * u); X.rotate(-f * 0.9 * u);
    dsLuc(spr("fall", (t / 5 | 0) % 2, 0), 0, 34 * (1 - u), f, LC_K, 0, 1 - ramp(u, 0.6, 1)); X.restore();
  }
  if (t >= D.fall - 30 && t < D.fade) {   // the burst of blue flame
    const up = easeS(ramp(t, D.fall - 30, D.fall + 14)), out = 1 - ramp(t, D.fall + 30, D.fade);
    X.save(); X.globalAlpha = out;
    for (let i = 0; i < 26; i++) {
      const q = (tm * 0.03 + i * 0.137) % 1, x = cx + Math.sin(i * 2.4) * 46 * (1 - q * 0.6), y = H - q * (H - G + 120) * up, r = (9 - q * 7) * up;
      if (r <= 0) continue;
      X.fillStyle = i % 3 === 0 ? LC_C.blueHi : i % 3 === 1 ? LC_C.blue : LC_C.blueDk; X.beginPath(); X.moveTo(x - r * 0.7, y); X.quadraticCurveTo(x, y - r * 3, x + r * 0.7, y); X.quadraticCurveTo(x, y + r, x - r * 0.7, y); X.fill();
    }
    glow(cx, G - 20, 110 * up, "#3a8cff", 0.45 * out);
    X.restore();
  }
}
function lucSpearDraw() {
  for (const o of lucSpears) onLand(o.x, () => lcSpearShape(o.x, o.y, o.a, 40, 1), 0);
  for (const e of en) {
    if (!e.luc || e.dead) continue;
    if (e.mv === "spear" && e.mi < 3) {   // forming over his hand, then the line it will take
      const [x, y] = lcSpearAt(e), k = Math.min(1, (tm - e.sph) / 40), sy = y - lift(x), locked = e.mi === 2;
      glow(x, sy, 26 * k, "#ff8a2a", 0.45);
      lcSpearShape(x + Math.cos(e.spa) * 18 * k, sy + Math.sin(e.spa) * 18 * k, e.spa, 36 * k, 0.4 + 0.6 * k);
      if (e.mi > 0) { X.save(); X.globalAlpha = locked ? 0.9 : 0.35; X.strokeStyle = locked ? (tm & 2 ? "#fff6cc" : "#ff5030") : "#ff9a40"; X.lineWidth = locked ? 1.6 : 0.8; if (!locked) X.setLineDash([3, 5]); const L = Math.sin(e.spa) > 0.05 ? Math.min(320, (G - lift(p.x) - sy) / Math.sin(e.spa)) : 320; X.beginPath(); X.moveTo(x, sy); X.lineTo(x + Math.cos(e.spa) * L, sy + Math.sin(e.spa) * L); X.stroke(); X.restore(); }   // ends at the floor
    }
    if (e.mv === "tslash" && e.ts && e.tl && (e.ts.ph === "aim" || e.ts.ph === "lock" || e.ts.ph === "dash")) {
      const [x0, y0, x1, y1] = e.tl, ph = e.ts.ph, a = [x0, y0 - lift(x0)], b = [x1, y1 - lift(x1)];
      X.save(); X.lineCap = "round";
      if (ph === "aim") { X.globalAlpha = 0.4; X.strokeStyle = LC_C.blue; X.lineWidth = 0.8; X.setLineDash([3, 5]); }
      else if (ph === "lock") { X.globalAlpha = 0.95; X.strokeStyle = e.ts.t < 4 ? "#ffffff" : LC_C.blueHi; X.lineWidth = e.ts.t < 4 ? 3.4 : 1.4; }
      else { X.globalAlpha = 0.7; X.strokeStyle = LC_C.blueHi; X.lineWidth = 2.4; }
      X.beginPath(); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.stroke(); X.setLineDash([]);
      if (ph === "lock" && e.ts.t < 6) starGlint(a[0], a[1], 12, "#ffffff", 1 - e.ts.t / 6);
      X.restore();
    }
  }
}
function lucBoomDraw() {
  for (const b of lucBoom) { const u = b.t / 16; X.save(); X.globalAlpha = 1 - u; X.strokeStyle = LC_C.blueHi; X.lineWidth = 3 * (1 - u); X.beginPath(); X.arc(b.x, b.y, 8 + u * 54, 0, 7); X.stroke(); X.fillStyle = LC_C.blue; X.globalAlpha = 0.5 * (1 - u); X.beginPath(); X.arc(b.x, b.y, 6 + u * 40, 0, 7); X.fill(); X.restore(); }
}
function lucCloneDraw(c) {
  const a = Math.max(0.0, Math.min(1, (c.bt || 0) / 14));
  const s = mkLuc(1, c.am || "idle", c.af | 0);
  if (c.tr > 0) { X.save(); X.globalAlpha = 0.3; dsLuc(s, c.x - Math.sign(c.tx - c.x) * 12, c.y, c.f); X.restore(); }
  dsLuc(s, c.x, c.y, c.f, LC_K, c.fl > 0 && !SET.flashRed, a);
}
function stepLucClone(c) {
  if (c.fl > 0) c.fl--;
}

// ===== Projectile drawers =====
function drawLucProj(o) {
  const k = o.pk;
  X.save();
  if (k === "lbeam") {   // a lance of light racing along the floor
    const L = 64, x0 = o.x - Math.sign(o.vx) * L, g = X.createLinearGradient(x0, 0, o.x, 0);
    g.addColorStop(0, "rgba(255,240,170,0)"); g.addColorStop(1, "rgba(255,255,255,1)");
    X.fillStyle = g; X.fillRect(Math.min(x0, o.x), o.y - 5, L, 10);
    X.fillStyle = "rgba(255,226,120,0.55)"; X.fillRect(Math.min(x0, o.x), o.y - 8, L, 16);
    X.fillStyle = "#fff"; X.fillRect(Math.min(x0, o.x), o.y - 1.5, L, 3);
    X.beginPath(); X.arc(o.x, o.y, 7, 0, 7); X.fillStyle = "#fffbe0"; X.fill();
  } else if (k === "lhz") {   // Light Beams: a band that tracks and locks, then a beam across the whole hall
    if (o.dl > 0) {
      const lock = o.dl <= 16, a = 0.4 + 0.25 * Math.sin(tm / (lock ? 1.6 : 3));
      X.globalAlpha = a; X.fillStyle = lock ? "#fff6b0" : "#ffe27a"; X.fillRect(0, o.y - 1.5, LW, 3);
      X.globalAlpha = lock ? 0.28 : 0.1; X.fillStyle = "#ffeaa0"; X.fillRect(0, o.y - o.rw * 0.6, LW, o.rw * 1.2);
      X.globalAlpha = a; X.strokeStyle = "#fff"; X.lineWidth = 1; X.strokeRect(2, o.y - o.rw - (lock ? 0 : 3), LW - 4, (o.rw + (lock ? 0 : 3)) * 2);
    } else {
      const w = o.rw * (0.7 + 0.3 * Math.sin(tm)), g = X.createLinearGradient(0, o.y - w, 0, o.y + w);
      g.addColorStop(0, "rgba(255,226,120,0)"); g.addColorStop(0.5, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,226,120,0)");
      X.fillStyle = g; X.fillRect(0, o.y - w, LW, w * 2);
      X.fillStyle = "#fff"; X.fillRect(0, o.y - 2.5, LW, 5);
    }
  } else if (k === "lcol") {   // Divine Descent: a marker on the floor, then a pillar of light from the sky
    if (o.dl > 0) {
      const lock = o.dl <= 16, a = 0.45 + 0.25 * Math.sin(tm / 2);
      X.globalAlpha = a; X.fillStyle = lock ? "#fff6b0" : "#ffe27a"; X.fillRect(o.x - o.rw, G - 2, o.rw * 2, 4);
      X.strokeStyle = "#fff"; X.lineWidth = 1; X.beginPath(); X.ellipse(o.x, G, o.rw + (lock ? 0 : 4), 4, 0, 0, 7); X.stroke();
      X.globalAlpha = lock ? 0.25 : 0.1; X.fillStyle = "#ffeaa0"; X.fillRect(o.x - o.rw * 0.5, 0, o.rw, G);
    } else {
      const w = o.rw * (0.7 + 0.3 * Math.sin(tm)), g = X.createLinearGradient(o.x - w, 0, o.x + w, 0);
      g.addColorStop(0, "rgba(255,226,120,0)"); g.addColorStop(0.5, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,226,120,0)");
      X.fillStyle = g; X.fillRect(o.x - w, 0, w * 2, G + 2);
      X.fillStyle = "#fff"; X.fillRect(o.x - 3, 0, 6, G + 2);
    }
  } else if (k === "lsword") {   // Sword Rain: a shadow, a slowly gathering sword, then a plunge
    const w = o.dl0 || 100;
    const cx = o.x, drawSword = (y, ang, a) => {
      X.save(); X.globalAlpha = a; X.translate(cx, y);
      X.fillStyle = LC_C.goldDk; X.fillRect(-2.5, -6, 5, 6);
      X.fillStyle = LC_C.gold; X.fillRect(-7, -8, 14, 2.5);
      X.fillStyle = LC_C.steel; X.beginPath(); X.moveTo(-4, 0); X.lineTo(4, 0); X.lineTo(0, 36); X.closePath(); X.fill();
      X.fillStyle = "#fff"; X.beginPath(); X.moveTo(-1, 0); X.lineTo(1.5, 0); X.lineTo(0, 30); X.closePath(); X.fill();
      X.restore();
    };
    if (o.dl > 0) {
      const u = 1 - o.dl / w, a = Math.min(1, u * 2.2);
      X.globalAlpha = 0.25 + 0.2 * u; X.fillStyle = LC_C.goldHi; X.fillRect(o.x - 3, G - 2, 6, 4);
      X.globalAlpha = 0.12 * u; X.fillRect(o.x - 5, 24, 10, G - 24);
      drawSword(26 + Math.sin(tm / 10 + o.seed) * 2 - u * 6, 0, a);
    } else {
      const u = Math.min(1, (14 - o.l + 1) / 3), y = 20 + u * (G - 34);
      drawSword(y, 0, 1);
      X.globalAlpha = 0.5 * (o.l / 14); X.fillStyle = "#fff6c0"; X.fillRect(o.x - 6, G - 6, 12, 6);
    }
  } else if (k === "lfire") {
    X.fillStyle = LC_C.blueDk; X.beginPath(); X.arc(o.x, o.y, 8, 0, 7); X.fill();
    X.fillStyle = LC_C.blue; X.beginPath(); X.arc(o.x, o.y, 6, 0, 7); X.fill();
    X.fillStyle = LC_C.blueHi; X.beginPath(); X.arc(o.x, o.y, 3, 0, 7); X.fill();
    X.globalAlpha = 0.5; X.fillStyle = LC_C.blue; X.beginPath(); X.moveTo(o.x - o.vx * 4, o.y - o.vy * 4); X.lineTo(o.x - 4, o.y + 5); X.lineTo(o.x + 4, o.y - 5); X.fill();
  } else if (k === "lwave") {   // a crescent of blue fire standing on the floor
    const s = o.dir || 1;
    X.translate(o.x, o.y); X.scale(s, 1);
    X.fillStyle = LC_C.blueDk; X.beginPath(); X.moveTo(-8, 22); X.quadraticCurveTo(14, 4, 4, -26); X.quadraticCurveTo(20, 0, 12, 22); X.closePath(); X.fill();
    X.fillStyle = LC_C.blue; X.beginPath(); X.moveTo(-6, 20); X.quadraticCurveTo(11, 4, 3, -22); X.quadraticCurveTo(15, 2, 8, 20); X.closePath(); X.fill();
    X.fillStyle = LC_C.blueHi; X.beginPath(); X.moveTo(-3, 18); X.quadraticCurveTo(8, 4, 2, -16); X.quadraticCurveTo(9, 4, 4, 18); X.closePath(); X.fill();
    X.globalAlpha = 0.4; X.fillStyle = LC_C.blue; X.fillRect(-22, 10, 18, 10);
  } else if (k === "lshock") {   // the Fallen Impact shockwave: a low ring of blue fire
    const s = o.dir || 1;
    X.translate(o.x, G - 3); X.scale(s, 1);
    X.fillStyle = LC_C.blueDk; X.beginPath(); X.moveTo(-14, 3); X.lineTo(-4, -16); X.lineTo(4, -4); X.lineTo(12, -18); X.lineTo(16, 3); X.closePath(); X.fill();
    X.fillStyle = LC_C.blue; X.beginPath(); X.moveTo(-10, 3); X.lineTo(-3, -12); X.lineTo(4, -2); X.lineTo(11, -13); X.lineTo(12, 3); X.closePath(); X.fill();
    X.fillStyle = LC_C.blueHi; X.fillRect(-6, -2, 14, 3);
  }
  X.restore();
}
