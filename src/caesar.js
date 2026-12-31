// ===== Julius Caesar: the first secret guardian (Circle I · Limbo) =====
// A Red Lantern hangs in one Limbo trial of each save (4, 6, 7, 8 or 9). Break it, and it falls and shatters and he comes.
// He has three attacks (Spear Throw, Lunge, Triple Slash) and a Special (the Quake, then the Throw). Nothing else.
// Hooks: engine.js (load → caeLoad, kill → caeDeath, stepE → stepCae, cancelBossMove → caeCancel, step → caeTick, startBossRush),
// render.js (dE → caeDraw, caeDrawWorld), stage.js (hitProps → caeHitLantern), ui.js (Boss Rush list), lore.js (his entry).

const CAE_C = { bronze: "#8a6a42", dark: "#4e3820", lite: "#c9a060", gold: "#e0bc62", red: "#8e1a22", dred: "#560c12", lred: "#b8343e", skin: "#a29c96", shade: "#6c665f", bone: "#ddd6cc", wood: "#6a4a30", void: "#1a1216" };
const CAE_SP = 78;                     // the spear, butt to tip
const CAE_LANT = [4, 6, 7, 8, 9];      // the trials it may hang in (never 5)
const CAE = { lan: null, sp: null, dead: [], wave: null, rush: 0, tk: 0 };
const caeKey = k => slotKey("cae_" + k);
const caeFound = () => sGet(caeKey("found")) === "1";
function caeLv() {   // fixed once per save, so the same trial keeps the lantern until it is broken
  let v = +sGet(caeKey("lv"), 0);
  if (!CAE_LANT.includes(v)) { v = CAE_LANT[R() * CAE_LANT.length | 0]; sSet(caeKey("lv"), String(v)); }
  return v;
}
const caeDm = (e, m) => e.dm * m;
const caeSfx = (k, ...a) => { try { SFX[k] && SFX[k](...a); } catch (x) {} };

// ---------- the sprite ----------
// After Aaron's picture: a gaunt man of bronze under a gold laurel, a long torn red cape, a spear taller than he is.
// A pose is a set of numbers and a move is a list of key poses in time (steps of the game); every picture between two keys is painted, never stretched.
// hx, hy: hip · ln: how far the shoulders lean past it · nd: the nod of his head · ax, ay: the hand on the spear · a: the way the spear points (0 up, positive forward)
// g: where on the spear he holds it (0 butt, 1 tip) · sp: spear in hand · bx, by: the other hand · fx, fy, rx, ry: front and rear foot · fl: how the cape streams · ph: its waves · bare: no laurel
const CAE_P0 = { hx: 0, hy: -30, ln: 0, nd: 0, ax: 12, ay: -40, a: 0, g: 40 / 78, sp: 1, bx: -9, by: -27, fx: 4, fy: 0, rx: -4, ry: 0, fl: 0.55, ph: 0, bare: 0 };
const CAE_K = (() => {
  const reach = { hx: 7, hy: -24, ln: 9, ax: 31, ay: -34, a: 1.57, g: 0.3, fx: 19, rx: -15, bx: -12, by: -33, fl: 1.2 };
  const hold = { ax: 14, ay: -37, sp: 0 }, recoil = { hx: -1, hy: -28, ln: -6, ax: 10, ay: -36, a: -0.35, g: 0.45, bx: -14, by: -38, fx: 7, rx: -9, fl: -0.2, nd: -0.3 };
  const low = { hx: 0, hy: -14, ln: 6, ax: 16, ay: -20, bx: -8, by: -13, fx: 9, rx: -14, fl: 0.1, nd: 0.4, sp: 0, bare: 1 };
  return {   // [step, pose, how he gets there: "s" gathers speed (a stroke), "o" slows into it, otherwise eased at both ends]
    throw: [[0, {}], [8, { ax: 6, ay: -58, a: 0.7, g: 0.45, ln: -1, bx: 5, by: -44 }], [16, { hx: -2, ln: -5, ax: -9, ay: -54, a: 1.4, g: 0.45, bx: 14, by: -49, fx: 9, rx: -8, fl: 0.5 }],
      [20, { hx: 2, hy: -29, ln: 6, ax: 17, ay: -46, a: 1.5, g: 0.45, sp: 0, bx: -8, by: -38, fx: 12, rx: -9, fl: 0.9 }, "s"], [25, { hx: 4, hy: -27, ln: 10, ax: 20, ay: -34, a: 1.5, sp: 0, bx: -12, by: -36, fx: 13, rx: -10, fl: 1.1 }, "o"], [31, { hx: 3, hy: -28, ln: 7, ax: 18, ay: -31, sp: 0, bx: -10, by: -32, fx: 12, rx: -9, fl: 0.6 }], [46, hold]],
    catch: [[0, { ln: 2, ax: 16, ay: -37, a: 1.5, g: 0.45, fl: 0.2 }], [5, { hx: -2, ln: -3, ax: 9, ay: -39, a: 1.15, g: 0.45, bx: -11, by: -31, rx: -7, fl: -0.1 }, "o"], [16, {}]],
    blink: [[0, {}], [10, { hy: -25, ln: 4, ax: 9, ay: -34, g: 34 / 78, bx: 4, by: -38, fx: 6, rx: -6, fl: 1.3, nd: 0.3 }]],
    lunge: [[0, {}], [14, { hx: -3, hy: -27, ln: -3, ax: -4, ay: -33, a: 1.5, g: 0.42, bx: 9, by: -36, fx: 8, rx: -9 }], [32, { hx: -6, hy: -24, ln: -4, ax: -11, ay: -31, a: 1.55, g: 0.42, bx: 12, by: -34, fx: 9, rx: -13, fl: 0.2 }],
      [36, reach, "s"], [41, { ...reach, ax: 32, fl: 1 }], [47, { ...reach, hy: -26, ln: 6, ax: 27, a: 1.5, fx: 16, rx: -13, fl: 0.7 }], [62, {}]],
    kick: [[0, reach], [5, { hx: 4, hy: -27, ln: 0, ax: 29, ay: -34, a: 1.57, g: 0.3, fx: 13, fy: -15, rx: -4, bx: -12, by: -38, fl: 0.7 }], [8, { hx: 6, hy: -28, ln: -7, ax: 27, ay: -34, a: 1.57, g: 0.3, fx: 31, fy: -22, rx: -5, bx: -16, by: -40, fl: 0.3 }, "s"], [12, { hx: 6, hy: -28, ln: -6, ax: 26, ay: -34, a: 1.55, g: 0.3, fx: 30, fy: -21, rx: -5, bx: -15, by: -38, fl: 0.3 }], [18, { hx: 3, hy: -29, ln: -1, ax: 19, ay: -36, a: 1.2, g: 0.36, fx: 13, fy: -6, rx: -4, fl: 0.4 }], [32, {}]],
    slash: [[0, {}], [12, { ln: -2, ax: 5, ay: -54, a: -0.3, g: 0.44 }], [26, { hx: -3, ln: -5, ax: -2, ay: -57, a: -0.95, g: 0.36, bx: 9, by: -42, fx: 7, rx: -8, fl: 0.3 }], [36, { hx: -3, ln: -6, ax: -3, ay: -57, a: -1.15, g: 0.32, bx: 10, by: -42, fx: 7, rx: -8, fl: 0.3 }],
      [40, { hx: 3, hy: -28, ln: 5, ax: 20, ay: -38, a: 1.4, g: 0.3, bx: -9, by: -34, fx: 13, rx: -10, fl: 1 }, "s"], [44, { hx: 4, hy: -26, ln: 8, ax: 17, ay: -29, a: 2.15, g: 0.3, bx: -11, by: -35, fx: 13, rx: -10, fl: 0.9 }, "o"], [56, { hx: 0, hy: -26, ln: 3, ax: 6, ay: -27, a: 2.45, g: 0.32, bx: 5, by: -32, fx: 10, rx: -9, fl: 0.4 }],
      [60, { hx: 4, hy: -28, ln: 4, ax: 21, ay: -38, a: 1.45, g: 0.3, bx: -10, by: -33, fx: 14, rx: -11, fl: 1 }, "s"], [64, { hx: 2, ln: -1, ax: 14, ay: -54, a: 0.15, g: 0.32, bx: -10, by: -30, fx: 13, rx: -10, fl: 0.8 }, "o"], [76, { hx: -2, ln: -6, ax: 0, ay: -58, a: -1.25, g: 0.3, bx: 10, by: -44, fx: 9, rx: -9, fl: 0.3 }],
      [80, { hx: 6, hy: -27, ln: 8, ax: 24, ay: -36, a: 1.5, g: 0.3, bx: -11, by: -34, fx: 17, rx: -14, fl: 1.2 }, "s"], [85, { hx: 7, hy: -24, ln: 11, ax: 21, ay: -26, a: 2, g: 0.3, bx: -13, by: -36, fx: 17, rx: -14, fl: 1 }, "o"], [91, { hx: 6, hy: -25, ln: 9, ax: 19, ay: -27, a: 1.9, g: 0.32, bx: -11, by: -33, fx: 16, rx: -13, fl: 0.6 }], [106, {}]],
    slam: [[0, {}], [18, { ln: -1, ax: 9, ay: -58, g: 0.5 }], [34, { hx: -1, hy: -31, ln: -2, ax: 8, ay: -66, a: -0.02, g: 0.5, bx: -11, by: -38, fl: 0.15, nd: -0.25 }], [37, { hx: -1, hy: -31, ln: -2, ax: 8, ay: -67, a: -0.02, g: 0.5, bx: -11, by: -39, fl: 0.1, nd: -0.3 }],
      [40, { hx: 1, hy: -24, ln: 5, ax: 13, ay: -35, g: 35 / 78, bx: -13, by: -30, fx: 9, rx: -10, fl: 1.2, nd: 0.4 }, "s"], [52, { hx: 1, hy: -24.6, ln: 4, ax: 13, ay: -35, g: 35 / 78, bx: -12, by: -28, fx: 9, rx: -10, fl: 0.7, nd: 0.35 }], [60, { hy: -28, ln: 1, ax: 12, ay: -39, g: 0.5, fx: 6, rx: -6 }]],
    grab: [[0, { hx: 2, ln: 4, ax: 19, ay: -36, a: 1.5, g: 0.35, fx: 10, rx: -8, bx: 10, by: -37 }], [10, { hx: 1, hy: -28, ln: 2, ax: 12, ay: -44, a: 1.2, g: 0.35, fx: 10, rx: -8, bx: 7, by: -38 }], [20, { hx: -3, hy: -28, ln: -5, ax: -2, ay: -59, a: 0.2, g: 0.35, fx: 9, rx: -9, bx: 3, by: -45, fl: 0.1 }], [25, { hx: -4, hy: -26, ln: -9, ax: -13, ay: -50, a: -1.2, g: 0.35, fx: 9, rx: -10, bx: 5, by: -36, fl: -0.4 }, "s"], [32, { hx: -4, hy: -26, ln: -8, ax: -12, ay: -45, a: -1.35, g: 0.35, fx: 9, rx: -10, bx: 6, by: -33, fl: -0.1 }], [48, {}]],
    butt: [[0, {}], [12, { ln: -3, ax: 1, ay: -38, a: -1.2, g: 0.5, fx: 6, rx: -7 }], [24, { hx: -4, hy: -28, ln: -5, ax: -8, ay: -36, a: -1.5, g: 0.55, bx: 10, by: -36, fx: 7, rx: -10 }], [28, { hx: 5, hy: -27, ln: 7, ax: 22, ay: -35, a: -1.56, g: 0.6, bx: -11, by: -33, fx: 16, rx: -12, fl: 1 }, "s"], [34, { hx: 5, hy: -27, ln: 6, ax: 22, ay: -35, a: -1.55, g: 0.6, bx: -10, by: -32, fx: 16, rx: -12, fl: 0.8 }], [43, { hx: 3, ln: 3, ax: 17, ay: -37, a: -1.1, g: 0.56, fx: 11, rx: -8, fl: 0.5 }], [58, {}]],
    hurt: [[0, recoil], [6, { ...recoil, hx: -4, hy: -26, ln: -10, ax: 7, ay: -34, a: -0.65, bx: -17, by: -42, fl: -0.5, nd: -0.5 }, "o"], [17, { hx: -1, hy: -24, ln: 4, ax: 13, ay: -33, a: 0.12, g: 33 / 78, bx: -6, by: -23, fx: 7, rx: -9, fl: 0.7, nd: 0.5 }], [30, { hx: 0, hy: -25, ln: 5, ax: 13, ay: -34, a: 0.08, g: 34 / 78, bx: -4, by: -22, fx: 7, rx: -9, fl: 0.25, nd: 0.45 }]],
    die: [[0, recoil], [8, { ...recoil, hx: -4, hy: -26, ln: -9, bx: -16, by: -41, fl: -0.5, nd: -0.5 }, "o"], [20, { hy: -28, ln: 3, ax: 12, ay: -36, g: 36 / 78, fl: 0.5, nd: 0.2 }], [25, { hy: -27, ln: 8, ax: 14, ay: -34, a: 0.1, g: 34 / 78, bx: -3, by: -34, fx: 7, rx: -7, fl: 0.7 }, "o"], [33, { hy: -27, ln: 2, ax: 12, ay: -35, g: 35 / 78, fx: 7, rx: -7 }],
      [37, { hy: -26, ln: -7, ax: 9, ay: -36, a: -0.12, g: 36 / 78, bx: -14, by: -36, fx: 8, rx: -8, fl: -0.2, nd: -0.3 }, "o"], [45, { hy: -26, ln: 0, ax: 12, ay: -34, g: 34 / 78, fx: 8, rx: -8 }], [49, { hy: -25, ln: 9, ax: 14, ay: -32, a: 0.12, g: 32 / 78, bx: -2, by: -30, fx: 8, rx: -8, fl: 0.7, nd: 0.3 }, "o"], [57, { hy: -25, ln: 3, ax: 12, ay: -32, g: 32 / 78, fx: 8, rx: -8, nd: 0.3 }],
      [61, { hy: -24, ln: -6, ax: 9, ay: -33, a: -0.15, g: 33 / 78, bx: -13, by: -32, fx: 9, rx: -9, fl: -0.2, nd: -0.2 }, "o"], [66, { hy: -23, ln: 0, ax: 13, ay: -29, sp: 0, bx: -9, by: -24, fx: 9, rx: -9, nd: 0.2 }], [73, { hy: -22, ln: 8, ax: 14, ay: -25, sp: 0, bx: -2, by: -24, fx: 9, rx: -10, fl: 0.6, nd: 0.4 }, "o"], [80, { hy: -21, ln: 5, ax: 14, ay: -22, sp: 0, bx: -6, by: -20, fx: 9, rx: -11, nd: 0.4, bare: 1 }],
      [94, low, "s"], [100, { ...low, hy: -15, ln: 5 }, "o"], [118, { ...low, hy: -13, ln: 12, ax: 24, ay: -9, nd: 0.6 }], [146, { ...low, hy: -12, ln: 15, ax: 27, ay: -1.5, nd: 0.8 }]]
  };
})();
const CAE_LOOP = { idle: 72, walk: 24, run: 24, empty: 72 };   // how long each of these takes to come round (walk and run count the ground he covers, not the time)
const CAE_STRIDE = { walk: [20, 0.6, 4, -29.4], run: [26, 0.4, 9, -27.6] };   // length of a step · how much of it the foot is down · how high it is lifted · the hip
const poseMix = (a, b, u) => { const o = {}; for (const k in b) o[k] = k === "sp" || k === "bare" ? b[k] : a[k] + (b[k] - a[k]) * u; return o; };
function poseAt(K, base, t) {   // the pose of a move at a moment: between the two keys on either side of it
  let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++;
  const a = Object.assign({}, base, K[i][1]), n = K[i + 1]; if (!n) return a;
  const u = Math.max(0, (t - K[i][0]) / (n[0] - K[i][0])), o = poseMix(a, Object.assign({}, base, n[1]), n[2] === "s" ? u * u : n[2] === "o" ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u));
  o.sp = a.sp; o.bare = a.bare; return o;
}
function caeFoot(u, S, D, h) { u -= Math.floor(u); if (u < D) return [S * (0.5 - u / D), 0]; const v = (u - D) / (1 - D); return [S * (v * v * (3 - 2 * v) - 0.5), -h * Math.sin(v * Math.PI)]; }   // on the ground it goes back exactly as fast as he goes forward
function caePar(pose, t) {
  const L = CAE_LOOP[pose];
  if (L) {
    const w = t / L * Math.PI * 2, s = Math.sin(w), o = Object.assign({}, CAE_P0, { ph: w });
    if (pose === "walk" || pose === "run") {
      const run = pose === "run", [S, D, h, hy] = CAE_STRIDE[pose], F = caeFoot(t / L, S, D, h), B = caeFoot(t / L + 0.5, S, D, h);
      Object.assign(o, { hy: hy + Math.cos(w * 2) * (run ? 1.2 : 0.5), fx: F[0] + 1, fy: F[1], rx: B[0] - 1, ry: B[1], ph: w });
      return Object.assign(o, run ? { ln: 6, nd: 0.1, ax: 9 + s * 1.5, ay: -31 - Math.cos(w * 2), a: 1.36, g: 0.42, bx: -6 - s * 9, by: -33, fl: 1.1 } : { ln: 1, ax: 12 + s * 0.6, ay: -42 + Math.cos(w * 2) * 0.4, a: 0.05, g: 0.5, bx: -9 - s * 3, by: -27, fl: 0.75 });
    }
    Object.assign(o, { hy: -30 + s * 0.35, ln: s * 0.35, ay: -40 + s * 0.8, by: -27 + s * 0.6, fl: 0.55 + Math.sin(w - 0.9) * 0.08 }); o.g = -o.ay / CAE_SP;
    return pose === "empty" ? Object.assign(o, { sp: 0, ax: 14, ay: -37 + s * 0.8 }) : o;
  }
  const o = poseAt(CAE_K[pose] || CAE_K.lunge, CAE_P0, t); o.ph = t * 0.17;
  if (pose === "hurt" && t > 30) { const s = Math.sin((t - 30) / 48 * Math.PI * 2); o.ln += s * 0.9; o.hy += s * 0.5; o.by += s; }   // he hangs on his spear and gets his breath
  return o;
}
const CAE_R = { r: ["#26070b", "#4d0f15", "#7a191e", "#9c272a", "#bb4038"], b: ["#261a13", "#4b3726", "#74583a", "#a58350", "#dcc08a"], s: ["#4a423d", "#8a7f77", "#b8aea4"], w: ["#2e221b", "#5a4636", "#7d644c"] };
function caeLimb(c, a, b, l, bend, w, cols) {   // two bones from a to b; gives back the joint and the end
  let dx = b[0] - a[0], dy = b[1] - a[1]; const d0 = Math.hypot(dx, dy) || 1, d = Math.min(d0, 2 * l - 0.2); dx /= d0; dy /= d0;
  const h = Math.sqrt(Math.max(0, l * l - d * d / 4)) * bend, e = [a[0] + dx * d, a[1] + dy * d], j = [a[0] + dx * d / 2 - dy * h, a[1] + dy * d / 2 + dx * h];
  lcBone(c, a[0], a[1], j[0], j[1], w, w * 0.82, cols); lcBone(c, j[0], j[1], e[0], e[1], w * 0.85, w * 0.62, cols);
  return [j, e];
}
function caeSpearDraw(c, hx, hy, a, g = 0.4) {   // the hand holds it at g of its length; a = 0 is straight up, positive leans forward
  const L = CAE_SP, B = CAE_R.b, W = CAE_R.w;
  c.save(); c.translate(hx, hy); c.rotate(a); c.translate(0, L * g);   // now the butt is at 0 and the tip at -L
  lcLine(c, [0, -4, 0, -L + 14], W[0], 2.3); lcLine(c, [0, -4, 0, -L + 14], W[1], 1.6); lcLine(c, [-0.4, -4, -0.4, -L + 14], W[2], 0.6);
  lcPoly(c, [0, 0, -1.5, -4, 1.5, -4], B[3]); lcPoly(c, [-1.6, -3.8, 1.6, -3.8, 1.2, -5.6, -1.2, -5.6], B[2]); lcLine(c, [-1.8, -5.6, 1.8, -5.6], B[4], 0.8);   // the spike at the end
  for (const [y, w] of [[-60, 1.7], [-62, 1.4], [-64, 1.8]]) lcLine(c, [-w, y, w, y], B[3], 1);
  lcLine(c, [-2.6, -66, 2.6, -66], B[4], 1); lcLine(c, [0, -66, 0, -68.5], B[2], 2);
  lcPoly(c, [-1.2, -67, -3, -70, 0, -L - 1, 3, -70, 1.2, -67], B[1]); lcPoly(c, [-0.8, -67.4, -2.4, -70, 0, -L - 0.4, 0, -67.4], "#cdbca6"); lcPoly(c, [0, -67.4, 0, -L - 0.4, 2.3, -70, 0.8, -67.4], B[2]); lcLine(c, [0, -67, 0, -L + 2], "#f0e4d0", 0.5);
  c.restore();
}
function caeCape(c, S, o) {   // from the shoulders to the ground and away behind him, torn along the whole hem
  const R4 = CAE_R.r, n = 11, fl = o.fl, len = -S[1] - 3, hem = [], wv = (i, k) => Math.sin(o.ph - i * 0.55 + k) * (0.6 + Math.abs(fl) * 1.2) * (0.3 + i / n);
  for (let i = 0; i <= n; i++) {   // the hem from front (0) to back (n)
    const u = i / n, out = fl * (3 + 33 * Math.pow(u, 1.5)), x = S[0] + 7 - u * 17 - out - (S[0] - o.hx) * 0.5 * (1 - u), y = S[1] + len * (1 - Math.abs(fl) * 0.3 * u * u) - Math.max(0, fl - 0.5) * u * 13;
    hem.push([x + wv(i, 0) * 0.6, Math.min(-0.5, y + wv(i, 1.3))]);
  }
  const top = u => [S[0] + 7.5 - u * 17, S[1] - 1 + u * 1.5], sheet = (from, to, col, tear, sh) => {   // a piece of it with teeth along the hem
    const P = [...top(from / n), ...top(to / n)];
    for (let i = to; i >= from; i--) {
      const [x, y] = hem[i], [x2, y2] = hem[Math.max(from, i - 1)], t = tear * (0.5 + (i * 7 % 5) / 3), bx = x - S[0], by = y - S[1], d = Math.hypot(bx, by) || 1;
      P.push(x, Math.min(-0.2, y + sh)); if (i > from) P.push((x + x2) / 2 - bx / d * t, (y + y2) / 2 - by / d * t + sh);
    }
    lcPoly(c, P, col);
  };
  sheet(0, n, R4[0], 6, 0); sheet(0, 6, R4[1], 9, -1.5); sheet(3, n, R4[1], 7, -1); sheet(5, n, R4[2], 9, -2);
  for (const [i, k, w, col] of [[1, 0.9, 1.6, R4[2]], [3, 0.82, 1.2, R4[2]], [5, 0.9, 1.6, R4[3]], [6, 0.7, 1.1, R4[1]], [7, 0.93, 1.9, R4[3]], [8, 0.75, 1, R4[1]], [9, 0.95, 1.8, R4[3]], [10, 0.86, 1.2, R4[4]], [n, 0.93, 1.2, R4[3]]]) {   // the folds
    const [x0, y0] = top(i / n), [x, y] = hem[i], mx = (x0 + x) / 2 + fl * 3.4 * (i / n), my = (y0 + y) / 2 + 2;
    lcPoly(c, [x0 - w * 0.4, y0, mx - w * 0.6, my, x0 + (x - x0) * k, y0 + (y - y0) * k, mx + w * 0.6, my, x0 + w * 0.4, y0], col);
  }
}
function caePaint(c, o) {
  const B = CAE_R.b, K = CAE_R.s, R4 = CAE_R.r, H = [o.hx, o.hy], S = [o.hx + o.ln, o.hy - 20.5 + Math.abs(o.ln) * 0.22], dx = S[0] - H[0], at = (x, k) => [H[0] + x + dx * k, H[1] + (S[1] - H[1]) * k];   // k: 0 the belt, 1 the shoulders
  c.save(); c.beginPath(); c.rect(-110, -150, 230, 150.6); c.clip();
  caeCape(c, S, o);
  // the arm on the side of the cape
  const off = caeLimb(c, [S[0] - 6.4, S[1] + 2.6], [o.bx, o.by], 11.2, 1, 2.1, K); lcBone(c, off[0][0], off[0][1], off[1][0], off[1][1], 2, 1.7, [K[0], K[0], K[1]]);
  { const [x, y] = off[1]; lcDot(c, x, y + 0.6, 2.1, K[1]); for (let i = -1; i < 2; i++) lcLine(c, [x + i * 1.2, y + 1, x + i * 1.1 + 0.3, y + 3.6 - Math.abs(i) * 0.6], i ? K[1] : K[2], 1); }
  // the legs: bare thigh, a round plate at the knee, a bronze greave, a sandal
  const leg = (sx, fx, fy, near) => {
    const cols = near ? K : [K[0], "#6a6058", K[1]], M = near ? B : [B[0], B[1], B[2]].concat([B[2], B[3]]), h = [H[0] + sx, H[1] + 3], an = [fx, fy - 3], [k, e] = caeLimb(c, h, an, Math.max(12.35, Math.hypot(an[0] - h[0], an[1] - h[1]) / 2 + 0.1), -1, 2.9, cols), q = [e[0] - k[0], e[1] - k[1]], l = Math.hypot(q[0], q[1]) || 1, nx = -q[1] / l, ny = q[0] / l;
    const pt = (u, w) => [k[0] + q[0] * u + nx * w, k[1] + q[1] * u + ny * w];
    lcPoly(c, [...pt(-0.05, 2.7), ...pt(0.4, 3), ...pt(1.02, 1.7), ...pt(1.02, -1.7), ...pt(0.4, -2.8), ...pt(-0.05, -2.7)], M[1]); lcPoly(c, [...pt(0, 0.4), ...pt(0.4, 0.7), ...pt(1, 0.3), ...pt(1, -1.4), ...pt(0.4, -2.3), ...pt(0, -2.1)], M[2]);
    lcLine(c, [...pt(0.1, -0.7), ...pt(0.94, -0.5)], M[4] || M[3], 0.8); lcLine(c, [...pt(0.28, 2.3), ...pt(0.36, -2.3)], M[3], 0.6); lcLine(c, [...pt(0.98, 1.9), ...pt(0.98, -1.9)], M[3], 0.9);
    lcDot(c, k[0], k[1], 3.3, M[0]); lcDot(c, k[0], k[1], 2.8, M[2]); lcDot(c, k[0] + 0.2, k[1] - 0.3, 1.8, M[3]); lcDot(c, k[0] + 0.3, k[1] - 0.4, 0.8, M[4] || M[3]);
    c.save(); c.translate(e[0], e[1] + 3); c.rotate(fy < -1 ? Math.min(0.6, -fy * 0.05) * (fx < H[0] ? 1 : -0.6) : 0);   // the foot hangs when it is in the air
    lcPoly(c, [-2.6, -3, 1.6, -3.2, 3.4, -1.8, 6, -1.2, 6.2, 0.4, -3, 0.4], M[0]); lcPoly(c, [-2, -2.8, 1.4, -3, 3, -1.6, 0, -1.2, -2.2, -1.2], M[2]); lcLine(c, [2.6, -1, 5.6, -0.7], cols[2], 1.1); lcLine(c, [0.8, -2.6, 1.6, -0.4], M[3], 0.6); c.restore();
  };
  leg(-2.6, o.rx, o.ry, 0); leg(2.6, o.fx, o.fy, 1);
  // the tunic, and over it the long straps of bronze: each hangs from the belt and swings on its own
  const sw = -o.fl * 2.4 + dx * -0.12, drop = Math.min(12.4, -H[1] - 1), wav = i => Math.sin(o.ph * 1 + i * 1.1) * 0.35;
  lcPoly(c, [...at(-6.4, 0.06), ...at(6.4, 0.06), H[0] + 8 + sw * 0.6, H[1] + drop * 0.78, H[0] + 3 + sw, H[1] + drop * 0.88, H[0] - 2 + sw, H[1] + drop * 0.76, H[0] - 8.4 + sw, H[1] + drop * 0.86], R4[0]);
  lcPoly(c, [...at(-3, 0.05), ...at(5, 0.05), H[0] + 6 + sw * 0.6, H[1] + drop * 0.7, H[0] + 1 + sw, H[1] + drop * 0.76, H[0] - 3 + sw, H[1] + drop * 0.68], R4[1]);
  for (const [i, l] of [[-3, 0.84], [3, 0.84], [-2, 0.98], [2, 0.94], [-1, 0.9], [1, 0.9], [0, 1]]) {
    const x0 = H[0] + i * 1.95, y0 = H[1] - 0.4 + Math.abs(i) * -0.1, x1 = H[0] + i * 2.75 + sw * (0.75 - i * 0.05) + wav(i), y1 = H[1] + drop * l;
    lcBone(c, x0, y0, x1, y1, 0.9, 1.25, [B[0], i % 2 ? B[1] : B[2], i % 2 ? B[2] : B[3]]); lcDot(c, x1, y1, 1.6, B[1]); lcDot(c, x1, y1, 1.15, B[3]); lcDot(c, x1, y1 - 0.2, 0.5, B[4]);
    for (const u of [0.3, 0.55, 0.78]) lcDot(c, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 0.42, B[4]);
  }
  // the cuirass, worked into the shape of a man
  lcPoly(c, [...at(-7, 0.95), ...at(7, 0.95), ...at(7.2, 0.62), ...at(5.6, 0.3), ...at(6.2, 0), ...at(0, -0.09), ...at(-6.2, 0), ...at(-5.6, 0.3), ...at(-7.2, 0.62)], B[1]);
  lcPoly(c, [...at(-5, 0.9), ...at(-0.5, 0.88), ...at(-0.5, 0.6), ...at(-3.4, 0.54), ...at(-6, 0.66)], B[2]); lcPoly(c, [...at(0.5, 0.88), ...at(5.6, 0.9), ...at(6.4, 0.66), ...at(3.6, 0.54), ...at(0.5, 0.6)], B[2]);
  lcPoly(c, [...at(1.4, 0.86), ...at(5, 0.86), ...at(5.4, 0.72), ...at(2, 0.68)], B[3]); lcPoly(c, [...at(-4.4, 0.84), ...at(-1.6, 0.84), ...at(-1.8, 0.72), ...at(-4.6, 0.72)], B[3]);
  for (const k of [0.46, 0.32, 0.19]) for (const s of [-1, 1]) { lcPoly(c, [...at(s * 0.5, k + 0.05), ...at(s * 3.3, k + 0.04), ...at(s * 3, k - 0.06), ...at(s * 0.5, k - 0.06)], B[2]); lcLine(c, [...at(s * 0.8, k + 0.035), ...at(s * 2.8, k + 0.03)], B[3], 0.7); }
  lcLine(c, [...at(0, 0.86), ...at(0, 0.08)], B[0], 0.8); lcLine(c, [...at(-6, 0.56), ...at(-2.4, 0.5), ...at(0, 0.55), ...at(2.4, 0.5), ...at(6, 0.56)], B[0], 0.8); for (const k of [0.7, 0.4, 0.26]) lcDot(c, ...at(0, k), 0.75, B[4]);
  lcLine(c, [...at(-6.4, 0.03), ...at(-3, -0.03), ...at(0, -0.08), ...at(3, -0.03), ...at(6.4, 0.03)], B[3], 1.5); lcLine(c, [...at(-6, 0.05), ...at(0, -0.06), ...at(6, 0.05)], B[4], 0.6);
  // neck and head: a small gaunt face, all in shadow under the brow
  c.save(); c.translate(S[0] + o.ln * 0.1, S[1] - 0.5); c.rotate(o.nd * 0.55 + o.ln * 0.012);
  lcPoly(c, [-2.8, 1.4, -1.5, -4.2, 1.7, -4.2, 2.9, 1.4], K[0]); lcLine(c, [0.9, -3.6, 1.5, 0.6], K[1], 0.8); lcLine(c, [-1, -3, -0.6, 0.4], "#6a6058", 0.7);
  lcPoly(c, [-2.3, -8.6, -1.2, -10.2, 1.4, -10.2, 2.7, -8.4, 2.6, -5.4, 1.4, -3, -0.4, -3, -2, -5.2], "#3a322e"); lcPoly(c, [-2.3, -8.4, -1.1, -10.2, 1.4, -10.2, 2.7, -8.2, 2.7, -6.9, 1.5, -6.6, 0.9, -5.2, 0.2, -6.6, -1.8, -6.6], K[2]); lcLine(c, [-1.6, -7, 0, -6.8], K[0], 0.7); lcLine(c, [1.2, -6.8, 2.5, -7], K[0], 0.7); lcLine(c, [2, -5.2, 1.2, -3.6], K[1], 0.7);
  if (!o.bare) {   // two sprays of gold leaves, from the temples up past the crown of his head
    lcLine(c, [-2.6, -7.4, -1.4, -8.6, 1.6, -8.6, 2.9, -7.4], B[3], 0.7);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const u = i / 5, x = 0.2 + s * (2.5 + Math.sin(u * 2.5 + 0.3) * 1.5), y = -5.9 - u * 3.5;
      for (const [k, col] of [[0, B[2]], [1, i % 2 ? B[4] : B[3]]]) { c.save(); c.translate(x, y); c.rotate(s * ((k ? 0.7 : 1.35) - u * 0.45)); c.fillStyle = col; c.beginPath(); c.ellipse(0, -1, 0.55, 1.25, 0, 0, 7); c.fill(); c.restore(); }
    }
  }
  c.restore();
  // the plates on the shoulder of the spear arm, then the cape gathered across his chest under the round clasp
  const sh = [S[0] + 6.6, S[1] + 2.4], arm = caeLimb(c, sh, [o.ax, o.ay], Math.max(11.4, Math.hypot(o.ax - sh[0], o.ay - sh[1]) / 2 + 0.1), 1, 2.4, K);
  { const [k, e] = arm, d = Math.atan2(k[1] - sh[1], k[0] - sh[0]); c.save(); c.translate(sh[0], sh[1]); c.rotate(d - Math.PI / 2); for (const x of [-2, 0, 2]) { lcBone(c, x * 0.8, -1, x * 1.15, 6.4 - Math.abs(x) * 0.4, 1.1, 1.2, [B[0], x ? B[2] : B[1], B[3]]); lcDot(c, x * 1.15, 6.4 - Math.abs(x) * 0.4, 0.6, B[4]); } c.restore(); lcBone(c, k[0] + (e[0] - k[0]) * 0.35, k[1] + (e[1] - k[1]) * 0.35, k[0] + (e[0] - k[0]) * 0.8, k[1] + (e[1] - k[1]) * 0.8, 2.3, 1.9, [B[0], B[1], B[2]]); }
  lcPoly(c, [S[0] + 9, S[1] + 3.4, S[0] + 7.6, S[1] - 0.8, S[0] + 3, S[1] - 2.2, S[0] - 3, S[1] - 2.8, S[0] - 8, S[1] - 1, S[0] - 11, S[1] + 4, ...at(-9.6 - o.fl * 2, 0.5), ...at(-5.4, 0.62), ...at(-0.6, 0.82), ...at(4, 0.86), ...at(8, 0.78)], R4[2]);
  lcPoly(c, [S[0] - 11, S[1] + 4, ...at(-9.6 - o.fl * 2, 0.5), ...at(-5.4, 0.62), ...at(-8, 0.8)], R4[1]);
  for (const [k, col] of [[0, R4[3]], [1, R4[1]], [2, R4[3]], [3, R4[4]]]) lcLine(c, [S[0] + 3.4, S[1] + 1.4 + k * 0.5, S[0] - 3, S[1] - 1 + k * 1.7, S[0] - 9 - k * 0.2, S[1] + 1.4 + k * 2.1], col, k % 2 ? 0.7 : 1); lcLine(c, [S[0] + 4, S[1] + 0.8, S[0] + 8.4, S[1] + 2.6], R4[3], 1);
  lcDot(c, S[0] + 3.6, S[1] + 1.4, 2.7, B[0]); lcDot(c, S[0] + 3.6, S[1] + 1.4, 2.3, B[3]); lcDot(c, S[0] + 3.6, S[1] + 1.4, 1.3, B[1]); lcDot(c, S[0] + 3.4, S[1] + 1.1, 0.8, B[4]);
  // the spear, and the fist closed on it
  const h = arm[1]; if (o.sp) caeSpearDraw(c, h[0], h[1], o.a, o.g);
  lcDot(c, h[0], h[1], 2.3, K[0]); lcDot(c, h[0] + 0.1, h[1] - 0.1, 1.9, K[1]); for (let i = 0; i < 3; i++) lcLine(c, [h[0] - 1.2, h[1] - 1.3 + i * 1.2, h[0] + 1.5, h[1] - 1.1 + i * 1.2], K[2], 0.7);
  c.restore();
}
const CAE_AX = 95, CAE_AY = 132, CAE_LOOK = { hi: 1.16, lo: 0.7, out: [18, 9, 10], white: "rgba(255,240,220,0.8)" };
const caeArt = (key, o) => mkSprite(key, 200, 136, CAE_AX, CAE_AY, c => { caePaint(c, o); return [0, 0]; }, CAE_LOOK);
const caeFr = (pose, t) => { const L = CAE_LOOP[pose], n = pose === "idle" || pose === "empty" ? 4 : 2; t = Math.max(0, t); if (L) t = (t % L + L) % L; else { const K = CAE_K[pose]; t = pose === "hurt" ? (t > 30 ? 30 + (t - 30) % 48 : t) : Math.min(t, K[K.length - 1][0]); } return Math.floor(t / n) * n; };
const caeSpr = (pose, t) => { t = caeFr(pose, t); return caeArt("CAE" + pose + t, caePar(pose, t)); };
function caePut(s, x, y, f, al) { X.save(); if (al < 1) X.globalAlpha *= al; X.translate(x | 0, y | 0); X.scale(f, 1); blit(X, s, -CAE_AX, -CAE_AY, 0); X.restore(); }
const caeDrawAt = (x, y, f, pose, t, al = 1) => caePut(caeSpr(pose, t), x, y, f, al);
// One move flows into the next: for a few steps after a change he is painted between where he was and where he is going. Used by the Angel too (supereasy.js).
function poseFlow(A, pose, t, par, n) {   // A: what is remembered of him. Returns the pose to paint, or null when the move's own picture will do
  if (A.pose !== pose || t < A.t - 6 && !A.loop) { A.from = tm - A.at > 12 ? null : A.o; A.t0 = tm; A.pose = pose; }
  A.t = t; A.at = tm; let o = par; const u = A.from ? (tm - A.t0 + 1) / n : 1;
  if (u < 1) o = poseMix(A.from, par, u * u * (3 - 2 * u)); else A.from = null;
  A.o = o; return u < 1 ? o : null;
}

// ---------- the lantern ----------
function caeLoad() {   // called when a trial is loaded
  CAE.lan = null; CAE.sp = null; CAE.dead = []; CAE.wave = null; CAE.rush = 0;
  if (typeof seOn === "function" && seOn()) return;
  if (mode !== "descent" || daily || ci !== 0 || caeFound() || !CAE_LANT.includes(lv) || lv !== caeLv()) return;
  CAE.lan = { x: Math.round(LW * (0.38 + R() * 0.3)), y: G - 74, vy: 0, st: "hang", t: 0 };
}
function caeHitLantern(reach) {   // a blow of the player's: reaching up and out
  const l = CAE.lan; if (!l || l.st !== "hang") return;
  const dx = (l.x - p.x) * p.f;
  if (dx > -14 && dx < reach + 14 && Math.abs((p.y - 26) - l.y) < 34) {
    l.st = "fall"; l.vy = 0; burst(l.x, l.y, 8, "#ff4a3a"); caeSfx("smash", "pot"); caeSfx("hit", false, false);
  }
}
function caeSummon(x, quiet) {   // he arrives out of the red light
  const e = sp("brute", x, 0, 0), mh = Math.round(792 * (mode === "bossrush" ? 1 : CAE_RUN_HP) * (DIFFS[diff]?.bossHp || 1));
  Object.assign(e, {
    boss: 1, bi: 18, cae: 1, form: 1, ab: [], ai: 0, ct: 0, a: "#d8b45a", c: "#8e1a22", w: 30, h: 60, sp: 2.3 * (DIFFS[diff]?.bossSpeed || 1), r: 60,
    dm: (22 + ci * 2) * (DIFFS[diff]?.dmgIn || 1), hp: mh, mh, stagger: 0, bossName: "Julius Caesar", bossTeam: "", skin: 0, arrivalAt: tm,
    mv: 0, mi: 0, mt: 0, rec: 60, ent: 70, al: 0, f: -1, am: "idle", af: 0, aw: 0, nAtk: 0, nosp: 0, ghost: 1, poise: 1e9, mpoise: 1e9
  });
  CAE.sp = null;
  gate = 0; qm = qm || 0;
  if (!quiet) { sh = Math.max(sh, 6); caeSfx("roar"); }
  return e;
}
const CAE_RUN_HP = 0.75, CAE_SPEAR_BACK = 0.05;   // health in a regular run (Boss Rush keeps it all) · what his own spear costs him
function caeSpearHome(e, s) {   // a perfectly parried spear strikes its owner: damage, the ordinary stagger, then back to his hand
  const d = Math.round(e.mh * CAE_SPEAR_BACK);
  e.hp = Math.max(0, e.hp - d); e.flash = 8; e.hurtT = 8; sh = Math.max(sh, 7); hitstop = Math.max(hitstop, 5); caeSfx("hit", true, false);
  burst(s.x, s.y, 14, "#ffe9a0"); fx.push({ x: e.x, y: e.y - 70, vx: 0, vy: -0.8, l: 40, c: "#ffd86a", t: "-" + d });
  if (e.hp <= 0) { CAE.sp = null; kill(e); return; }
  e.mv = 0; e.mi = 0; e.mt = 0; e.tw = 0; e.cmb = []; e.wu = 0; e.rec = 30; e.ghost = 0; e.al = 1;
  staggerBoss(e, caeDm(e, 1.7));
  s.mode = "off"; s.ot = 0; s.vx = -Math.sign(s.vx || 1) * 3.5; s.vy = -6;   // it springs off him
}
function caeTick() {
  CAE.tk++;
  const l = CAE.lan;
  if (l) {
    l.t++;
    if (l.st === "fall") {
      l.vy += 0.42; l.y += l.vy;
      if (l.y >= G - 9) {   // it shatters on the floor
        l.st = "gone"; l.t = 0; sh = Math.max(sh, 5); caeSfx("smash", "stone");
        burst(l.x, G - 8, 22, "#ff4a3a"); burst(l.x, G - 8, 12, "#e0bc62"); decals && mark && mark(l.x, "scorch", 12);
        sSet(caeKey("found"), "1"); CAE.sum = { x: l.x, t: 0 };
      }
    } else if (l.st === "gone" && CAE.sum) {
      const s = CAE.sum; s.t++;
      if (s.t % 8 === 0) fx.push({ x: s.x + (R() - 0.5) * 30, y: G - 6, vx: 0, vy: -1.2 - R(), l: 36, c: "#d02a2a", t: 0 });
      if (s.t === 70) { caeSummon(s.x); CAE.sum = null; CAE.lan = null; }
    }
  }
  const e = en.find(o => o.cae && !o.dead);
  // the spear, whenever it is out of his hand
  const s = CAE.sp;
  if (s && !e) CAE.sp = null;
  else if (s) {
    s.t++;
    const hx = e.x + e.f * 12, hy = e.y - 34;
    if (s.mode === "fly") {
      const under = lift(s.x);
      s.x += s.vx; s.y += s.vy + lift(s.x + s.vx) - under;   // straight over the hills (see the shots in src/engine.js)
      if (s.y >= G - 2) { s.y = G - 2; s.mode = "ret"; burst(s.x, G - 2, 8, "#e8d8b8", "chip"); }
      if (s.t % 2 === 0) fx.push({ x: s.x - s.vx * 2, y: s.y, vx: 0, vy: 0, l: 8, c: "#e0bc62", t: 0 });
      if (p.hp > 0 && Math.abs(s.x - p.x) < 13 && Math.abs(s.y - (p.y - 24)) < 22 && !(p.inv > 0 && p.inv < 900 && p.roll > 0)) {
        const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
        const perf = parried && p.pAge < (PERFECT[diff] || 5);   // the engine's own perfect-parry window, read before hurt() spends it
        hurt(caeDm(e, 1.7), Math.sign(s.vx) || 1, { nost: 1, np: 0 });
        if (perf) { s.mode = "back"; s.t = 0; fx.push({ x: s.x, y: s.y - 10, vx: 0, vy: -0.7, l: 40, c: "#fff6cc", t: "DEFLECTED!" }); burst(s.x, s.y, 10, "#fff6cc"); }
        else if (parried) {   // it is turned aside: no harm to him, and it goes home
          s.mode = "ret"; s.vx = 0; fx.push({ x: s.x, y: s.y - 10, vx: 0, vy: -0.7, l: 40, c: "#ffd86a", t: "DEFLECTED!" }); burst(s.x, s.y, 8, "#ffe9a0");
        } else if (p.hp < hp0 && p.hp > 0) {   // it pierces
          s.mode = "pin"; s.vx = s.vy = 0; caeBleed(e); sh = Math.max(sh, 6);
          e.cmb = []; e.mv = "pierce"; e.mi = 0; e.mt = 0;
        }
      }
      if (s.mode === "fly" && (s.x < 6 || s.x > LW - 6 || s.t > 140)) { s.mode = "ret"; }
    } else if (s.mode === "back") {   // deflected: it flies at him
      const dx = e.x - s.x, dy = e.y - 34 - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 12);
      s.x += dx / d * v; s.y += dy / d * v; s.vx = dx / d * 12; s.vy = dy / d * 12;
      if (d < 14) caeSpearHome(e, s);
    } else if (s.mode === "off") {
      s.x += s.vx; s.y += s.vy; s.vy += 0.6;
      if (++s.ot >= 14) s.mode = "ret";
    } else if (s.mode === "pin") {
      if (e.mv !== "pierce") s.mode = "ret";
    }
    if (s.mode === "ret") {   // called back to his hand
      const dx = hx - s.x, dy = hy - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 13);
      s.x += dx / d * v; s.y += dy / d * v; s.vx = dx / d * 13; s.vy = dy / d * 13;
      if (d < 16) { CAE.sp = null; e.nosp = 0; e.catchT = 16; caeSfx("hit", true, false); burst(hx, hy, 6, "#e0bc62"); }
    }
  }
  if (CAE.wave) { CAE.wave.t++; if (CAE.wave.t > 40) CAE.wave = null; }
  CAE.dead = CAE.dead.filter(d => ++d.t < 320);
}
function caeBleed(e) {
  if (!(p.bld > 0)) say("You are bleeding!");
  p.bld = 120; p.bldD = Math.max(1, Math.round(caeDm(e, 0.05)));
}

// ---------- his fighting ----------
function caeStrike(e, inRange, mult, o) {   // one blow: hurt() with the rules of the engine; a parried blow staggers him
  if (p.hp <= 0 || !inRange) return 0;
  const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(caeDm(e, mult), Math.sign(p.x - e.x) || e.f, Object.assign({ nost: 1 }, o));
  if (parried) {
    e.mv = 0; e.cmb = []; e.wu = 0; e.rec = 50; e.mi = 0;
    staggerBoss(e, caeDm(e, mult)); say("Parried!");
    return 0;
  }
  return p.hp < hp0 ? 1 : 0;
}
const caeReach = (e, r, dy = 56) => { const dx = (p.x - e.x) * e.f; return dx > -12 && dx < r && Math.abs(p.y - e.y) < dy; };
function caeCancel(e) { e.mv = 0; e.mi = 0; e.mt = 0; e.wu = 0; e.am = "hurt"; if (CAE.sp && CAE.sp.mode === "pin") CAE.sp.mode = "ret"; }
function caeGoMove(e, name) { e.mv = name; e.mi = 0; e.mt = 0; e.nAtk++; }

function caeRabble(e) {   // the other foes in the hall hate him; he does not seek them, and he cuts down any that come close
  for (const o of en) {
    if (o === e || o.dead || o.boss) continue;
    const d = Math.abs(o.x - e.x);
    if (d < 190 && d > 26) o.x += Math.sign(e.x - o.x) * Math.min(1.6, (o.sp || 1.2) * 0.8);
    if (d <= 46 && (o.ct = (o.ct || 0)) <= 0) { o.ct = 50; e.hp -= Math.max(1, o.dm * 0.25); fx.push({ x: e.x, y: e.y - 56, vx: 0, vy: -0.6, l: 20, c: "#cfc6b8", t: "-" + Math.max(1, Math.round(o.dm * 0.25)) }); }
    if (o.ct > 0) o.ct--;
    if (d < 62 && (e.slayCd = e.slayCd || 0) <= 0 && !e.mv) { e.slayCd = 26; e.poke = 10; e.f = Math.sign(o.x - e.x) || e.f; }
    if (e.poke === 5 && d < 70) { o.dead = 1; burst(o.x, o.y - 14, 12, "#9a8a7a"); caeSfx("hit", true, false); }
  }
  if (e.slayCd > 0) e.slayCd--;
  if (e.poke > 0) e.poke--;
}
function caeThrow(e, aimAt) {
  const sx = e.x + e.f * 14, sy = e.y - 44, tx = p.x, ty = p.y - 24 - (lift(p.x) - lift(sx)), d = Math.max(60, Math.hypot(tx - sx, ty - sy)), v = 12;
  CAE.sp = { x: sx, y: sy, vx: (tx - sx) / d * v, vy: (ty - sy) / d * v, mode: "fly", t: 0 };
  if (Math.sign(CAE.sp.vx) !== e.f) { CAE.sp.vx = e.f * v; CAE.sp.vy = 0; }
  e.nosp = 1; caeSfx("swing"); sh = Math.max(sh, 2);
}
function caeBlinkTo(e) {   // anywhere in the hall, well away from the player
  const side = R() < 0.5 ? -1 : 1; let x = p.x + side * (150 + R() * 120);
  if (x < 70 || x > LW - 70) x = p.x - side * (150 + R() * 120);
  e.x = Math.max(60, Math.min(LW - 60, x)); if (Math.abs(e.x - p.x) < 110) e.x = Math.max(60, Math.min(LW - 60, p.x + (p.x > LW / 2 ? -1 : 1) * 160));
  e.f = Math.sign(p.x - e.x) || e.f; burst(e.x, e.y - 30, 10, "#e0bc62"); caeSfx("land");
}
function caeMove(e, dx) {
  e.mt++;
  const m = e.mv, f = e.f;
  if (m === "throw") {   // 0 raise · 1 draw back · 2 release · 3 wait for the spear and take it
    const w = e.tw || 10;
    if (e.mi === 0) { e.am = "throw"; e.af = 0; if (e.mt === 1 && !e.tw) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); } if (e.mt >= w) { e.mi = 1; e.mt = 0; } }
    else if (e.mi === 1) { e.am = "throw"; e.af = 1; if (!e.tw) e.f = Math.sign(dx) || e.f; if (e.mt >= w) { e.mi = 2; e.mt = 0; caeThrow(e); } }
    else if (e.mi === 2) { e.am = "throw"; e.af = 2; if (e.mt >= 8) { e.mi = 3; e.mt = 0; } }
    else { e.am = e.nosp ? "empty" : "catch"; e.af = 0; if (!e.nosp && !(e.catchT > 0)) { e.mv = 0; e.tw = 0; e.rec = 22; e.mi = 0; } }
    return;
  }
  if (m === "blink") {   // he vanishes and is somewhere else: out of reach, and where he wants to be
    e.am = "empty"; e.af = 0; e.nosp = 0;
    if (e.mi === 0) { e.al = Math.max(0, 1 - e.mt / 9); e.ghost = 1; if (e.mt === 1) { caeSfx("telegraph"); burst(e.x, e.y - 30, 8, "#e0bc62"); } if (e.mt >= 10) { e.mi = 1; e.mt = 0; caeBlinkTo(e); } }
    else { e.al = Math.min(1, e.mt / 9); e.ghost = 1; e.am = "idle"; e.af = 0; if (e.mt >= 10) { e.ghost = 0; e.al = 1; e.mv = 0; e.mi = 0; e.rec = 8; e.rp = 6 + R() * 10; } }
    return;
  }
  if (m === "butt") {   // the player has stayed too close: the butt of the spear drives him back
    if (e.mi === 0) { e.am = "butt"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); fx.push({ x: e.x, y: e.y - 76, vx: 0, vy: -0.5, l: 36, c: "#ffd86a", t: "!" }); } if (e.mt >= 24) { e.mi = 1; e.mt = 0; e.wu = 0; } return; }
    e.am = "butt"; e.af = 1;
    if (e.mt === 3) {
      caeSfx("land"); burst(e.x + f * 50, e.y - 30, 6, "#e0bc62");
      if (caeReach(e, 68) && caeStrike(e, 1, 0.4, { np: 0 })) { p.vx = f * 10; p.vy = -3.2; p.hs = 14; p.atk = 0; p.roll = 0; sh = Math.max(sh, 5); }
      if (!e.mv) return;
    }
    if (e.mt >= 18) { e.mv = 0; e.rec = 26; e.mi = 0; }
    return;
  }
  if (m === "pierce") {   // the spear is in him: he is there, takes it, and throws him behind
    const s = CAE.sp;
    if (!s) { e.mv = 0; e.rec = 30; return; }
    p.hs = Math.max(p.hs, 2); p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.parry = 0; p.x = s.x; p.y = Math.min(G, s.y + 24);
    if (e.mi === 0) {   // the blink to the spear
      e.am = "empty"; e.al = Math.max(0, 1 - e.mt / 8);
      if (e.mt >= 8) { e.x = s.x - Math.sign(s.x - e.x || e.f) * 20; e.f = Math.sign(s.x - e.x) || e.f; e.al = 1; e.mi = 1; e.mt = 0; burst(e.x, e.y - 30, 10, "#e0bc62"); caeSfx("land"); }
    } else if (e.mi === 1) { e.am = "grab"; e.af = 0; if (e.mt >= 10) { e.mi = 2; e.mt = 0; } }
    else if (e.mi === 2) { e.am = "grab"; e.af = 1; if (e.mt >= 10) { e.mi = 3; e.mt = 0; } }
    else {
      e.am = "grab"; e.af = 2; CAE.sp = null; e.nosp = 0;
      p.vx = -e.f * 8.5; p.vy = -9; p.hs = 16; p.y = Math.min(p.y, G - 2); p.grab = null;
      sh = Math.max(sh, 8); caeSfx("land"); burst(p.x, p.y - 20, 10, "#b01828");
      e.mv = 0; e.rec = 36; e.mi = 0;
    }
    return;
  }
  if (m === "lunge") {   // 0 the slow draw back · 1 the thrust · 2 the kick that frees the spear
    if (e.mi === 0) { e.am = "lunge"; e.af = e.mt < 18 ? 0 : 1; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); } if (e.mt >= 32) { e.mi = 1; e.mt = 0; e.wu = 0; } }
    else if (e.mi === 1) {
      e.am = "lunge"; e.af = 2 + (e.mt > 5 ? 1 : 0); if (e.mt < 7) e.x += f * 7.5;
      if (e.mt === 4) {
        caeSfx("hit", true, false); burst(e.x + f * 70, e.y - 28, 5, "#e0bc62");
        if (caeReach(e, 82)) { if (caeStrike(e, 1, 1.5)) { caeBleed(e); e.mi = 2; e.mt = 0; return; } }
        if (!e.mv) return;   // parried
      }
      if (e.mt >= 14) { e.mv = 0; e.rec = 28; e.mi = 0; }
    } else {
      e.am = "kick"; e.af = e.mt < 6 ? 0 : e.mt < 16 ? 1 : 2;
      p.hs = Math.max(p.hs, 2); p.vx = 0; p.vy = 0; p.x = e.x + f * 52; p.y = G - 14;
      if (e.mt === 8) { p.vx = f * 10; p.vy = -4.5; p.hs = 14; p.y = G - 4; sh = Math.max(sh, 6); caeSfx("land"); burst(p.x, p.y - 20, 8, "#b01828"); }
      if (e.mt >= 17) { e.mv = 0; e.rec = 32; e.mi = 0; }
    }
    return;
  }
  if (m === "slash") {   // a slightly slow raise, then three strokes with a little delay before each
    if (e.mi === 0) { e.am = "slash"; e.af = 0; e.wu = 1; if (e.mt === 1) { e.f = Math.sign(dx) || e.f; caeSfx("telegraph"); } if (e.mt >= 26) { e.mi = 1; e.mt = 0; e.wu = 0; e.sn = 0; } }
    else {
      const k = e.sn || 0;   // 0..2: the stroke
      if (e.mt < 11) { e.am = "slash"; e.af = k === 0 ? 0 : k === 1 ? 1 : 2; if (e.mt === 1) e.f = Math.sign(dx) || e.f; e.wu = e.mt > 6 ? 1 : 0; }
      else {
        e.wu = 0; e.am = "slash"; e.af = k + 1;
        if (e.mt === 12) e.x += f * 9;
        if (e.mt === 14) {
          caeSfx("swing"); burst(e.x + f * 48, e.y - 30, 5, "#e0bc62");
          if (caeReach(e, 70) && (caeStrike(e, 1, 0.75), !e.mv)) return;
        }
        if (e.mt >= 20) { e.sn = k + 1; e.mt = 0; if (e.sn >= 3) { e.mv = 0; e.rec = 30; e.mi = 0; } }
      }
    }
    return;
  }
  if (m === "quake") {   // the butt of the spear into the ground: nothing to dodge, the player is thrown up; then the throw
    if (e.mi === 0) { e.am = "slam"; e.af = e.mt < 16 ? 0 : 1; e.wu = 1; if (e.mt === 1) { caeSfx("telegraph"); fx.push({ x: e.x, y: e.y - 70, vx: 0, vy: -0.5, l: 40, c: "#ffd86a", t: "!" }); } if (e.mt >= 38) { e.mi = 1; e.mt = 0; e.wu = 0; } }
    else if (e.mi === 1) {
      e.am = "slam"; e.af = e.mt < 12 ? 2 : 3;
      if (e.mt === 3) {
        sh = 16; hitstop = Math.max(hitstop, 4); caeSfx("land"); burst(e.x + f * 10, G - 4, 24, "#8a7a64"); CAE.wave = { x: e.x, t: 0 };
        if (p.hp > 0 && Math.abs(p.x - e.x) < 380 && p.y >= G - 30) {
          p.roll = 0; p.atk = 0; p.parry = 0; p.grab = null; p.vy = -11.5; p.vx = Math.sign(p.x - e.x) * 1.5; p.hs = 30; p.y = G - 2;
          fx.push({ x: p.x, y: p.y - 40, vx: 0, vy: -0.8, l: 40, c: "#fff", t: "THROWN!" });
        }
      }
      if (e.mt >= 22) { e.mv = "throw"; e.mi = 0; e.mt = 0; e.tw = 8; e.f = Math.sign(p.x - e.x) || e.f; }
    }
    return;
  }
  e.mv = 0;
}
function stepCae(e, dx, ad) {
  e.al = e.al == null ? 1 : e.al; e.f = e.f || -1;
  if (e.catchT > 0) e.catchT--;
  if (e.ent > 0) {   // out of the red light
    e.ent--; e.ghost = 1; e.al = 1 - e.ent / 70; e.am = "idle"; e.af = (tm / 9 | 0) % 6; e.f = Math.sign(dx) || e.f;
    if (e.ent === 0) { e.ghost = 0; e.al = 1; burst(e.x, e.y - 30, 18, "#d02a2a"); sh = Math.max(sh, 8); caeSfx("land"); }
    return;
  }
  e.ghost = 0; e.y = G; e.wu = e.mv ? e.wu : 0;
  caeRabble(e);
  if (e.mv) { caeMove(e, dx); return; }
  e.f = Math.sign(dx) || e.f;
  if (e.nosp) { e.am = "empty"; e.af = (tm / 9 | 0) % 6; return; }          // his spear is away and he waits for it
  if (e.catchT > 0) { e.am = "catch"; e.af = e.catchT > 10 ? 0 : e.catchT > 5 ? 1 : 2; return; }
  if (e.poke > 0) { e.am = "lunge"; e.af = e.poke > 5 ? 2 : 3; return; }
  if (e.rec > 0) { e.rec--; e.am = "idle"; e.af = (tm / 9 | 0) % 6; return; }
  const d = Math.abs(dx), away = -(Math.sign(dx) || 1);
  e.roamT = (e.roamT || 0) + 1;
  if (d < 76) e.close = (e.close || 0) + 1; else e.close = Math.max(0, (e.close || 0) - 2);
  if (!e.closeMax) e.closeMax = 120 + (R() * 120 | 0);   // two to four seconds too close
  if (e.close >= e.closeMax) { e.close = 0; e.closeMax = 0; e.roamT = 0; caeGoMove(e, "butt"); return; }
  if (e.nAtk > 0 && e.nAtk % 4 === 0 && !e.didSp) { e.didSp = 1; caeGoMove(e, "quake"); return; }
  const wallBehind = (away < 0 && e.x < 80) || (away > 0 && e.x > LW - 80);
  if (e.rp == null) e.rp = 40 + R() * 50;
  if (e.roamT > e.rp) {   // time to act: close, a stroke; at a distance, the spear
    e.rp = 40 + R() * 60; e.roamT = 0; e.didSp = 0;
    if (d < 115) caeGoMove(e, R() < 0.5 ? "lunge" : "slash"); else { caeGoMove(e, "throw"); e.tw = 0; }
    return;
  }
  if ((d < 100 && R() < 0.012) || (wallBehind && d < 150 && R() < 0.08)) { e.mv = "blink"; e.mi = 0; e.mt = 0; return; }   // he does not stay to be struck
  const v = e.sp * (e.chill > 0 ? 0.6 : 1);
  if (d < 150 && !wallBehind) { e.x += away * v * 0.95; e.am = "walk"; e.af = (tm / 6 | 0) % 6; }   // backs away, always watching
  else if (d > 250) { e.x += Math.sign(dx) * v * 1.7; e.am = "run"; e.af = (tm / 4 | 0) % 6; }
  else { e.x += Math.sin(tm / 45 + e.bi) * 0.5; e.am = "idle"; e.af = (tm / 9 | 0) % 6; }
  e.x = Math.max(24, Math.min(LW - 24, e.x));
}

// ---------- drawing ----------
// What he is doing and how far he is in it, read from the move itself: the picture of the blow is the picture of the step that hurts.
function caeClock(e, A) {
  const t = e.mt || 0, mi = e.mi || 0;
  switch (e.mv) {
    case "throw": { const w = e.tw || 10; return mi === 0 ? ["throw", t / w * 8] : mi === 1 ? ["throw", 8 + t / w * 12] : mi === 2 ? ["throw", 20 + t] : e.nosp ? (t < 18 ? ["throw", 28 + t] : ["empty", tm]) : ["catch", 16 - (e.catchT || 0)]; }
    case "blink": return mi === 0 ? ["blink", t] : ["idle", tm];
    case "butt": return ["butt", mi === 0 ? t : t < 3 ? 24 + t * 4 / 3 : 25 + t];
    case "pierce": return mi === 0 ? ["empty", tm] : ["grab", mi === 1 ? t : 10 + t * 1.5];
    case "lunge": return mi === 2 ? ["kick", t] : ["lunge", mi === 0 ? t : 32 + t];
    case "slash": return ["slash", mi === 0 ? t : 26 + (e.sn || 0) * 20 + t];
    case "quake": return ["slam", mi === 0 ? Math.min(37, t) : 37 + t];
  }
  if (e.nosp) return ["empty", tm];
  if (e.catchT > 0) return ["catch", 16 - e.catchT];
  if (e.poke > 0) return ["lunge", 32 + (10 - e.poke) * 0.8];
  const K = CAE_K[A.pose];   // a blow is over when his body has come to rest, not when its last step is counted
  if (e.rec > 0 && K && !/hurt|blink|catch/.test(A.pose) && A.t < K[K.length - 1][0]) return [A.pose, A.t + A.dt];
  if (e.am === "run") return ["run", A.w];
  return Math.abs(A.v) > 0.14 ? ["walk", A.w] : ["idle", tm];
}
function caeFigure(e) {   // his picture for this frame
  const A = e.cdr || (e.cdr = { x: e.x, tm, w: 0, v: 0, dt: 0 });
  if (A.tm === tm && A.s) return A.s;
  A.dt = Math.max(0, tm - A.tm); const d = e.x - A.x; A.x = e.x; A.tm = tm;
  if (A.dt && Math.abs(d) < 12) {   // his legs are driven by the ground he covers, forwards or backwards
    A.v = d / A.dt; const q = CAE_STRIDE[A.pose] || CAE_STRIDE.walk; A.w = ((A.w + d * e.f * 24 * q[1] / q[0]) % 24 + 24) % 24;
  }
  const hurt = e.stagger > 0 || e.st > 0; if (!hurt) A.h = 0; else if (!A.h) A.h = tm;
  const [pose, t] = hurt ? ["hurt", tm - A.h] : caeClock(e, A);
  A.loop = !!CAE_LOOP[pose];
  const mix = poseFlow(A, pose, t, caePar(pose, A.loop ? t : caeFr(pose, t)), hurt ? 3 : 8);
  if (mix) { if (A.mix !== tm >> 1 || !SC.CAEmix) { A.mix = tm >> 1; delete SC.CAEmix; caeArt("CAEmix", mix); } A.s = SC.CAEmix; } else A.s = caeSpr(pose, t);
  return A.s;
}
let CAE_TODO = null;
function caeWarm() {   // his pictures are painted ahead, one at a time, while the lantern hangs and while he walks, so that no blow waits for its picture
  if (tm % 3 || !CAE.lan && !CAE.sum && !en.some(o => o.cae)) return;
  if (!CAE_TODO) { CAE_TODO = []; for (const k of ["idle", "walk", "run", "throw", "empty", "catch", "lunge", "slash", "slam", "kick", "blink", "grab", "butt", "hurt", "die"]) { const L = CAE_LOOP[k], K = CAE_K[k], n = L || K[K.length - 1][0] + 1; for (let t = 0; t < n; t += 2) if (caeFr(k, t) === t) CAE_TODO.push([k, t]); } }
  const q = CAE_TODO.find(([k, t]) => !SC["CAE" + k + t]); if (q) caeSpr(q[0], q[1]);
}
function caeDraw(e) {
  if (e.dead) return;
  const al = e.al == null ? 1 : e.al, hurt = e.stagger > 0 || e.st > 0;
  if (e.wu > 0 && !hurt) { X.save(); X.globalAlpha = 0.6; X.strokeStyle = "#ff7048"; X.setLineDash([4, 3]); X.lineWidth = 1.5; X.beginPath(); X.ellipse(e.x, G - 3, 26, 4, 0, 0, 7); X.stroke(); X.restore(); }
  X.save(); X.globalAlpha = 0.28 * al; X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, 18, 4, 0, 0, 7); X.fill(); X.restore();
  if (e.ent > 0) {   // the red light he steps out of
    X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(e.x, e.y - 30, 4, e.x, e.y - 30, 60); g.addColorStop(0, "rgba(255,70,50," + (0.55 * (e.ent / 70)) + ")"); g.addColorStop(1, "rgba(120,10,20,0)"); X.fillStyle = g; X.fillRect(e.x - 64, e.y - 96, 128, 110); X.restore();
  }
  const s = caeFigure(e), x = e.x - (e.mv === "slash" && e.mi === 1 && (e.mt === 12 || e.mt === 13) ? e.f * (14 - e.mt) * 3 : 0);   // the step into a stroke is taken over three pictures, and done when it lands
  caePut(s, x, e.y, e.f, al * (e.flash > 0 && (tm >> 1) & 1 ? 0.8 : 1));
  if (e.hurtT > 0) { X.save(); X.globalAlpha = 0.35 * e.hurtT / 8; X.globalCompositeOperation = "lighter"; caePut(s, x, e.y, e.f, 1); X.restore(); }
}
function caeSpearAt(x, y, a, g) {   // the spear out of his hand: a as in his poses, held at g
  const s = mkSprite("CAEspear", 14, 90, 7, 84, c => { caeSpearDraw(c, 0, 0, 0, 0); return [0, 0]; }, CAE_LOOK);
  X.save(); X.translate(x, y); X.rotate(a); X.translate(0, CAE_SP * g); blit(X, s, -7, -84, 0); X.restore();
}
function caeDrawWorld() {   // the lantern, the spear in the air, the quake, the fallen
  caeWarm();
  const l = CAE.lan;
  if (l && l.st !== "gone") {
    const sw = l.st === "hang" ? Math.sin(tm / 40 + l.x) * 3 : 0, x = l.x + sw;
    if (l.st === "hang") { X.strokeStyle = "#3a2018"; X.lineWidth = 1; X.beginPath(); X.moveTo(l.x, -4); X.lineTo(x, l.y - 12); X.stroke(); }
    X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(x, l.y, 2, x, l.y, 46); g.addColorStop(0, "rgba(255,60,40,0.45)"); g.addColorStop(1, "rgba(255,40,20,0)"); X.fillStyle = g; X.fillRect(x - 50, l.y - 50, 100, 100); X.restore();
    rc(X, CAE_C.gold, x - 5, l.y - 12, 10, 2.5); rc(X, CAE_C.gold, x - 5, l.y + 9, 10, 2.5);
    X.fillStyle = CAE_C.red; X.beginPath(); X.ellipse(x, l.y - 1, 8, 10, 0, 0, 7); X.fill();
    X.fillStyle = CAE_C.lred; X.beginPath(); X.ellipse(x - 2, l.y - 3, 3.4, 6, 0, 0, 7); X.fill();
    X.fillStyle = "#ffd070"; X.fillRect(x - 1, l.y - 4, 2, 6); for (const dy of [-6, 2]) rc(X, CAE_C.dred, x - 7, l.y + dy, 14, 0.8);
    rc(X, CAE_C.gold, x - 0.5, l.y + 11, 1, 6);
  }
  if (CAE.sum) {   // the red circle that opens where it broke
    const s = CAE.sum, q = Math.min(1, s.t / 70);
    X.save(); X.globalAlpha = 0.7 * q; X.strokeStyle = "#d02a2a"; X.lineWidth = 1.5; X.beginPath(); X.ellipse(s.x, G - 2, 10 + q * 40, 3 + q * 8, 0, 0, 7); X.stroke(); X.globalAlpha = 0.4 * q; X.beginPath(); X.ellipse(s.x, G - 2, 4 + q * 22, 2 + q * 5, 0, 0, 7); X.stroke(); X.restore();
  }
  const s = CAE.sp;
  if (s) {
    const a = Math.atan2(s.vy, s.vx || (s.mode === "pin" ? 1 : 0.001)), ang = s.mode === "pin" ? (en.find(o => o.cae)?.f > 0 ? 1.1 : -1.1) : a;
    caeSpearAt(s.x, s.y, ang + Math.PI / 2, 0.55);
  }
  const w = CAE.wave;
  if (w) {   // the ground answers him
    const q = w.t / 40; X.save(); X.globalAlpha = 0.7 * (1 - q); X.strokeStyle = "#e8d8b0"; X.lineWidth = 2;
    for (const k of [0, 0.18]) { const r = Math.max(0, q - k) * 380; X.beginPath(); X.ellipse(w.x, G - 2, r, r * 0.06 + 1, 0, 0, 7); X.stroke(); }
    X.restore();
  }
  drawCaeDead();
}
function caeDeath(e) {   // no spoils: the lore of him, and nothing more
  e.dead = 1; CAE.sp = null; p.grab = null;
  CAE.dead.push({ x: e.x, y: e.y, f: e.f, t: 0 });
  sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 6); burst(e.x, e.y - 30, 28, "#c9a060"); caeSfx("roar");
  loreUnlock(u => u.cae); skGrant("caesar");
  if (mode !== "bossrush") sSet(caeKey("down"), "1");
}

// ---------- Boss Rush ----------
function caeRushBtn() {
  if (!caeFound()) return "";
  const b = typeof rushBest === "function" ? rushBest(18) : 0;
  return `<button data-ri="18" style="grid-column:1/-1">19. Julius Caesar · Secret<br><small>${b ? "Best " + fmtTime(b) : "No time yet"}</small></button>`;
}
function caeRush() {
  mode = "bossrush"; bossRushIdx = 18; rushT = 0; p.w = SWD; p.s = null;
  load(5, 1, 1); en = []; qm = 0; portals = []; goal = null; cerPend = null;
  p.hp = p.mhp; CAE.lan = null;
  const e = caeSummon(LW - 160, 1); e.ent = 40;
  say("Boss Rush 19 / 19");
}
