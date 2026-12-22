// ===== Antaeus: the frost giant of Treachery (trial 5) =====
// A colossal, muscle-bound giant of pale blue frozen stone, cracked like river ice from shoulder to heel, with long white hair and beard and a tattered dark loincloth.
// He stands about five times Dante's height (AN_K). Bespoke sprite, AI, effects, entrance and death; small hooks live in engine.js / render.js / data.js.
// Sprite (drawn front-on like Plutus, facing +x, feet on y = 0, body centre on x = 0, on his own 170x135-unit canvas):
//   hy lowers the hips (crouch), tx sways the pelvis, ta leans the torso (+ forward), bf / ff = [x, lift] of the back / front foot, bk = side the back knee bends to,
//   fd / ft = toe direction and tilt of each foot, fa / ba = [upper, fore] absolute angles of the front / back arm (0 = forward, +pi/2 = down, -pi/2 = up),
//   cf / cb = hand clench (0 open claws .. 1 fist), hd = head pitch (- looks up), hx = head shift, hw = hair / cloth phase, eye = eye glow, mo = mouth open,
//   tw = turn (shoulders squeeze), sg = shoulder sag.

const AN_C = {
  sk: "#bec1d6", skHi: "#e1e3ef", skMd: "#8e93b5", skDk: "#525782", skVd: "#3b3d5e",
  crk: "#2d3b92", crkDk: "#1b2562", crkHi: "#5b74d8",
  hair: "#eceefa", hairMd: "#b7bbdb", hairDk: "#7d82ab",
  cloth: "#2b2a47", clothMd: "#3d3f63", clothDk: "#15152a", clothHi: "#5a5d86",
  eye: "#c6f0ff", mouth: "#0b0b19",
  ice: "#9ad8ff", iceHi: "#e6f7ff", iceMd: "#5fa9db", iceDk: "#2c5d8e", iceVd: "#15314f", dust: "#d3e6f7"
};
const AN_K = 2.0;                                       // draw scale: 80 units of giant = 160 px (Dante is about 32 px)
const AN_UW = 170, AN_UH = 135, AN_AX = 66, AN_AY = 122; // canvas units and the anchor (body centre, feet)
const AN_L1 = 20, AN_L2 = 20, AN_A1 = 18, AN_A2 = 17;   // thigh, shin, upper arm, forearm

// Same snap-to-pixel + 1px outline pass as the other bosses, for a w x h canvas.
function anCrisp(c, w, h) {
  const d = c.getImageData(0, 0, w, h), a = d.data, T = w * h, o = new Uint8Array(T);
  for (let i = 0; i < T; i++) { o[i] = a[i * 4 + 3] > 110 ? 1 : 0; a[i * 4 + 3] = o[i] ? 255 : 0; }
  for (let i = 0; i < T; i++) if (o[i]) {
    const u = i >= w && !o[i - w], l = (i % w) > 0 && !o[i - 1], dn = i < T - w && !o[i + w], r = (i % w) < w - 1 && !o[i + 1];
    const q = u || l ? 1.3 : dn || r ? 0.66 : 1;
    if (q !== 1) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.min(255, a[i * 4 + k] * q);
  }
  for (let i = 0; i < T; i++) if (!o[i]) {
    const x = i % w, y = (i / w) | 0;
    if ((x > 0 && o[i - 1]) || (x < w - 1 && o[i + 1]) || (y > 0 && o[i - w]) || (y < h - 1 && o[i + w])) { a[i * 4] = 8; a[i * 4 + 1] = 8; a[i * 4 + 2] = 20; a[i * 4 + 3] = 255; }
  }
  c.putImageData(d, 0, 0);
}

function anSpr(k, fn) {
  let s = SC[k];
  if (!s) {
    const w = AN_UW * 2, h = AN_UH * 2, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.lineCap = "round"; c.lineJoin = "round";
    c.scale(2, 2); c.translate(AN_AX, AN_AY);
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    anCrisp(c, w, h);
    const fc = document.createElement("canvas");
    fc.width = w; fc.height = h;
    const fx = fc.getContext("2d");
    fx.drawImage(cv, 0, 0);
    fx.globalCompositeOperation = "source-atop"; fx.fillStyle = "rgba(235,245,255,0.8)"; fx.fillRect(0, 0, w, h);
    s = SC[k] = { cv, fl: fc, big: 1 };
  }
  return s;
}

function dsAnt(s, x, y, f, k = AN_K, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  X.drawImage(flash ? s.fl : s.cv, -AN_AX, -AN_AY, AN_UW, AN_UH);
  X.restore();
}

// ===== Poses =====
const anLerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => anLerp(v, b[i], t)) : typeof a === "number" ? a + (b - a) * t : (t < 0.5 ? a : b);
const anSm = t => t * t * (3 - 2 * t);
// n frames eased through a list of key poses
const anTween = (keys, n) => Array.from({ length: n }, (_, i) => {
  const u = i / (n - 1) * (keys.length - 1), s = Math.min(keys.length - 2, Math.floor(u));
  const q = {}; for (const k in keys[s]) q[k] = anLerp(keys[s][k], keys[s + 1][k], anSm(u - s));
  return q;
});

const AN_P = (() => {
  const PI = Math.PI;
  const F = o => {
    const q = { hy: 0, tx: 0, ta: 0.05, bf: [-11, 0], ff: [11, 0], bk: -1, fd: [-1, 1], ft: [0, 0], fa: [1.42, 1.52], ba: null, hd: 0, hx: 0, hw: 0, eye: 1, mo: 0, cf: 0.4, cb: 0.4, tw: 0, sg: 0, ...o };
    if (!q.ba) q.ba = [PI - q.fa[0], PI - q.fa[1]];
    return q;
  };
  const idle = [], walk = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283, s = Math.sin(a);
    idle.push(F({ hy: s * 0.55, ta: 0.05 + s * 0.012, fa: [1.42 + s * 0.025, 1.52], hw: a, hd: s * 0.03 }));
  }
  for (let k = 0; k < 8; k++) {   // heavy lumbering step: the weight rolls onto each planted foot, the shoulders counter-swing
    const a = k / 8 * 6.283, s = Math.sin(a), c = Math.cos(a);
    walk.push(F({
      hy: 1.0 + 1.6 * (0.5 - 0.5 * Math.abs(s)) + 0.4, tx: 2.2 * s, ta: 0.1 + 0.025 * c,
      ff: [4 + 10 * s, 8 * Math.max(0, c)], bf: [-4 - 10 * s, 8 * Math.max(0, -c)],
      fa: [1.42 - 0.3 * s, 1.5 - 0.15 * s], hw: a * 2, hd: 0.04 + 0.03 * c
    }));
  }
  // turning: the head leads, the shoulders swing round (the sprite flips between frames 1 and 2)
  const turn = [
    F({ ta: 0.04, hx: -3, hd: 0.05, tw: -0.35, ff: [10, 0], bf: [-14, 0] }),
    F({ ta: 0.02, hx: -2, tw: -0.85, hy: 1.5, ff: [6, 2], bf: [-12, 0], fa: [1.55, 1.6] }),
    F({ ta: 0.02, hx: 2, tw: 0.85, hy: 1.5, ff: [14, 0], bf: [-8, 2], fa: [1.55, 1.6] }),
    F({ ta: 0.05, hx: 3, hd: 0.04, tw: 0.35, ff: [14, 0], bf: [-12, 0] })
  ];

  // asleep: kneeling, hunched forward, head on chest, arms hanging to the ice
  const asleep = (s, d) => F({ hy: 13, ta: 0.7 + d, hd: 0.9, hx: -2, bf: [-24, 3], ff: [-11, 3], bk: 1, fd: [-1, -1], fa: [1.28 + s, 1.45], eye: 0, cf: 0.2, cb: 0.2, hw: s * 4 });
  const sleep = [asleep(0, 0), asleep(0.02, 0.025)];
  const stir = F({ hy: 13, ta: 0.62, hd: 0.45, hx: -2, bf: [-24, 3], ff: [-11, 3], bk: 1, fd: [-1, -1], fa: [1.3, 1.45], eye: 0.7, cf: 0.5, cb: 0.5 });
  const push = F({ hy: 13, ta: 0.85, hd: 0.2, hx: 0, bf: [-26, 3], ff: [-12, 3], bk: 1, fd: [-1, -1], fa: [1.1, 1.4], eye: 1, cf: 1, cb: 1, sg: 1 });
  const planted = F({ hy: 13, ta: 0.8, hd: 0.1, bf: [-22, 0], ff: [-4, 0], bk: 1, fd: [-1, 1], fa: [1.0, 1.4], eye: 1, cf: 1, cb: 1 });
  const crouch = F({ hy: 12, ta: 0.5, hd: -0.05, bf: [-18, 0], ff: [14, 0], bk: 1, fa: [1.2, 1.1], eye: 1, cf: 1, cb: 1 });
  const half = F({ hy: 7, ta: 0.3, hd: -0.12, bf: [-16, 0], ff: [14, 0], bk: 1, fa: [1.3, 1.35], eye: 1, cf: 0.8, cb: 0.8 });
  const up = F({ hy: 2, ta: 0.12, hd: -0.2, eye: 1, fa: [1.38, 1.5], cf: 0.5, cb: 0.5 });
  const rise = anTween([asleep(0, 0), stir, push, planted, crouch, half, up, F({ hd: -0.25 })], 16);

  const roar = [
    F({ ta: -0.02, hd: -0.3, mo: 0.4, hy: 2, fa: [1.1, 1.4], cf: 0.8, cb: 0.8, hw: 0.5 }),
    F({ ta: -0.16, hd: -0.62, mo: 1, hy: 1, fa: [0.7, 1.35], cf: 1, cb: 1, hw: 1.6 }),
    F({ ta: -0.13, hd: -0.55, mo: 0.9, hy: 0.5, fa: [0.55, 1.25], cf: 1, cb: 1, hw: 2.7 }),
    F({ ta: -0.14, hd: -0.58, mo: 1, hy: 1, fa: [0.62, 1.3], cf: 1, cb: 1, hw: 3.8 })
  ];

  const hurt = [
    F({ ta: 0.32, hd: 0.45, hy: 5, tx: -1.5, fa: [1.25, 1.45], eye: 0.55, hx: 1 }),
    F({ ta: 0.4, hd: 0.55, hy: 7, tx: -2.5, fa: [1.2, 1.45], eye: 0.45, hx: 1, hw: 1 })
  ];

  // Attack 1, Groundbreaker: gather, fists overhead, hold, slam down, fists buried in the ice, pull free
  const breaker = [
    F({ hy: 6, ta: -0.12, hd: 0, fa: [-0.5, -1.2], cf: 1, cb: 1, bk: 1, ff: [16, 0], bf: [-16, 0] }),
    F({ hy: -1.5, ta: -0.26, hd: -0.12, fa: [-1.28, -1.55], cf: 1, cb: 1, ff: [12, 3], bf: [-12, 3], eye: 1 }),
    F({ hy: 8, ta: 0.4, hd: 0.2, fa: [-0.1, 0.9], ba: [-0.15, 0.95], cf: 1, cb: 1, bk: 1, ff: [20, 0], bf: [-14, 0] }),
    F({ hy: 15, ta: 0.78, hd: 0.15, fa: [0.9, 1.38], ba: [0.85, 1.35], cf: 1, cb: 1, bk: 1, ff: [22, 0], bf: [-12, 0], sg: 1 }),
    F({ hy: 8, ta: 0.46, hd: 0.05, fa: [1.05, 1.1], ba: [1.0, 1.05], cf: 0.8, cb: 0.8, bk: 1, ff: [20, 0], bf: [-12, 0] })
  ];
  const stuck = [
    F({ hy: 15, ta: 0.78, hd: 0.15, fa: [0.9, 1.38], ba: [0.85, 1.35], cf: 1, cb: 1, bk: 1, ff: [22, 0], bf: [-12, 0], sg: 1 }),
    F({ hy: 15.6, ta: 0.8, hd: 0.2, fa: [0.92, 1.4], ba: [0.87, 1.37], cf: 1, cb: 1, bk: 1, ff: [22, 0], bf: [-12, 0], sg: 1.2, hw: 0.8 })
  ];

  // Attack 2, Crushing Grip: spread the arms, lunge with both hands out, the hands close, crush
  const grip = [
    F({ hy: 4, ta: -0.25, hd: -0.05, fa: [-0.55, -0.15], ba: [PI + 0.55, PI + 0.15], cf: 0, cb: 0, bk: 1, ff: [16, 0], bf: [-18, 0] }),
    F({ hy: 7, ta: 0.5, hd: 0.1, fa: [-0.02, -0.03], ba: [0.1, 0.02], cf: 0, cb: 0, bk: 1, ff: [32, 0], bf: [-8, 0] }),
    F({ hy: 7, ta: 0.52, hd: 0.1, fa: [0.12, -0.05], ba: [0.2, 0.0], cf: 0.85, cb: 0.85, bk: 1, ff: [32, 0], bf: [-8, 0] }),
    F({ hy: 5, ta: 0.3, hd: 0.15, fa: [0.9, -0.6], ba: [0.78, -0.62], cf: 1, cb: 1, bk: 1, ff: [30, 0], bf: [-8, 0], mo: 0.2 }),
    F({ hy: 5, ta: 0.32, hd: 0.2, fa: [0.86, -0.5], ba: [0.74, -0.55], cf: 1, cb: 1, bk: 1, ff: [30, 0], bf: [-8, 0], mo: 0.2, hw: 0.9 }),
    F({ hy: 4, ta: 0.28, hd: 0.1, fa: [0.9, 0.2], ba: [0.85, 0.25], cf: 0.2, cb: 0.2, bk: 1, ff: [28, 0], bf: [-8, 0] })
  ];

  // Attack 3, Frozen Earth: the front foot rises, hangs, and stamps
  const frozen = [
    F({ hy: 1, ta: -0.08, hd: 0, ff: [18, 12], ft: [0, 0.3], bk: -1, fa: [1.0, 1.2], cf: 1, cb: 1 }),
    F({ hy: -0.5, ta: -0.2, hd: -0.05, ff: [26, 27], ft: [0, 0.7], fa: [0.2, 0.55], cf: 1, cb: 1, bf: [-12, 0] }),
    F({ hy: 7, ta: 0.22, hd: 0.15, ff: [26, 1], ft: [0, 0], bk: 1, fa: [0.9, 1.1], cf: 1, cb: 1 }),
    F({ hy: 9, ta: 0.3, hd: 0.15, ff: [26, 0], bk: 1, fa: [1.0, 1.25], cf: 1, cb: 1, sg: 0.5 }),
    F({ hy: 4, ta: 0.15, hd: 0.05, ff: [20, 0], bk: 1, fa: [1.3, 1.45], cf: 0.7, cb: 0.7 })
  ];

  // Attack 4, Glacial Boulder: bend to the ground, tear a boulder free, heave it up, throw
  const stoop = F({ hy: 14, ta: 0.8, hd: -0.1, bf: [-16, 0], ff: [16, 0], bk: 1, fa: [1.3, 1.42], ba: [1.32, 1.4], cf: 0.2, cb: 0.2 });
  const boulder = [
    stoop,
    F({ hy: 14.5, ta: 0.8, hd: -0.05, bf: [-16, 0], ff: [16, 0], bk: 1, fa: [1.3, 1.42], ba: [1.32, 1.4], cf: 1, cb: 1, sg: 1 }),
    F({ hy: 15, ta: 0.84, hd: 0.0, bf: [-17, 0], ff: [17, 0], bk: 1, fa: [1.3, 1.42], ba: [1.32, 1.4], cf: 1, cb: 1, sg: 1.3, hw: 1 }),
    F({ hy: 9, ta: 0.4, hd: -0.1, bf: [-15, 0], ff: [15, 0], bk: 1, fa: [0.55, -0.7], ba: [0.6, -0.65], cf: 1, cb: 1 }),
    F({ hy: -0.5, ta: -0.28, hd: -0.15, bf: [-12, 2], ff: [12, 2], fa: [-1.2, -1.5], ba: [-1.25, -1.55], cf: 1, cb: 1 }),
    F({ hy: 7, ta: 0.5, hd: 0.15, bf: [-14, 0], ff: [20, 0], bk: 1, fa: [-0.35, 0.25], ba: [-0.4, 0.2], cf: 0.2, cb: 0.2 }),
    F({ hy: 9, ta: 0.62, hd: 0.2, bf: [-14, 0], ff: [22, 0], bk: 1, fa: [0.7, 0.9], ba: [0.65, 0.85], cf: 0.2, cb: 0.2 })
  ];

  // Death: the strength drains away, the knees give, he kneels, bows his head, and topples forward
  const weak = [
    F({ hy: 3, ta: 0.2, hd: 0.35, fa: [1.35, 1.5], eye: 0.55, cf: 0.2, cb: 0.2 }),
    F({ hy: 8, ta: 0.3, hd: 0.5, bf: [-16, 0], ff: [8, 0], bk: 1, fa: [1.3, 1.5], eye: 0.45, tx: -1, cf: 0.1, cb: 0.1 }),
    F({ hy: 11, ta: 0.28, hd: 0.55, bf: [-22, 2], ff: [-2, 0], bk: 1, fd: [-1, 1], fa: [1.3, 1.5], eye: 0.38, tx: -2, cf: 0.1, cb: 0.1 })
  ];
  const kneel = [
    F({ hy: 13, ta: 0.12, hd: 0.5, bf: [-24, 3], ff: [-11, 3], bk: 1, fd: [-1, -1], fa: [1.45, 1.55], eye: 0.34, cf: 0.1, cb: 0.1 }),
    F({ hy: 13.4, ta: 0.14, hd: 0.55, bf: [-24, 3], ff: [-11, 3], bk: 1, fd: [-1, -1], fa: [1.46, 1.56], eye: 0.3, cf: 0.1, cb: 0.1, hw: 1 })
  ];
  const bow = [
    F({ hy: 13, ta: 0.3, hd: 0.85, hx: -1, bf: [-24, 3], ff: [-11, 3], bk: 1, fd: [-1, -1], fa: [1.4, 1.55], eye: 0.12, cf: 0.05, cb: 0.05 }),
    F({ hy: 13.2, ta: 0.4, hd: 0.95, hx: -1, bf: [-24, 3], ff: [-11, 3], bk: 1, fd: [-1, -1], fa: [1.3, 1.5], eye: 0, cf: 0.05, cb: 0.05, hw: 1 })
  ];
  const dead = [F({ hy: 13.2, ta: 0.4, hd: 0.95, hx: -1, bf: [-24, 3], ff: [-11, 3], bk: 1, fd: [-1, -1], fa: [1.3, 1.5], eye: 0, cf: 0.05, cb: 0.05 })];

  return { idle, walk, turn, sleep, rise, roar, hurt, breaker, stuck, grip, frozen, boulder, weak, kneel, bow, dead };
})();

// Joint positions of a pose (pose space: feet on y = 0, body on x = 0). Used by the sprite and by the effects.
function anIK(h, f, side) {
  let dx = f[0] - h[0], dy = f[1] - h[1], d = Math.hypot(dx, dy) || 0.001;
  const mx = AN_L1 + AN_L2 - 0.2;
  if (d > mx) { f = [h[0] + dx / d * mx, h[1] + dy / d * mx]; dx = f[0] - h[0]; dy = f[1] - h[1]; d = mx; }
  const a = (AN_L1 * AN_L1 - AN_L2 * AN_L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, AN_L1 * AN_L1 - a * a));
  return { h, k: [h[0] + dx * a / d + side * dy / d * hh, h[1] + dy * a / d - side * dx / d * hh], f };
}
function anPts(q) {
  const hipY = -38 + q.hy, px = q.tx, sn = Math.sin(q.ta), cs = Math.cos(q.ta);
  const shx = px + sn * 24, shy = hipY - cs * 24 + q.sg;
  const sw = 11.4 * (1 - 0.3 * Math.abs(q.tw));
  const F0 = [shx + cs * sw + q.tw * 2.5, shy + sn * sw + 1.5], B0 = [shx - cs * sw + q.tw * 2.5, shy - sn * sw + 1.5];
  const arm = (o, a) => {
    const ex = o[0] + Math.cos(a[0]) * AN_A1, ey = o[1] + Math.sin(a[0]) * AN_A1, wx = ex + Math.cos(a[1]) * AN_A2, wy = ey + Math.sin(a[1]) * AN_A2;
    return { x0: o[0], y0: o[1], ex, ey, wx, wy, hx: wx + Math.cos(a[1]) * 4.5, hy: wy + Math.sin(a[1]) * 4.5 };
  };
  const phi = q.ta * 0.5 + q.hd, nkx = shx + sn * 2, nky = shy - cs * 3;
  return {
    hipY, px, shx, shy, F: arm(F0, q.fa), B: arm(B0, q.ba), phi,
    hc: [nkx + q.hx + Math.sin(phi) * 10.5, nky - Math.cos(phi) * 10.5],
    lb: anIK([px - 7, hipY], [q.bf[0], -q.bf[1]], q.bk >= 0 ? 1 : -1),
    lf: anIK([px + 7, hipY], [q.ff[0], -q.ff[1]], 1)
  };
}
const anWorld = (e, pt) => [e.x + e.f * AN_K * pt[0], e.y + AN_K * pt[1]];
const anPose = e => { const t = AN_P[e.am || "idle"] || AN_P.idle; return t[((e.af | 0) % t.length + t.length) % t.length]; };

// ===== Drawing helpers =====
const anPoly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const anLine = (c, pts, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
const anDot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const anEl = (c, x, y, rx, ry, rot, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };

// A tapered, shaded limb: a shadow base, a lit body offset toward the upper left, and a thin highlight.
function anBone(c, x0, y0, x1, y1, w0, w1, t) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, lit = (nx * -0.6 + ny * -0.8) >= 0 ? 1 : -1;
  const layer = (k, off, col) => {
    const a0 = w0 * k, a1 = w1 * k, o0 = off * w0 * lit, o1 = off * w1 * lit;
    anPoly(c, [x0 + nx * o0 + nx * a0 / 2, y0 + ny * o0 + ny * a0 / 2, x1 + nx * o1 + nx * a1 / 2, y1 + ny * o1 + ny * a1 / 2, x1 + nx * o1 - nx * a1 / 2, y1 + ny * o1 - ny * a1 / 2, x0 + nx * o0 - nx * a0 / 2, y0 + ny * o0 - ny * a0 / 2], col);
    anDot(c, x0 + nx * o0, y0 + ny * o0, a0 / 2, col); anDot(c, x1 + nx * o1, y1 + ny * o1, a1 / 2, col);
  };
  layer(1, 0, t[0]); layer(0.78, 0.12, t[1]); layer(0.3, 0.3, t[2]);
}
const AN_LIT = () => [AN_C.skMd, AN_C.sk, AN_C.skHi];
const AN_SHD = () => [AN_C.skDk, AN_C.skMd, AN_C.sk];

// Frost cracks laid across a limb: a zigzag along it and a few diagonal crossings, like the lattice in river ice.
function anCracks(c, x0, y0, x1, y1, w, seed) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
  const r = i => { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  const at = (t, o) => [x0 + ux * d * t + nx * o, y0 + uy * d * t + ny * o];
  for (const [col, lw] of [[AN_C.crk, 0.95], [AN_C.crkDk, 0.4]]) {
    const pts = [];
    for (let i = 0; i < 5; i++) pts.push(...at(0.08 + i * 0.21, (i % 2 ? 1 : -1) * w * (0.08 + r(i) * 0.12)));
    anLine(c, pts, col, lw);
    for (const t of [0.3, 0.64]) { const a = at(t - 0.1, -w * 0.36), b = at(t + 0.1, w * 0.36); anLine(c, [...a, ...b], col, lw); }
    const a = at(0.5, -w * 0.3), b = at(0.74, w * 0.34); anLine(c, [...a, ...b], col, lw);
    const a2 = at(0.06, w * 0.34), b2 = at(0.94, -w * 0.3); anLine(c, [...a2, ...b2], col, lw * 0.85);
  }
}

function anHand(c, hx, hy, ang, cl, dark) {
  const t = dark ? AN_SHD() : AN_LIT(), ux = Math.cos(ang), uy = Math.sin(ang);
  const cx = hx - ux * 1.5, cy = hy - uy * 1.5;
  if (cl > 0.62) {   // a clenched fist: a heavy knuckled block
    anEl(c, cx, cy, 5.6, 5.1, ang, t[0]); anEl(c, cx - 0.5, cy - 0.5, 4.6, 4.1, ang, t[1]);
    for (let i = -1.5; i <= 1.5; i++) anDot(c, cx + ux * 4 - uy * i * 2.2, cy + uy * 4 + ux * i * 2.2, 1.7, t[0]);
    anLine(c, [cx + ux * 1, cy + uy * 1 - 3, cx + ux * 1, cy + uy * 1 + 3], AN_C.skDk, 0.7);
    return;
  }
  anEl(c, cx, cy, 5, 4.6, ang, t[0]); anEl(c, cx - 0.5, cy - 0.6, 4, 3.8, ang, t[1]);
  const curl = 0.55 + cl * 1.5;
  for (let i = 0; i < 4; i++) {   // four hooked, clawed fingers
    const sp = (i - 1.5) * (0.34 - cl * 0.16), a1 = ang + sp, bx = cx + ux * 3 - uy * (i - 1.5) * 2.4, by = cy + uy * 3 + ux * (i - 1.5) * 2.4;
    const kx = bx + Math.cos(a1) * 4.6, ky = by + Math.sin(a1) * 4.6, a2 = a1 + curl * (i < 2 ? 1 : 1), tx = kx + Math.cos(a2) * 4.4, ty = ky + Math.sin(a2) * 4.4;
    anLine(c, [bx, by, kx, ky], t[0], 2.7); anLine(c, [kx, ky, tx, ty], t[0], 2.2); anLine(c, [bx, by, kx, ky], t[1], 1.4);
    anLine(c, [tx - Math.cos(a2) * 1.5, ty - Math.sin(a2) * 1.5, tx + Math.cos(a2) * 1.7, ty + Math.sin(a2) * 1.7], AN_C.skVd, 1.4);
  }
}

function anFoot(c, x, y, dir, tilt, dark) {
  const t = dark ? AN_SHD() : AN_LIT();
  c.save(); c.translate(x, y); c.rotate(tilt * dir);
  anPoly(c, [-dir * 4, -6.5, dir * 5, -5.5, dir * 11, -2.5, dir * 12.5, 1.6, -dir * 4.5, 1.6], t[0]);
  anPoly(c, [-dir * 3, -6, dir * 5, -5, dir * 10, -2.2, dir * 8, -1.5, -dir * 3, -1], t[1]);
  for (let i = 0; i < 4; i++) anDot(c, dir * (12.2 - i * 2.2), 0.4 - i * 0.2, 1.5 - i * 0.12, t[0]);
  anLine(c, [dir * 5, -4.2, dir * 9, -3], AN_C.crk, 0.8);
  c.restore();
}

// A leg: a thick thigh with a quad bulge, a knee, a shin with a calf, and a bare foot.
function anLeg(c, L, dark, dir, tilt, seed) {
  const t = dark ? AN_SHD() : AN_LIT();
  anBone(c, L.h[0], L.h[1], L.k[0], L.k[1], 13.4, 10.6, t);
  const mx = (L.h[0] + L.k[0]) / 2, my = (L.h[1] + L.k[1]) / 2;
  anCracks(c, L.h[0], L.h[1], L.k[0], L.k[1], 11, seed);
  anBone(c, L.k[0], L.k[1], L.f[0], L.f[1], 10.4, 8, t);
  anDot(c, L.k[0], L.k[1], 5.6, t[0]); anDot(c, L.k[0] - 0.6, L.k[1] - 0.7, 4.5, t[1]); anDot(c, L.k[0] - 1.2, L.k[1] - 1.4, 1.6, t[2]);
  anCracks(c, L.k[0], L.k[1], L.f[0], L.f[1], 9, seed + 3);
  anFoot(c, L.f[0], L.f[1], dir, tilt, dark);
}

function anArm(c, A, dark, cl, seed) {
  const t = dark ? AN_SHD() : AN_LIT();
  anDot(c, A.x0, A.y0, 7.0, t[0]); anDot(c, A.x0 - 0.7, A.y0 - 0.8, 5.8, t[1]); anDot(c, A.x0 - 1.5, A.y0 - 1.7, 2.2, t[2]);   // the deltoid
  anBone(c, A.x0, A.y0, A.ex, A.ey, 10.6, 8.8, t);
  const bx = A.x0 + (A.ex - A.x0) * 0.45, by = A.y0 + (A.ey - A.y0) * 0.45;
  anEl(c, bx, by, 6.4, 3.6, Math.atan2(A.ey - A.y0, A.ex - A.x0), t[1]);                  // the bicep
  anCracks(c, A.x0, A.y0, A.ex, A.ey, 9, seed);
  anBone(c, A.ex, A.ey, A.wx, A.wy, 9, 7, t);
  anDot(c, A.ex, A.ey, 4.6, t[0]); anDot(c, A.ex - 0.5, A.ey - 0.6, 3.7, t[1]);
  anCracks(c, A.ex, A.ey, A.wx, A.wy, 8, seed + 5);
  anHand(c, A.hx, A.hy, Math.atan2(A.hy - A.wy, A.hx - A.wx), cl, dark);
}

function anDraw(c, q) {
  const C = AN_C, P = anPts(q), sn = Math.sin(q.ta), cs = Math.cos(q.ta), tw = Math.abs(q.tw);
  const T = (t, w) => [P.px + sn * 24 * t + cs * w, P.hipY - cs * 24 * t + sn * w];
  const wid = 1 - 0.28 * tw, hc = P.hc, ph = P.phi * 0.85;
  const hl = (lx, ly) => [hc[0] + Math.cos(ph) * lx - Math.sin(ph) * ly, hc[1] + Math.sin(ph) * lx + Math.cos(ph) * ly];   // head-local to pose space

  // ---- the mane: long white hair swept back from the head, falling past the shoulders ----
  const lean = -q.ta * 18 - 4;
  const mane = [[-6.5, -2, 34, 0.4, 6], [-4, -6, 40, 1.5, 6.5], [-0.5, -7.4, 44, 2.6, 7], [3.5, -6, 38, 3.7, 6.5], [6.4, -2, 30, 4.6, 6], [-7.2, 2, 26, 5.5, 5.5], [7, 2, 24, 0.9, 5.5]];
  for (const [ox, oy, len, phs, wd] of mane) {
    const [sx, sy] = hl(ox, oy), wv = Math.sin(q.hw + phs) * 3;
    const side = ox < 0 ? -1 : 0.4, mx = sx + lean * 0.5 + side * 3 + wv * 0.5, my = sy + len * 0.5, tx = sx + lean + side * 6 + wv, ty = sy + len;
    anBone(c, sx, sy, mx, my, wd, wd * 0.8, [C.hairDk, C.hairMd, C.hair]); anBone(c, mx, my, tx, ty, wd * 0.8, 0.9, [C.hairDk, C.hairMd, C.hair]);
  }

  // ---- back arm and back leg (in shade), front leg ----
  anArm(c, P.B, true, q.cb, 11);
  anLeg(c, P.lb, true, q.fd[0], q.ft[0], 21);
  anLeg(c, P.lf, false, q.fd[1], q.ft[1], 31);

  // ---- torso: a broad, cracked chest narrowing to the waist ----
  const out = [T(0, -9.5), T(0.3, -8.4 * wid), T(0.62, -11.4 * wid), T(1.0, -13.4 * wid), T(1.06, -8), T(1.12, -3.4), T(1.12, 3.4), T(1.06, 8), T(1.0, 13.4 * wid), T(0.62, 11.4 * wid), T(0.3, 8.4 * wid), T(0, 9.5)].flat();
  anPoly(c, out, C.skMd);
  const lit = [T(0.04, -8.4), T(0.3, -7.4 * wid), T(0.64, -10 * wid), T(0.98, -11.9 * wid), T(1.04, -7), T(1.1, -3), T(1.1, 3), T(1.04, 7), T(0.98, 11.6 * wid), T(0.64, 10 * wid), T(0.3, 7.4 * wid), T(0.04, 8.4)].flat();
  anPoly(c, lit.map((v, i) => v - (i % 2 ? 0.9 : 0.6)), C.sk);
  anPoly(c, [...T(0.04, 3.6), ...T(0.3, 6.8 * wid), ...T(0.64, 9.8 * wid), ...T(0.96, 11.4 * wid), ...T(0.96, 6), ...T(0.6, 3)], C.skMd);   // the shaded flank
  for (const s of [-1, 1]) {   // pectorals: lit slabs with a dark underline
    const p0 = T(0.77, s * 6.1 * wid + q.tw * 1.5);
    anEl(c, p0[0], p0[1], 6.6 * wid, 4.9, q.ta * 0.5, C.sk); anEl(c, p0[0] - 0.6, p0[1] - 1, 5 * wid, 2.9, q.ta * 0.5, C.skHi);
    c.strokeStyle = C.skDk; c.lineWidth = 1.2; c.beginPath(); c.ellipse(p0[0], p0[1], 6.6 * wid, 4.9, q.ta * 0.5, 0.15, 2.95); c.stroke();
  }
  anLine(c, [...T(0.98, 0), ...T(0.46, 0)], C.skDk, 0.9);                              // the sternum
  for (const [t0] of [[0.5], [0.37], [0.24]]) for (const s of [-1, 1]) {   // abs
    const a = T(t0, s * 2.7 * wid);
    anEl(c, a[0], a[1], 2.6 * wid, 2, q.ta, C.sk); anEl(c, a[0] - 0.3, a[1] - 0.5, 1.9, 1.1, q.ta, C.skHi);
    c.strokeStyle = C.skDk; c.lineWidth = 0.8; c.beginPath(); c.ellipse(a[0], a[1], 2.6 * wid, 2, q.ta, 0.2, 2.9); c.stroke();
  }
  for (const s of [-1, 1]) anLine(c, [...T(0.62, s * 10 * wid), ...T(0.48, s * 9 * wid), ...T(0.36, s * 8.4 * wid)], C.skDk, 0.9);   // the ribs
  for (const [col, lw] of [[C.crk, 1], [C.crkDk, 0.45]]) {   // cracks across the chest and belly
    anLine(c, [...T(0.96, -9 * wid), ...T(0.78, -3.6), ...T(0.66, 2.2), ...T(0.46, 5 * wid)], col, lw);
    anLine(c, [...T(0.96, 8 * wid), ...T(0.8, 3.6), ...T(0.62, -1.5), ...T(0.42, -5 * wid)], col, lw);
    anLine(c, [...T(0.66, -4.6), ...T(0.52, -8 * wid)], col, lw); anLine(c, [...T(0.5, 1), ...T(0.3, 5 * wid)], col, lw); anLine(c, [...T(0.2, -4), ...T(0.1, 1)], col, lw);
    anLine(c, [...T(0.9, 10 * wid), ...T(0.74, 8 * wid), ...T(0.58, 9.4 * wid)], col, lw);
  }
  // the neck and trapezius
  const nk = T(1.1, 0); anBone(c, nk[0], nk[1] + 1, hc[0], hc[1] + 5, 9, 8, AN_LIT());

  // ---- the loincloth: a dark wrap and a ragged drape that sways with every step ----
  const b0 = T(0.06, -10.6 * wid), b1 = T(0.06, 10.6 * wid), b2 = T(-0.14, 10.6 * wid), b3 = T(-0.14, -10.6 * wid);
  const sw = Math.sin(q.hw), dl = 15 + q.hy * 0.4, x0 = P.px, y0 = P.hipY - 2;
  anPoly(c, [x0 - 10.4, y0, x0 + 9, y0, x0 + 9.4 + sw * 0.4, y0 + dl + 9, x0 + 6 + sw * 0.6, y0 + dl + 2, x0 + 3.4 + sw * 0.8, y0 + dl + 12, x0 + 0.4 + sw, y0 + dl + 4, x0 - 2.6 + sw, y0 + dl + 11, x0 - 6 + sw * 0.7, y0 + dl + 3, x0 - 9 + sw * 0.5, y0 + dl + 7], C.cloth);
  anPoly(c, [x0 - 10.4, y0, x0 - 1, y0, x0 - 3 + sw * 0.6, y0 + dl + 9, x0 - 6 + sw * 0.7, y0 + dl + 3, x0 - 9 + sw * 0.5, y0 + dl + 7], C.clothMd);
  for (const fx of [-6, -1.5, 3.5, 7]) anLine(c, [x0 + fx, y0 + 3, x0 + fx - 1 + sw * 0.8, y0 + dl + 3], C.clothDk, 0.8);
  anPoly(c, [...b0, ...b1, ...b2, ...b3], C.clothMd);
  anPoly(c, [...b3, ...b2, b2[0], b2[1] + 1.3, b3[0], b3[1] + 1.3], C.clothDk);
  anLine(c, [...b0, ...b1], C.clothHi, 0.9);
  anPoly(c, [x0 + 1.6, y0 - 1, x0 + 5.4, y0 - 1, x0 + 8.4 + sw, y0 + dl + 17, x0 + 6 + sw, y0 + dl + 9], C.clothMd);   // a loose tail

  // ---- front arm ----
  anArm(c, P.F, false, q.cf, 41);

  // ---- head: cracked face, heavy brow, white beard; the eyes glow when he is awake ----
  c.save(); c.translate(hc[0], hc[1]); c.rotate(ph);
  anEl(c, 0, 0, 6.8, 7.6, 0, C.skMd); anEl(c, -0.6, -0.5, 6, 6.9, 0, C.sk); anEl(c, -1.2, -2.4, 3.4, 2.4, 0, C.skHi);
  anPoly(c, [-6.2, -2.4, 6.2, -2.8, 6.4, -0.5, -6.2, -0.1], C.skDk);                                   // a heavy brow
  anPoly(c, [-6.2, -3.6, 6.2, -4.2, 6.6, -2.4, -6.4, -2], C.skMd);
  anLine(c, [-3, -6, -1.6, -3.6], C.crk, 0.8); anLine(c, [2, -6.4, 3.4, -3.8], C.crk, 0.8);
  anPoly(c, [-0.8, 0.5, 1.4, 0.5, 2.2, 4, -0.2, 4.4], C.skMd);                                         // the nose
  c.globalAlpha = Math.max(0.15, q.eye);
  c.fillStyle = q.eye > 0.1 ? C.eye : C.skVd;
  c.fillRect(-4.6, -1.2, 2.8, 1.6); c.fillRect(1.8, -1.2, 2.8, 1.6);
  c.globalAlpha = 1;
  c.restore();
  // the beard hangs by gravity from the chin
  const ch = hl(0, 5.6), bw = Math.sin(q.hw * 1.3);
  for (const [ox, len, phs] of [[-5, 12, 0.3], [-2.5, 17, 1.4], [0, 20, 2.2], [2.6, 16, 3.1], [5, 11, 4]]) {
    const sx = ch[0] + ox, sy = ch[1] - 2 + Math.abs(ox) * 0.2, w = Math.sin(q.hw + phs) * 1.4;
    anBone(c, sx, sy, sx + w * 0.6 + q.ta * 4, sy + len * 0.55, 4.8, 3.4, [C.hairMd, C.hair, C.hair]);
    anBone(c, sx + w * 0.6 + q.ta * 4, sy + len * 0.55, sx + w + q.ta * 6 + bw, sy + len, 3.4, 0.7, [C.hairMd, C.hair, C.hair]);
  }
  c.save(); c.translate(hc[0], hc[1]); c.rotate(ph);   // the open mouth, the moustache and the brow locks
  if (q.mo > 0.05) { anEl(c, 0.2, 5.4 + q.mo * 1.4, 3.4, 0.8 + q.mo * 3.4, 0, C.mouth); anEl(c, 0.2, 5.6 + q.mo * 1.4, 2.2, 0.5 + q.mo * 1.6, 0, "#3a1020"); }
  anPoly(c, [-5.6, 2.8, 0, 1.8, 5.6, 2.8, 3, 5.4, 0, 3.8, -3, 5.4], C.hair);
  anPoly(c, [-6.6, -5.4, 6.6, -5.4, 7.2, -1.4, 5.8, -3.6, 3, -5.6, -1, -4.4, -4, -5.6, -6.6, -2.4], C.hair);
  anPoly(c, [-6.6, -4.6, -3.2, -6.4, -5.2, -8.6], C.hairMd); anPoly(c, [-2.5, -6, 1.5, -6.4, -0.5, -9], C.hair); anPoly(c, [1.4, -6, 5.6, -5.2, 4.2, -8.6], C.hairMd);
  c.restore();
}

function mkAnt(pose, fr) {
  const tab = AN_P[pose] || AN_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi];
  return anSpr("AN" + pose + fi, c => anDraw(c, q));
}

// ===== AI =====
// Table-driven like Minos / Plutus, but everything is slow and heavy. Moves (see ANT_M):
//   breaker  Attack 1, Groundbreaker: both fists slam the ice. ONE shockwave (jump only), fists hit hard and stun, then 8 s of falling ice while he stays down.
//   grip     Attack 2, Crushing Grip: a lunge and a two-handed grab. Mash attack to escape; the longer you are held, the harder it crushes.
//   frozen   Attack 3, Frozen Earth: a stamp. A marked area (tracking, then locked) erupts in ice spikes after a short delay. Dodge only.
//   boulder  Attack 4, Glacial Boulder: tears a boulder out of the ice and throws it. Parry it and it simply shatters.
const ANT_SPOT = 270;          // he wakes when Dante comes this close
const ANT_RISE = 250;          // frames spent rising from the ice
const ANT_DR = 0.75;           // Tough Skin: takes 75% of the damage
const ANT_HPX = 1.2;           // health relative to the next-toughest boss (Lucifer)
const ANT_STAG = 0.5;          // a parry-stagger lasts half as long on him...
const ANT_STAG_CD = 300;       // ...and he cannot be staggered again for 5 s afterwards
const ANT_STUN = 50;           // a fist hit stuns for ~0.8 s
const ANT_DEBRIS = 480;        // 8 seconds of falling ice
const ANT_TURN = 36;           // a slow pivot
let antDead = [], antMd = null;
const antClamp = x => Math.max(70, Math.min(LW - 70, x));
const antDm = (e, m) => e.dm * m;
const ANT_FIST = AN_K * (anPts(AN_P.breaker[3]).F.hx + anPts(AN_P.breaker[3]).B.hx) / 2;   // how far in front of him the fists land (px)

function antInit(e) {
  const d = DIFFS[diff], ngm = 1 + ngp * 0.4;
  const top = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(c => [330 + c * 115, 210 + c * 72]));   // the toughest base health of any other boss (Lucifer)
  const hp = Math.round(Math.round(top * ngm * d.bossHp) * ANT_HPX);
  Object.assign(e, { ant: 1, hp, mh: hp, w: 56, h: 150, sp: e.sp * 0.62, mv: 0, cmb: [], cn: 0, rec: 90, am: "sleep", af: 0, apT: 0, lc: -1, chain: 0, whiff: 0,
    ent: 1, eph: 0, et: 0, ghost: 1, f: -1, tn: 0, stgCd: 0, wk: 0, lastAf: -1, fz: null, bld: null, mfx: null, sumx: e.x });
  e.x = Math.min(e.x, LW - 190);
  antMd = { x: e.x, f: -1 };
}

// Entrance: he sleeps kneeling under the ice. When Dante comes near he stirs, pushes himself up, slowly stands, and roars. No damage and he cannot be hurt until it is over.
function antEntrance(e, ad) {
  e.y = G; e.mv = 0;
  const t = ++e.et;
  if (e.eph === 0) {
    e.am = "sleep"; e.af = (e.bt / 60 | 0) & 1; e.f = Math.sign(p.x - e.x) || e.f;
    if (ad < ANT_SPOT || e.bt > 1500) { e.eph = 1; e.et = 0; SFX.telegraph(); say("Something stirs beneath the ice..."); }
    return;
  }
  if (e.eph === 1) {
    e.am = "rise"; e.af = 0; if (t % 12 === 0) { sh = Math.max(sh, 2.5); burst(e.x + (R() - 0.5) * 50, G - 30, 3, AN_C.dust); }
    if (t === 1) fx.push({ x: e.x, y: G - 140, vx: 0, vy: -0.4, l: 50, c: AN_C.iceHi, t: "!" });
    if (t >= 60) { e.eph = 2; e.et = 0; }
    return;
  }
  if (e.eph === 2) {
    const u = Math.min(1, t / ANT_RISE);
    e.am = "rise"; e.af = Math.min(15, (u * 16) | 0); e.rs = u;
    if (t % 26 === 0) { sh = Math.max(sh, 4); SFX.land(); burst(e.x - 20, G - 4, 5, AN_C.dust); burst(e.x + 20, G - 4, 5, AN_C.dust); }
    if (t % 9 === 0) fx.push({ x: e.x + (R() - 0.5) * 60, y: G - 20 - R() * 80 * u, vx: (R() - 0.5), vy: 0.6, l: 30, c: AN_C.iceHi });
    if (t >= ANT_RISE) { e.eph = 3; e.et = 0; }
    return;
  }
  e.am = "roar"; e.af = t < 14 ? 0 : 1 + ((t / 7 | 0) % 3);
  if (t === 1) { SFX.roar(); sh = Math.max(sh, 20); hitstop = Math.max(hitstop, 3); burst(e.x, G - 60, 24, AN_C.iceHi); burst(e.x, G - 6, 14, AN_C.dust); say("Antaeus rises!"); }
  if (t < 70 && t % 6 === 0) sh = Math.max(sh, 5);
  if (t >= 110) { e.ent = 0; e.ghost = 0; e.rec = 80; e.am = "idle"; e.af = 0; e.rs = 1; }
}

// A parried fist breaks what he was doing and staggers him (briefly: Tough Skin, see staggerBoss).
function antInterrupt(e, d) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 70; staggerBoss(e, d); }

// A hit that stuns: brief protection afterwards so the stun cannot chain.
function antStun(frames) {
  p.hs = Math.max(p.hs, frames); p.stun = frames;
  p.vx = 0; if (p.y >= G) p.vy = 0;
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0;
  p.inv = Math.max(p.inv, frames + 14);
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 5);
  burst(p.x, p.y - 24, 16, AN_C.iceHi);
  fx.push({ x: p.x, y: p.y - 58, vx: 0, vy: -0.8, l: 50, c: AN_C.iceHi, t: "STUNNED!" });
  say("Antaeus's fists stun you!");
}

// ---- Attack 1: Groundbreaker ----
function antBreak(e) {
  const ix = e.x + e.f * ANT_FIST;
  SFX.land(); SFX.roar(); sh = Math.max(sh, 26); hitstop = Math.max(hitstop, 5);
  burst(ix, G - 4, 22, AN_C.dust); burst(ix, G - 6, 12, AN_C.iceHi);
  e.mfx = { x: ix, t: 46, tot: 46 };
  // ONE shockwave along the ground, in the direction he faces. Jump only: no parry, and a roll's i-frames are cancelled.
  pj.push({ x: ix, y: G - 4, vx: e.f * 4.4, vy: 0, dm: antDm(e, 1.5), l: 400, rw: 14, pk: "awave", np: 1, nr: 1 });
  const dx = p.x - ix;
  if (p.hp > 0 && Math.abs(dx) < 46 && p.y > G - 30) {   // the fists themselves: huge damage and a stun. A parry stops it and staggers him (briefly).
    const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
    hurt(antDm(e, 2.3), Math.sign(dx) || e.f, { kb: 2 });
    if (parried) { antInterrupt(e, antDm(e, 2.3)); return; }
    if (p.hp < hp0 && p.hp > 0) antStun(ANT_STUN);
  }
  say("The ice shatters overhead - keep moving!");
}
// Falling ice for 8 seconds: every shard is marked on the floor first. Dodge only; a hit is plain damage.
function antDebris(e) {
  const gap = e.rg ? 11 : 14;
  if (e.mt % gap !== 0) return;
  const k = (e.mt / gap) | 0;
  let x = k % 3 === 0 ? p.x + p.vx * 12 + (R() - 0.5) * 12 : p.x + (R() - 0.5) * 460;
  x = Math.max(24, Math.min(LW - 24, x));
  pj.push({ x, y: -16 - R() * 8, vx: 0, vy: 5 + R(), dm: antDm(e, 0.42), l: 500, rw: 11, np: 1, rn: 1, dl: 30, pk: "adebris", seed: (R() * 1000) | 0 });
}
function antDebrisLand(o) {
  burst(o.x, G - 4, 6, AN_C.ice); burst(o.x, G - 6, 3, AN_C.iceHi);
  if (Math.abs(o.x - p.x) < 200) sh = Math.max(sh, 2);
}

// ---- Attack 2: Crushing Grip ----
function antGrab(e) {
  const dx = p.x - e.x;
  if (dx * e.f > -16 && Math.abs(dx) < 120 && Math.abs(p.y - e.y) < 34 && p.inv <= 0 && p.hp > 0 && !p.grab) {
    p.grab = { e, ant: 1, t: 0, prog: 0, max: 1e9, gain: 11 * (DIFFS[diff].grabEase || 1), decay: 0.4, taps: 0, pop: 0, ticks: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
    SFX.hurt(); SFX.roar(); sh = Math.max(sh, 12); hitstop = Math.max(hitstop, 5);
    burst(p.x, p.y - 22, 14, AN_C.iceHi);
    say("Antaeus seizes you! Mash " + (SET.keys.atk || "KeyJ").replace(/^Key|^Digit/, "") + "!");
  } else { e.whiff = 1; sh = Math.max(sh, 6); }
}
function antHands(e) {
  const P = anPts(anPose(e)), a = anWorld(e, [P.F.hx, P.F.hy]), b = anWorld(e, [P.B.hx, P.B.hy]);
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}
// Called every frame while Dante is held. The crush grows with every half second; mashing attack fills the escape meter.
function stepAntGrab(g, e) {
  if (e.mv !== "grip") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  const h = antHands(e);
  p.x = Math.max(8, Math.min(LW - 8, h[0])); p.y = Math.min(G, h[1] + 24); p.f = -e.f;
  if (g.pop > 0) g.pop--;
  if (prAct("atk")) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, AN_C.iceHi); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.t % 30 === 0) {
    const k = g.ticks++;
    hurt(antDm(e, 0.08 + 0.03 * k), 0, { np: 1, kb: 0, inv: 0 }); p.vx = 0; p.vy = 0; p.hs = 0; p.inv = 0;
    sh = Math.max(sh, 3 + Math.min(4, k * 0.4)); burst(p.x, p.y - 22, 2, AN_C.iceHi);
  }
  if (g.prog >= 100) {
    p.grab = null; p.inv = 70; p.vx = -e.f * 4.2; p.vy = -4.5; p.hs = 8;
    e.mv = 0; e.cmb = []; e.cn = 0; e.rec = 110; e.wu = 0;   // not a parry: he recoils for a moment but is not staggered
    say("You break free of Antaeus's grip!");
    SFX.parry(); sh = Math.max(sh, 8); hitstop = Math.max(hitstop, 4);
    burst(p.x, p.y - 20, 18, AN_C.iceHi);
    return 0;
  }
  return 1;
}

// ---- Attack 3: Frozen Earth ----
function antMark(e) { e.fz = { x: p.x, lock: 0, n: e.rg ? 7 : 5 }; SFX.telegraph(); }
function antFzTick(e) {
  const z = e.fz;
  if (z && !z.lock) z.x = Math.max(60, Math.min(LW - 60, z.x + Math.max(-2.4, Math.min(2.4, p.x - z.x))));
}
function antStamp(e) {
  const z = e.fz;
  SFX.land(); sh = Math.max(sh, 18); hitstop = Math.max(hitstop, 3);
  const fx0 = anWorld(e, [anPts(anPose(e)).lf.f[0], 0])[0];
  burst(fx0, G - 4, 14, AN_C.dust);
  e.mfx = { x: fx0, t: 30, tot: 30 };
  if (!z) return;
  z.lock = 1; z.t = 0;
  const n = z.n, delay = 36;
  for (let i = 0; i < n; i++) {   // the eruption starts at the centre and ripples outward
    const off = (i - (n - 1) / 2) * 24;
    pj.push({ x: z.x + off, y: G, vx: 0, vy: 0, dm: antDm(e, 1.7), l: 34, rw: 11, col: 1, np: 1, dl: delay + Math.abs(i - (n - 1) / 2) * 4, pk: "ispike", seed: i });
  }
  say("The ice cracks beneath you!");
}

// ---- Attack 4: Glacial Boulder ----
function antHeld(e) { return e.mv === "boulder" && e.mi >= 1 && e.mi <= 3; }
function antThrow(e) {
  const h = antHands(e);
  const dir = Math.sign(p.x - h[0]) || e.f; e.f = dir;
  const tx = p.x, ty = p.y - 22, T = Math.max(22, Math.min(70, Math.abs(tx - h[0]) / 5.2)), g = 0.12;
  SFX.cast("ice"); sh = Math.max(sh, 8);
  pj.push({ x: h[0], y: h[1], vx: (tx - h[0]) / T, vy: (ty - h[1] - 0.5 * g * T * T) / T, cg: g, dm: antDm(e, 1.8), l: 260, rw: 20, rn: 1, pk: "aboulder", seed: (R() * 1000) | 0 });
  say("Antaeus hurls a boulder - parry it or dodge!");
}
function antBoulderBreak(o, parried) {
  SFX.shatter(); sh = Math.max(sh, parried ? 6 : 8);
  burst(o.x, o.y, 22, AN_C.ice); burst(o.x, o.y, 10, AN_C.iceHi); burst(o.x, Math.min(o.y, G - 6), 8, AN_C.dust);
}

const ANT_M = {
  breaker: { sq: [["breaker", 0], ["breaker", 1], ["breaker", 2], ["breaker", 3], ["stuck", 0], ["breaker", 4]], fr: [66, 24, 8, 16, ANT_DEBRIS, 80], fix: [4], cy: { 4: 2 }, hit: 3, gap: 110,
    tick: (e, i) => { if (i === 4) { antDebris(e); if (e.mt % 20 === 10) { sh = Math.max(sh, 3); burst(e.x + e.f * ANT_FIST, G - 4, 2, AN_C.dust); } } },
    ev: { 3: e => antBreak(e) } },
  grip: { sq: [["grip", 0], ["grip", 1], ["grip", 2], ["grip", 3], ["grip", 5]], fr: [60, 18, 10, 9999, 70], hit: 2, lock: 1, hold: 3, gap: 150, stop: 30, mv: [0, 5.2, 0, 0, 0], cy: { 3: 2 },
    ev: { 2: e => antGrab(e) } },
  frozen: { sq: [["frozen", 0], ["frozen", 1], ["frozen", 2], ["frozen", 3], ["frozen", 4]], fr: [36, 36, 8, 26, 64], hit: 2, warn: [0, 1], gap: 0,
    tick: (e, i) => { if (i === 1) antFzTick(e); },
    ev: { 1: e => antMark(e), 2: e => antStamp(e) } },
  boulder: { sq: [["boulder", 0], ["boulder", 1], ["boulder", 3], ["boulder", 4], ["boulder", 5], ["boulder", 6]], fr: [46, 44, 34, 26, 8, 58], hit: 4, warn: [0, 1, 2, 3], gap: 0,
    tick: (e, i) => { if (i === 1 && e.mt % 9 === 0) { sh = Math.max(sh, 3); burst(e.x + e.f * 50, G - 4, 3, AN_C.ice); } },
    ev: { 1: e => { SFX.shatter(); burst(e.x + e.f * 50, G - 4, 10, AN_C.ice); }, 4: e => antThrow(e) } }
};
const ANT_C = [["breaker"], ["grip"], ["frozen"], ["boulder"], ["frozen", "boulder"], ["boulder", "frozen"], ["grip"], ["frozen"]];
const ANT_CR = [["frozen", "frozen"], ["boulder", "boulder"], ["frozen", "grip"], ["boulder", "grip"]];   // added once roused (< 40% health)
const ANT_FAR = new Set(["boulder", "frozen"]);

function antPick(e, ad) {
  const all = e.rg ? [...ANT_C, ...ANT_CR] : ANT_C;
  let pool = all.map((c, i) => i).filter(i => i !== e.lc && all[i][0] !== (all[e.lc] || [])[0]);
  if (ad > 230) { const far = pool.filter(i => ANT_FAR.has(all[i][0])); if (far.length) pool = far; }
  e.lc = pool[(R() * pool.length) | 0];
  return [...all[e.lc]];
}
function antBegin(e, name) {
  const M = ANT_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.whiff = 0; e.chain = e.cn > 0; e.fz = null;
  SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}
function antEnd(e) {
  e.mv = 0; e.wu = 0; e.fz = null;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(96 * (e.rg ? 0.75 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 44 : 0); }
}
function antMove(e, dx, ch) {
  const M = ANT_M[e.mv], i = e.mi, hit = M.hit || 0, held = M.hold === i;
  const dur = held ? ((p.grab && p.grab.e === e) ? 1e9 : 0) : (M.fix && M.fix.includes(i) ? M.fr[i] : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.85 : 1))));
  const sq = M.sq[i]; e.am = sq[0]; e.af = sq[1];
  if (M.cy && M.cy[i]) e.af = sq[1] + ((e.mt / 8 | 0) % M.cy[i]);
  e.wu = (M.warn ? M.warn.includes(i) : i < hit) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v && !(M.stop && (p.x - e.x) * e.f < M.stop)) { e.x = antClamp(e.x + e.f * v * ch); if (e.mt % 5 === 0) { sh = Math.max(sh, 3); burst(e.x - e.f * 20, G - 3, 2, AN_C.dust); } }
  if (M.tick) M.tick(e, i);
  if (!e.mv || e.mi !== i) return;
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) antEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepAnt(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = (e.rg ? 0.92 : 1) * 1.15;   // everything he does is slower than any other boss
  if (e.stgCd > 0 && !(e.stagger > 0)) e.stgCd--;
  if (e.mfx && e.mfx.t > 0) e.mfx.t--;
  if (e.fz && e.fz.lock) e.fz.t++;
  if (e.ent) { antEntrance(e, ad); return; }
  if (e.mv) { antMove(e, dx, ch); return; }
  e.wu = 0; e.fz = null;
  if (e.tn > 0) {   // a slow pivot toward Dante
    e.tn--; e.am = "turn"; e.af = e.tn > 26 ? 0 : e.tn > 17 ? 1 : e.tn > 9 ? 2 : 3;
    if (e.tn === 17) { e.f = -e.f; sh = Math.max(sh, 3); burst(e.x, G - 3, 4, AN_C.dust); }
    return;
  }
  const side = Math.sign(dx) || e.f;
  if (side !== e.f && ad > 36) { e.tn = ANT_TURN; return; }
  const walk = k => {
    e.x = antClamp(e.x + e.f * e.sp * 0.55 * ch); e.wk += ch; e.am = "walk"; e.af = (e.wk / 9 | 0) % 8;
    if ((e.af === 0 || e.af === 4) && e.af !== e.lastAf) { sh = Math.max(sh, 3); SFX.step(); burst(e.x + (e.af ? 18 : -18), G - 3, 3, AN_C.dust); }
    e.lastAf = e.af;
  };
  if (e.rec > 0) {
    e.rec--;
    if (ad > 170) walk(); else { e.am = "idle"; e.af = (e.bt / 14 | 0) % 6; e.lastAf = -1; }
    return;
  }
  if (!e.cmb.length) { e.cmb = antPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = ANT_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 220) { walk(); return; }
  e.apT = 0; e.cmb.shift();
  antBegin(e, nm);
  antMove(e, dx, ch);
}

// A staggered Antaeus drops what he was doing (called from cancelBossMove).
function antCancel(e) {
  if (e.ent) return;
  if (e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 40; }
  e.fz = null; e.tn = 0;
  if (p.grab && p.grab.e === e) p.grab = null;
}

// ===== Death: his strength drains away, he drops to his knees, kneels a moment, then falls forward and dies =====
const AN_D1 = 70, AN_D2 = 150, AN_D3 = 250, AN_D4 = 300;
function antDeath(e) {
  if (p.grab && p.grab.e === e) p.grab = null;
  pj = pj.filter(o => o.pk !== "adebris" && o.pk !== "ispike" && o.pk !== "awave");
  antDead.push({ x: e.x, f: e.f, t: 0 });
  e.y = G; hitstop = Math.max(hitstop, 6); sh = Math.max(sh, 10); SFX.roar();
  say("Antaeus's strength fails him...");
}
function stepAntDead() {
  for (const z of antDead) {
    z.t++;
    if (z.t === AN_D1 + 20) { SFX.land(); sh = Math.max(sh, 14); burst(z.x, G - 4, 14, AN_C.dust); }   // the knees hit the ice
    if (z.t > AN_D1 && z.t < AN_D2 && z.t % 50 === 0) { sh = Math.max(sh, 2); burst(z.x - z.f * 20, G - 40, 3, AN_C.dust); }
    if (z.t === AN_D3) { SFX.land(); SFX.roar(); sh = Math.max(sh, 24); hitstop = Math.max(hitstop, 3); burst(z.x + z.f * 70, G - 6, 22, AN_C.dust); burst(z.x + z.f * 30, G - 20, 14, AN_C.iceHi); }
    if (z.t > AN_D3 && z.t < AN_D3 + 120 && z.t % 12 === 0) fx.push({ x: z.x + z.f * (20 + R() * 80), y: G - 4, vx: 0, vy: -0.5, l: 40, c: AN_C.iceHi });
  }
}
function drawAntDead() {
  for (const z of antDead) {
    const t = z.t;
    if (t < AN_D2) {
      const u = Math.min(1, t / AN_D1), fr = t < AN_D1 ? Math.min(2, (u * 3) | 0) : 0;
      dsAnt(t < AN_D1 ? mkAnt("weak", fr) : mkAnt("kneel", (t / 40 | 0) & 1), z.x + (t < AN_D1 && (t & 4) ? 1 : 0), G, z.f);
    } else if (t < AN_D3) {
      dsAnt(mkAnt("bow", t < AN_D2 + 60 ? 0 : 1), z.x, G, z.f);
    } else {
      const u = Math.min(1, (t - AN_D3) / (AN_D4 - AN_D3)), a = Math.min(1.5, u * u * 1.5);
      X.save(); X.translate(z.x + z.f * 12, G); X.rotate(z.f * a);
      dsAnt(mkAnt("dead", 0), -z.f * 12, 0, z.f);
      X.restore();
    }
  }
}

// ===== Effects =====
function antMound() {   // the broken ice shell where he slept stays behind
  if (!antMd) return;
  const x = antMd.x;
  X.save();
  for (const [dx, w, h, c] of [[-70, 18, 9, AN_C.iceMd], [-48, 12, 14, AN_C.ice], [52, 16, 10, AN_C.iceMd], [74, 12, 7, AN_C.ice], [-28, 8, 6, AN_C.iceDk]]) {
    X.fillStyle = AN_C.iceVd; X.beginPath(); X.moveTo(x + dx - w, G); X.lineTo(x + dx - w * 0.3, G - h); X.lineTo(x + dx + w * 0.6, G - h * 0.7); X.lineTo(x + dx + w, G); X.fill();
    X.fillStyle = c; X.beginPath(); X.moveTo(x + dx - w * 0.8, G); X.lineTo(x + dx - w * 0.3, G - h * 0.92); X.lineTo(x + dx + w * 0.1, G - h * 0.6); X.lineTo(x + dx + w * 0.4, G); X.fill();
  }
  X.restore();
}
function antFx(e) {
  const h = Math.max(0, G - e.y);
  X.save();
  X.globalAlpha = 0.34; X.fillStyle = "#050a14"; X.beginPath(); X.ellipse(e.x, G - 1, 62, 8, 0, 0, 7); X.fill();
  if (e.rg && !e.ent) { X.globalAlpha = 0.12 + 0.07 * Math.sin(tm / 6); X.fillStyle = AN_C.ice; X.beginPath(); X.ellipse(e.x, e.y - 80, 70, 92, 0, 0, 7); X.fill(); }
  const m = e.mfx;
  if (m && m.t > 0) {   // impact rings and cracks running out along the ice
    const u = 1 - m.t / m.tot;
    X.globalAlpha = Math.min(1, m.t / 10) * 0.85; X.strokeStyle = AN_C.iceHi; X.lineWidth = 1.8;
    X.beginPath(); X.ellipse(m.x, G - 1, 10 + u * 130, 3 + u * 10, 0, 0, 7); X.stroke();
    X.strokeStyle = AN_C.iceVd; X.lineWidth = 1.4; X.globalAlpha = Math.min(1, m.t / 16);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { X.beginPath(); X.moveTo(m.x, G); for (let i = 1; i <= 6; i++) X.lineTo(m.x + s * i * (10 + u * 14 + k * 4), G + 1 + Math.sin(i * 2.1 + k * 3) * 2.2); X.stroke(); }
  }
  const z = e.fz;
  if (z) {   // Frozen Earth: the affected area is marked in advance: pale while it tracks Dante, white once locked
    const half = (z.n - 1) * 12 + 14, lock = z.lock, pulse = 0.5 + 0.5 * Math.sin(tm / (lock ? 1.8 : 5));
    X.globalAlpha = 0.16 + 0.14 * pulse; X.fillStyle = lock ? "#ffffff" : AN_C.ice; X.beginPath(); X.ellipse(z.x, G - 1, half, 7, 0, 0, 7); X.fill();
    X.globalAlpha = 0.7 + 0.3 * pulse; X.strokeStyle = lock ? "#ffffff" : AN_C.iceHi; X.lineWidth = 1.4; X.beginPath(); X.ellipse(z.x, G - 1, half, 7, 0, 0, 7); X.stroke();
    if (lock) {   // a crack runs from his foot to the marked ground
      const fx0 = e.x + e.f * 50, k = Math.min(1, z.t / 14); X.globalAlpha = 0.9; X.strokeStyle = AN_C.iceVd; X.lineWidth = 1.6; X.beginPath(); X.moveTo(fx0, G);
      for (let i = 1; i <= 10; i++) { const q = i / 10; if (q > k) break; X.lineTo(fx0 + (z.x - fx0) * q, G + Math.sin(i * 2.3) * 2); } X.stroke();
    }
  }
  X.restore();
}
// Drawn in front of him: the sleeping shell of ice while he rises, and the boulder in his hands.
function antFg(e) {
  X.save();
  if (e.ent) {
    const u = e.eph < 2 ? 0 : e.eph === 2 ? Math.min(1, e.et / ANT_RISE) : 1, hh = 34 * (1 - u);
    if (hh > 1) for (let i = 0; i < 9; i++) {
      const dx = -50 + i * 12.5, ph = 8 + (i * 7 % 13), y = G - hh * (0.5 + (i % 3) * 0.25);
      X.fillStyle = AN_C.iceVd; X.beginPath(); X.moveTo(e.x + dx - 9, G); X.lineTo(e.x + dx - 2, y - ph * 0.3); X.lineTo(e.x + dx + 10, G); X.fill();
      X.fillStyle = i % 2 ? AN_C.iceMd : AN_C.ice; X.beginPath(); X.moveTo(e.x + dx - 7, G); X.lineTo(e.x + dx - 2, y - ph * 0.3 + 2); X.lineTo(e.x + dx + 4, G); X.fill();
    }
  }
  if (antHeld(e)) {   // the boulder is torn from the ice, then hauled up between his hands
    const h = antHands(e), k = e.mi === 1 ? Math.min(1, e.mt / 40) : 1, r = 8 + 14 * k, cy = e.mi === 1 ? G - 10 - 8 * k : h[1] - r * 0.5;
    antDrawBoulder(e.mi === 1 ? h[0] + e.f * 4 : h[0], cy, r, 7);
  }
  X.restore();
}
function antDrawBoulder(x, y, r, seed) {
  X.save(); X.translate(x, y); X.rotate(seed * 0.7 + x * 0.02);
  const pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, rr = r * (0.82 + 0.28 * Math.abs(Math.sin(seed * 3.1 + i * 2.3))); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  const poly = (c, k) => { X.fillStyle = c; X.beginPath(); X.moveTo(pts[0][0] * k, pts[0][1] * k); for (const q of pts) X.lineTo(q[0] * k, q[1] * k); X.fill(); };
  poly(AN_C.iceVd, 1.06); poly(AN_C.iceDk, 1); poly(AN_C.iceMd, 0.82);
  X.fillStyle = AN_C.ice; X.beginPath(); X.moveTo(pts[5][0] * 0.8, pts[5][1] * 0.8); X.lineTo(pts[6][0] * 0.8, pts[6][1] * 0.8); X.lineTo(pts[7][0] * 0.55, pts[7][1] * 0.55); X.lineTo(pts[0][0] * 0.3, pts[0][1] * 0.3); X.fill();
  X.fillStyle = AN_C.iceHi; X.fillRect(-r * 0.4, -r * 0.5, r * 0.3, 2);
  X.strokeStyle = AN_C.iceVd; X.lineWidth = 0.9; X.beginPath(); X.moveTo(-r * 0.5, -r * 0.1); X.lineTo(0, r * 0.15); X.lineTo(r * 0.3, r * 0.6); X.stroke();
  X.restore();
}
function drawIceBoulder(o) { X.save(); X.globalAlpha = 0.22; X.fillStyle = AN_C.iceHi; X.fillRect(o.x - 16 * Math.sign(o.vx || 1), o.y - 3, 20, 6); X.restore(); antDrawBoulder(o.x, o.y, 20, o.seed % 9); }
function drawIceDebris(o) {
  if (o.dl > 0) {
    const q = Math.min(1, o.dl / 40), pulse = 0.5 + 0.5 * Math.sin(tm / (o.dl < 16 ? 1.8 : 4));
    X.save(); X.globalAlpha = 0.28 + 0.3 * (1 - q) * pulse; X.fillStyle = "#06101f"; X.beginPath(); X.ellipse(o.x, G - 1, 10 + 6 * q, 3 + 1.5 * q, 0, 0, 7); X.fill();
    X.globalAlpha = 0.5 + 0.4 * pulse; X.strokeStyle = o.dl < 16 ? "#ffffff" : AN_C.ice; X.lineWidth = 1; X.beginPath(); X.ellipse(o.x, G - 1, 14 * (0.45 + 0.55 * q), 4 * (0.45 + 0.55 * q), 0, 0, 7); X.stroke(); X.restore();
    return;
  }
  const r = 6 + (o.seed % 3);
  X.save(); X.globalAlpha = 0.25; X.fillStyle = AN_C.iceHi; X.fillRect(o.x - 1, o.y - 34, 2, 30); X.globalAlpha = 1;
  X.translate(o.x, o.y); X.rotate(o.y * 0.04 + o.seed);
  X.fillStyle = AN_C.iceVd; X.beginPath(); X.moveTo(0, -r * 1.5); X.lineTo(r, 0); X.lineTo(0, r * 1.3); X.lineTo(-r, 0); X.fill();
  X.fillStyle = AN_C.iceMd; X.beginPath(); X.moveTo(0, -r * 1.3); X.lineTo(r * 0.75, 0); X.lineTo(0, r); X.lineTo(-r * 0.3, 0); X.fill();
  X.fillStyle = AN_C.iceHi; X.beginPath(); X.moveTo(0, -r * 1.3); X.lineTo(-r * 0.3, 0); X.lineTo(-r * 0.7, -r * 0.2); X.fill();
  X.restore();
}
function drawIceSpike(o) {
  if (o.dl > 0) {   // marker: the ground cracks and glows where a spike will rise
    const pulse = 0.5 + 0.5 * Math.sin(tm / (o.dl < 14 ? 1.6 : 4)), hot = o.dl < 14;
    X.save(); X.globalAlpha = 0.28 + 0.26 * pulse; X.fillStyle = hot ? "#ffffff" : AN_C.ice; X.fillRect(o.x - 12, G - 5, 24, 5);
    X.globalAlpha = 0.9; X.strokeStyle = hot ? "#ffffff" : AN_C.iceHi; X.lineWidth = 1;
    X.beginPath(); X.moveTo(o.x - 12, G - 1); X.lineTo(o.x - 6, G - 14 - 4 * pulse); X.lineTo(o.x, G - 3); X.lineTo(o.x + 6, G - 16 - 4 * pulse); X.lineTo(o.x + 12, G - 1); X.stroke();
    X.restore();
    return;
  }
  const gk = Math.min(1, (34 - o.l) / 5), fade = Math.min(1, o.l / 8), ht = (60 + (o.seed % 3) * 10) * gk;
  X.save(); X.globalAlpha = fade;
  X.fillStyle = AN_C.iceVd; X.beginPath(); X.moveTo(o.x - 12, G); X.lineTo(o.x - 2, G - ht); X.lineTo(o.x + 12, G); X.fill();
  X.fillStyle = AN_C.iceMd; X.beginPath(); X.moveTo(o.x - 9, G); X.lineTo(o.x - 2, G - ht * 0.96); X.lineTo(o.x + 5, G); X.fill();
  X.fillStyle = AN_C.iceHi; X.fillRect(o.x - 4, G - ht * 0.65, 2, ht * 0.5);
  X.restore();
}
function drawIceWave(o) {   // a racing ridge of jagged ice along the floor
  const d = Math.sign(o.vx) || 1;
  X.save();
  for (let i = 0; i < 5; i++) {
    const bx = o.x - d * i * 9, h = (28 - i * 4) + Math.sin(tm / 3 + i) * 2;
    X.fillStyle = AN_C.iceVd; X.beginPath(); X.moveTo(bx - 7, G); X.lineTo(bx + d * 2, G - h); X.lineTo(bx + 7, G); X.fill();
    X.fillStyle = i % 2 ? AN_C.iceHi : AN_C.ice; X.beginPath(); X.moveTo(bx - 5, G); X.lineTo(bx + d * 1, G - h * 0.9); X.lineTo(bx + 2, G); X.fill();
  }
  X.globalAlpha = 0.35; X.fillStyle = AN_C.dust; X.fillRect(o.x - d * 50, G - 5, 60, 4);
  X.restore();
}
