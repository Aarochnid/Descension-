// ===== Super Easy: the Angel comes down =====
// A difficulty of its own. Dante is replaced by the Angel: he cannot be hurt, kills what he touches in one blow, flies, and has two skills,
// Wave Slash and Flash of Light. Everything of it lives here; the other files only ask seOn() in a few places and hand over.
// Hooks: engine.js (hurt, stepP, load), render.js (dPa, kit HUD, gate, world and screen layers), story.js (taleOn, tellBefore), finale.js (tellEnd),
// loadout.js (openSkillModal, drawKitHud), lucifer.js (dsLuc, lucFx), sprites.js (ws).

function seOn() { return diff === "supereasy"; }
function sePlain(s) { return String(s || "").replace(/\s*·\s*Phase [IV]+/g, ""); }   // a guardian's phases are never named (every mode)

DIFFS.supereasy = {
  n: "Super Easy",
  d: "The Angel comes down · cannot be hurt · flies · one blow kills",
  dmgIn: 0, dmgOut: 99, coinM: 1, keepStored: 1, grabEase: 1,
  enemyHp: 0.5, enemySpeed: 0.8, enemyPoise: 0.5, bossHp: 1, bossHpArg: 1, bossSpeed: 0.8, attackCooldown: 1.6, parryStagger: 1
};
if (!DIFF_ORDER.includes("supereasy")) DIFF_ORDER.unshift("supereasy");

const SE_SWORD = { ...SWD, k: "angelsword", rk: "angelsword", n: "Sword of Light", d: 999, r: 70, cd: 12, c: "#ffb347", hr: 1 };
const SE = { fly: 0, fast: 0, glide: 0, hold: 0, dh: 0, atk: 0, atkHit: 0, pose: "idle", pf: 0, fl: 0, flCd: 0, wvCd: 0, wv: 0, gOpen: 0, prevW: null, ash: [], waves: [], t: 0, lk: 1.45, end: 0, ch: 0, hd: null, cuts: [], A: {} };
const SE_LK = 1.45;   // how much bigger Lucifer is drawn

// ---------- the setup that load() calls ----------
function seSync() {
  if (seOn()) {
    if (p.w !== SE_SWORD) { SE.prevW = p.w; p.w = SE_SWORD; }
    p.hp = p.mhp; p.vx = 0; p.vy = 0; p.y = G - 40; p.x = Math.min(p.x, 60);
    Object.assign(SE, { fly: 0, fast: 0, glide: 0, hold: 0, dh: 0, atk: 0, fl: 0, flCd: 0, wvCd: 0, wv: 0, gOpen: 0, ash: [], waves: [], end: 0, ch: 0, hd: null, cuts: [], A: {} });
  } else if (p.w === SE_SWORD) p.w = SE.prevW || SWD;
}

// ---------- the Angel drawn ----------
// After Aaron's picture: a white pointed hood with nothing in it, a thin gold halo with a cross through it, four wings that burn at their edges, a white robe with a red cross,
// a red mantle, torn red and white tails instead of feet, and a long burning sword. A pose is a set of numbers and a move a list of key poses in time, as for Caesar (caesar.js).
const SEC = { cream: "#ffe6bd", wing: "#f0c896", mid: "#c29a80", mauve: "#8f6a62", dark: "#6b4744", robe: "#efe6da", shade: "#b9aa9f", deep: "#85766f", red: "#b3202a", dred: "#6d1118", bred: "#d8402c", brown: "#2c1214", void: "#090508", gold: "#e0ab55", dgold: "#94652c", fl0: "#a3260f", fl1: "#ee5a1c", fl2: "#ffb048", fl3: "#fff3c8", steel: "#a9a3a2", dsteel: "#5d5658" };
const seTongue = (c, x, y, a, h, w, col) => {   // a tongue of flame that bends over at its tip
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, b = Math.sin(x * 1.3 + y + h) * h * 0.22;
  lcPoly(c, [x + nx * w, y + ny * w, x + dx * h * 0.55 + nx * (w * 0.6 + b * 0.5), y + dy * h * 0.55 + ny * (w * 0.6 + b * 0.5), x + dx * h + nx * b, y + dy * h + ny * b, x + dx * h * 0.45 - nx * w * 0.7, y + dy * h * 0.45 - ny * w * 0.7, x - nx * w, y - ny * w], col);
};
function seWing(c, s, low, w, ph) {   // one wing: an arm of two bones, the feathers hanging from it, fire along every edge. w: -1 folded down .. 1 raised
  const V = a => [s * Math.cos(a), -Math.sin(a)], R0 = low ? [s * 4.5, -41] : [s * 3, -45], a1 = (low ? 0.2 : 0.5) + w * (low ? 0.45 : 0.5), a2 = (low ? -1.08 : 1.06) + w * (low ? 0.6 : 0.72), l1 = low ? 17 : 13, l2 = low ? 25 : 19;
  const u1 = V(a1), P1 = [R0[0] + u1[0] * l1, R0[1] + u1[1] * l1], u2 = V(a2), P2 = [P1[0] + u2[0] * l2, P1[1] + u2[1] * l2], n = 12, F = [];
  const Q = t => { const k = 1 - t; return [k * k * R0[0] + 2 * k * t * (P1[0] * 1.25 - (R0[0] + P2[0]) * 0.125) + t * t * P2[0], k * k * R0[1] + 2 * k * t * (P1[1] * 1.25 - (R0[1] + P2[1]) * 0.125) + t * t * P2[1]]; };
  for (let i = 0; i <= n; i++) {   // from the shoulder to the tip: where each feather grows, which way it lies, how long it is
    const t = i / n, b = Q(t * 0.93), root = low ? -1.62 : -0.75, a = root + (a2 - root) * Math.pow(t, low ? 1.1 : 0.85) + w * 0.25 * (1 - t) - (low ? 0.22 : 0.3) * Math.sin(t * Math.PI);
    F.push([b, V(a), (low ? 9 : 7.5) + Math.sin(Math.min(1, t * 1.15) * Math.PI) * (low ? 7 : 6) + (i % 2) * 1.6 - t * 2.5]);
  }
  const leaf = (q, L, wd, col, k0 = 0) => { const [b, d] = q, nx = -d[1], ny = d[0], x = b[0] + d[0] * k0, y = b[1] + d[1] * k0; lcPoly(c, [x + nx * wd, y + ny * wd, x + d[0] * L * 0.6 + nx * wd, y + d[1] * L * 0.6 + ny * wd, x + d[0] * L, y + d[1] * L, x + d[0] * L * 0.6 - nx * wd * 0.8, y + d[1] * L * 0.6 - ny * wd * 0.8, x - nx * wd, y - ny * wd], col); };
  const fk = i => Math.sin(ph * 3 + i * 2.1 + (low ? 1 : 0)) * 0.5 + Math.sin(ph * 5 + i * 3.7) * 0.5;   // the flicker: comes round with ph
  F.forEach((q, i) => { const k = q[2] + 4 + fk(i) * 1.8; seTongue(c, q[0][0] + q[1][0] * q[2] * 0.45, q[0][1] + q[1][1] * q[2] * 0.45, Math.atan2(q[1][1], q[1][0]) - s * 0.15, k * 0.62, 2, i % 3 ? SEC.fl1 : SEC.fl0); });
  for (let i = 1; i < 11; i++) { const t = i / 10.5, b = Q(t), up = Math.atan2(b[1] - Q(t - 0.05)[1], b[0] - Q(t - 0.05)[0]) - s * 1.05; seTongue(c, b[0], b[1], up, 3.4 + t * 2.6 + fk(i + 5) * 1.7, 1.5, i % 2 ? SEC.fl1 : SEC.fl0); }
  F.forEach((q, i) => leaf(q, q[2] + 0.9, 1.9, SEC.fl2)); F.forEach((q, i) => leaf(q, q[2], 1.7, i % 2 ? SEC.wing : SEC.cream));
  F.forEach((q, i) => { if (i < n - 1) leaf(q, q[2] * 0.72, 1.6, i % 2 ? SEC.mauve : SEC.mid); }); F.forEach((q, i) => { if (i < n - 2) leaf(q, q[2] * 0.42, 1.5, i % 2 ? SEC.mid : SEC.mauve); });
  const E = []; for (let i = 0; i <= 10; i++) E.push(...Q(i / 10)); lcLine(c, E, SEC.fl2, 2.6); lcLine(c, E, SEC.cream, 1.7);
}
function seSwordDraw(c, hx, hy, a, ph, len = 34) {   // the hand at (hx, hy); a = 0 is straight up, positive leans forward
  c.save(); c.translate(hx, hy); c.rotate(a);   // now the blade goes up from the hand
  for (let i = 0; i < 11; i++) { const y = -5 - i * (len - 4) / 11, s = i % 2 ? 1 : -1, f = Math.sin(ph * 3 + i * 2.4) + Math.sin(ph * 4 + i * 1.3); seTongue(c, s * 1.4, y, -Math.PI / 2 + s * (0.75 - a * 0.12), 5.4 + f * 1.3 - i * 0.1, 1.6, i % 3 ? SEC.fl1 : SEC.fl0); }
  lcPoly(c, [-2.2, -3, -2.3, -len + 5, 0, -len - 1.5, 2.3, -len + 5, 2.2, -3], SEC.fl2); lcPoly(c, [-1.6, -3, -1.7, -len + 5, 0, -len, 1.7, -len + 5, 1.6, -3], SEC.fl3);
  lcPoly(c, [-0.8, -3, -0.7, -len + 9, 0, -len + 5, 0.7, -len + 9, 0.8, -3], SEC.bred); lcLine(c, [0, -4, 0, -len + 9], SEC.red, 0.5);
  lcLine(c, [0, -3, 0, 3], SEC.dgold, 1.5); lcDot(c, 0, 3.6, 1.1, SEC.gold); lcLine(c, [-5, -2.6, 5, -2.6], SEC.dgold, 2.2); lcLine(c, [-5, -2.9, 5, -2.9], SEC.gold, 1.2); for (const s of [-1, 1]) lcDot(c, s * 5, -2.7, 1.2, SEC.gold);
  c.restore();
}
function seTail(c, x, y, L, fl, ph, i, w, cols) {   // a torn strip of cloth: hangs from (x, y), streams back by fl, waves with ph
  const m = 8, A = [], B = [], N = [], wv = t => Math.sin(ph - t * 3.2 + i * 1.3) * (0.7 + Math.abs(fl)) * 1.5 * t;
  for (let k = 0; k <= m; k++) { const t = k / m; N.push([x - fl * L * 0.62 * Math.pow(t, 1.4) + wv(t) + x * 0.48 * t * (1 - Math.min(1, Math.abs(fl))), y + L * t * (1 - Math.min(0.5, Math.abs(fl) * 0.24) * t)]); }
  for (let k = 0; k <= m; k++) {   // as wide across its own run, whichever way it streams; ragged, and drawn out to a point
    const t = k / m, a = N[Math.max(0, k - 1)], b = N[Math.min(m, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = w * (0.8 + 0.55 * Math.sin(t * 2.6)) * (1 - Math.pow(t, 3)), g = k && k < m ? t * 0.9 : 0;
    A.push([N[k][0] + dy / d * (h + (k % 2 ? g : -g * 0.4)), N[k][1] - dx / d * h]); B.push([N[k][0] - dy / d * (h + (k % 2 ? -g * 0.3 : g)), N[k][1] + dx / d * h]);
  }
  const P = (a, b) => { const o = []; for (const q of a) o.push(q[0], q[1]); for (const q of b.slice().reverse()) o.push(q[0], q[1]); return o; };
  lcPoly(c, P(A, B), cols[0]); lcPoly(c, P(A.map((q, k) => [q[0] * 0.5 + B[k][0] * 0.5, q[1] * 0.5 + B[k][1] * 0.5]), B), cols[1]);
  if (cols[2]) lcLine(c, A.flatMap((q, k) => [q[0] * 0.3 + B[k][0] * 0.7, q[1] - 0.6]).slice(0, m * 2), cols[2], 0.7);
}
// y: how high he hangs · rot: the lean of all of him · w, w2: upper and lower wings · fl: how the cloth streams · wv: its waves · ph: the flames · hx, hy: the hand · a: the sword (0 up, positive forward) · fg: a light on him
const SE_P0 = { y: 0, rot: 0, w: 0, w2: 0, fl: 0.32, wv: 0, ph: 0, hx: 8.5, hy: -30, a: 2.5, fg: 0 };
const SE_K = {   // [step, pose, how he gets there], as CAE_K
  atk: [[0, { rot: -0.08, hx: 1, hy: -40, a: -0.9, w: 0.3 }], [4, { rot: -0.14, hx: -5, hy: -40, a: -1.7, w: 0.6, w2: 0.3, fl: 0.2 }], [7, { rot: 0.16, hx: 17, hy: -38, a: 1.5, w: -0.2, w2: -0.3, fl: 0.9 }, "s"], [10, { rot: 0.24, hx: 15, hy: -33, a: 2.3, w: -0.5, w2: -0.5, fl: 1.1 }, "o"], [16, { rot: 0.18, hx: 11, hy: -30, a: 3, w: -0.3, w2: -0.4, fl: 0.8 }], [30, {}]],
  atkv: [[0, { rot: -0.06, hx: 7, hy: -50, a: 0.1, w: 0.4 }], [4, { rot: -0.16, hx: 0, hy: -60, a: -0.8, w: 0.9, w2: 0.6, fl: 0.1, y: -2 }], [7, { rot: 0.14, hx: 16, hy: -45, a: 1.2, w: 0, w2: 0, fl: 0.7, y: -1 }, "s"], [10, { rot: 0.28, hx: 14, hy: -31, a: 2.5, w: -0.6, w2: -0.6, fl: 1.1, y: 1 }, "o"], [16, { rot: 0.18, hx: 11, hy: -29, a: 2.8, w: -0.3, w2: -0.4, fl: 0.7 }], [30, {}]],
  coil: [[0, { rot: -0.14, hx: -4, hy: -41, a: -1.6, w: 0.6, w2: 0.3 }], [10, { rot: -0.22, hx: -8, hy: -38, a: -1.9, w: 1, w2: 0.7, fl: 0.1, fg: 0.6 }]],
  wave: [[0, { rot: 0, hx: 9, hy: -50, a: 0, w: 0.5 }], [3, { rot: 0.2, hx: 18, hy: -38, a: 1.55, w: -0.3, w2: -0.3, fl: 1, fg: 1 }, "s"], [7, { rot: 0.24, hx: 15, hy: -32, a: 2.3, w: -0.5, w2: -0.5, fl: 1.1, fg: 0.4 }, "o"], [14, { rot: 0.14, hx: 11, hy: -30, a: 2.8, fl: 0.7, w: -0.2, w2: -0.3 }], [28, {}]],
  flash: [[0, { hx: 9, hy: -46, a: 0.7, w: 0.4 }], [4, { y: -3, hx: 6, hy: -60, a: 0.02, w: 1, w2: 0.9, fl: 0, fg: 2 }, "o"], [20, { y: -4, hx: 6, hy: -61, a: 0, w: 0.9, w2: 0.8, fl: 0, fg: 1 }], [40, {}]],
  still: [[0, { rot: 0.3, hx: 17, hy: -36, a: 1.7, w: -0.7, w2: -0.7, fl: 1.6 }], [6, { rot: 0.02, hx: 14, hy: -34, a: 2.05, w: -0.25, w2: -0.4, fl: 0.9 }, "o"], [24, { hx: 14, hy: -34, a: 2.05, w: -0.2, w2: -0.35, fl: 0.4 }], [70, { hx: 12, hy: -32, a: 2.2, w: -0.15, w2: -0.25, fl: 0.32 }], [80, { rot: 0.05, hx: 10, hy: -29, a: 2.9, w: 0.3, w2: 0.2, fl: 0.6 }, "s"], [100, {}]]
};
const SE_LOOP = { idle: 96, run: 32, jump: 24, fly: 32, fast: 16, dash: 16 };
function sePar(pose, t) {
  const L = SE_LOOP[pose];
  if (!L) { const o = poseAt(SE_K[pose] || SE_K.still, SE_P0, t); o.wv = t * 0.2; o.ph = t * Math.PI / 12; return o; }
  const w = t / L * Math.PI * 2, s = Math.sin(w), o = Object.assign({}, SE_P0, { wv: w, ph: w * Math.max(1, Math.round(L / 24)) });
  switch (pose) {
    case "run": return Object.assign(o, { y: s * 0.7, rot: 0.2, w: -0.35 + s * 0.12, w2: -0.4 + Math.sin(w - 0.9) * 0.12, fl: 1, hx: 5, hy: -29, a: 3.7 });
    case "jump": return Object.assign(o, { y: 0, rot: 0.06, w: 0.55 + s * 0.4, w2: 0.35 + Math.sin(w - 0.9) * 0.35, fl: 0.15, hx: 9, hy: -31, a: 2.7 });
    case "fly": return Object.assign(o, { y: s * -1.4, rot: 0.26, w: 0.1 + s * 0.85, w2: Math.sin(w - 0.9) * 0.7, fl: 0.8, hx: 7, hy: -29, a: 3.2 });
    case "fast": return Object.assign(o, { rot: 1.22, w: -0.95 + s * 0.1, w2: -0.75 + Math.sin(w - 0.8) * 0.1, fl: 0.25, hx: 7, hy: -54, a: 0.06, fg: 0.6 });
    case "dash": return Object.assign(o, { rot: 0.8, w: -0.8, w2: -0.7, fl: 0.6, hx: 12, hy: -46, a: 0.7, fg: 0.4 });
  }
  return Object.assign(o, { y: s * 1.3, w: Math.sin(w * 2) * 0.24, w2: Math.sin(w * 2 - 0.9) * 0.2, fl: 0.36 + Math.sin(w - 0.7) * 0.08, hy: -30 + s * 0.5, a: 2.5 + Math.sin(w - 0.5) * 0.04 });
}
function seAngelPaint(c, o) {
  const C = SEC, W3 = [C.shade, C.robe, C.deep], R3 = [C.dred, C.red, C.bred], K3 = [C.brown, "#46191b", null];
  c.save(); c.translate(0, -32 + o.y); c.rotate(o.rot); c.translate(0, 30);
  for (const s of [-1, 1]) { seWing(c, s, 1, o.w2, o.ph); seWing(c, s, 0, o.w, o.ph); }
  // the halo, standing behind the hood, and the cross through it
  c.strokeStyle = C.gold; c.lineWidth = 0.9; c.beginPath(); c.arc(0, -55, 4.4, 0, 7); c.stroke(); lcLine(c, [0, -64, 0, -50], C.gold, 0.9); lcLine(c, [-6.8, -55, 6.8, -55], C.gold, 0.9); for (const [x, y] of [[-3.4, -58.4], [3.4, -58.4]]) lcDot(c, x, y, 0.7, C.gold);
  // the tails of the robe, back ones first
  const f = o.fl, v = o.wv;
  seTail(c, -4.5, -35, 27, f * 1.35 + 0.25, v, 0, 2.6, R3); seTail(c, 0, -34, 32, f, v, 1, 2.8, K3); seTail(c, -2.8, -34, 30, f * 1.15 + 0.12, v, 2, 2.1, W3); seTail(c, 4.6, -35, 24, f * 0.8, v, 3, 2.1, R3);
  seTail(c, 3, -34, 26, f * 0.85, v, 4, 1.7, W3); seTail(c, -5.6, -37, 21, f * 1.5 + 0.35, v, 5, 1.8, W3); seTail(c, 1.4, -31, 27, f * 0.95, v, 6, 1.5, W3);
  // the robe under it all, the arm that hangs in the mantle, the white tabard and its cross
  lcPoly(c, [-6, -46, 6, -46, 5, -36, 5.4, -28, 0, -24, -5.6, -28, -4.6, -36], C.brown);
  const sw = -f * 2.2 + Math.sin(v) * 0.3, T = (y, x) => [x + sw * Math.max(0, (y + 36) / 17), y];
  lcPoly(c, [-3.4, -36, 3.4, -36, ...T(-19, 4.1), ...T(-15.4, 0.6), ...T(-20, -3.6)], C.dred); lcPoly(c, [-3.2, -47, 3.2, -47, 2.7, -36, ...T(-20, 2.9), ...T(-17, 0.4), ...T(-22, -2.6), -2.7, -36], C.robe);
  lcPoly(c, [-3.2, -47, -1.7, -47, -1.6, -36, ...T(-22.6, -1.5), ...T(-22, -2.6), -2.7, -36], C.shade); lcLine(c, [1.7, -34, ...T(-21, 1.9)], C.shade, 0.6);
  lcPoly(c, [-0.8, -46.6, 0.8, -46.6, 0.7, -36, ...T(-26, 0.2), -0.6, -36], C.red); lcPoly(c, [-2.7, -44.2, 2.7, -44.2, 2.6, -42.6, -2.6, -42.6], C.red);
  lcLine(c, [-3.4, -38, 3.6, -35.4], C.dgold, 1); lcLine(c, [-3.6, -35.4, 3.4, -38], "#5a3a22", 1); lcDot(c, 0, -36.7, 0.9, C.gold);
  // the sword arm: plates of grey steel out of the mantle
  const sh = [5.6, -43.6], arm = caeLimb(c, sh, [o.hx, o.hy], Math.max(8, Math.hypot(o.hx - sh[0], o.hy - sh[1]) / 2 + 0.1), 1, 1.8, [C.dsteel, C.steel, "#d6d0cc"]); lcDot(c, arm[0][0], arm[0][1], 1.6, C.steel);
  // the mantle: red over the sword arm, white over red on the other side
  lcPoly(c, [0, -48.6, 5.6, -47.4, 8, -43.6, 8.2, -38.6, 5.4, -39.8, 4, -42.8, 1.4, -46], C.red); lcPoly(c, [8, -43.6, 8.2, -38.6, 6.4, -39.4, 6, -43], C.dred); lcLine(c, [2, -47, 5.4, -45.4, 6.2, -41], C.bred, 0.7);
  lcPoly(c, [0, -48.6, -5.6, -47.4, -8.4, -43, -9.4 - f, -36, -6, -38, -3.6, -42.6, -1.4, -46], C.dred); lcPoly(c, [-1.6, -48, -5.4, -47, -8, -43, -8.6 - f * 0.6, -38.8, -5.4, -40.6, -3.4, -43.6], C.robe); lcLine(c, [-3, -46.6, -5.6, -43.6, -7.4, -40], C.shade, 0.8); lcLine(c, [-5, -46.6, -7.2, -43], C.shade, 0.6);
  // the hood, and nothing inside it
  lcPoly(c, [-4.9, -46.8, -3.6, -50.6, -1.6, -53.4, 0, -54.6, 1.6, -53.4, 3.6, -50.6, 4.9, -46.8, 2.4, -46.2, -2.4, -46.2], C.robe); lcPoly(c, [-4.9, -46.8, -3.6, -50.6, -1.6, -53.4, -0.9, -53.6, -2.4, -50, -3, -46.4], C.shade);
  lcPoly(c, [0.2, -52.2, 2.6, -48.8, 2.9, -46, -2.4, -46, -2.1, -48.8], C.void); lcPoly(c, [-3.6, -47.2, 0, -45.6, 3.8, -47.2, 4.4, -46, 0.2, -44, -4.2, -46], C.red); lcLine(c, [-3.2, -46.4, 0, -44.9, 3.4, -46.4], C.dred, 0.6);
  if (o.fg > 0) { c.globalAlpha = Math.min(0.55, o.fg * 0.3); c.fillStyle = "#fff2c0"; c.beginPath(); c.arc(o.hx, o.hy, 3 + o.fg * 2.4, 0, 7); c.fill(); c.globalAlpha = 1; }
  seSwordDraw(c, o.hx, o.hy, o.a, o.ph); lcDot(c, o.hx, o.hy, 1.9, C.dsteel); lcDot(c, o.hx + 0.2, o.hy - 0.3, 1.3, C.steel);
  c.restore();
}
const seArt = (key, o) => mkSprite(key, 160, 136, 80, 112, c => { seAngelPaint(c, o); return [0, 0]; }, { hi: 1.12, lo: 0.8, out: [52, 14, 12], white: "rgba(255,246,226,0.85)" });
const seFr = (pose, t) => { const L = SE_LOOP[pose], n = pose === "idle" ? 4 : /atk|wave/.test(pose) && t < 11 ? 1 : 2; if (L) t = (t % L + L) % L; else { const K = SE_K[pose]; t = Math.max(0, Math.min(t, K[K.length - 1][0])); } return Math.floor(t / n) * n; };
const seSpr = (pose, t) => { t = seFr(pose, t); return seArt("SE" + pose + t, sePar(pose, t)); };
function sePut(s, x, y, f, k = 1) { X.save(); X.translate(x | 0, y | 0); X.scale(f * k, k); blit(X, s, -80, -112, 0); X.restore(); }
function seDrawAt(x, y, f, pose, t, k = 1, al = 1) {   // the Angel anywhere, for the cutscenes too
  X.save(); if (al < 1) X.globalAlpha *= al; sePut(seSpr(pose, t), x, y, f, k); X.restore();
}

// the sword's icon in the slot, a blade rising to the right
function seSwordIcon(c) { c.save(); c.translate(17, 48); c.scale(1.25, 1.25); seSwordDraw(c, 0, 0, 0.78, 1, 34); c.restore(); }

// ---------- ash, light and the world layer ----------
function seAshAt(e) {
  const h = Math.max(20, e.h || 30), w = Math.max(14, (e.w || 24));
  for (let i = 0; i < 18; i++) SE.ash.push({ x: e.x + (R() - 0.5) * w, y: e.y - R() * h, vx: (R() - 0.5) * 0.8, vy: -0.3 - R() * 1.1, l: 50 + R() * 50, m: 100, s: 1 + R() * 1.6, c: R() < 0.5 ? "#ffd89a" : "#fff1d0" });
}
function seKill(e) {   // a foe is taken apart into ash: whatever it would leave behind is left, but no body
  if (e.dead || (e.luc && e.ent)) return 0;
  if (e.luc && e.ph === 1) e.ph = 2;
  const nb = bodies.length;
  seAshAt(e);
  for (let i = 0; i < 8 && !e.dead; i++) { e.hp = 0; kill(e); }
  if (!e.dead) e.dead = 1;
  if (bodies.length > nb) bodies.length = nb;
  return 1;
}
const seNear = (e, x0, x1, y0, y1) => e.x + 12 > x0 && e.x - 12 < x1 && e.y + 8 > y0 && e.y - (e.h || 30) - 8 < y1;
function seSweep(x0, x1, y0, y1) { let n = 0; for (const e of en) if (!e.dead && seNear(e, x0, x1, y0, y1)) n += seKill(e); return n; }

// ---------- the held attack: through them, a still moment with his back turned, and then the blows arrive ----------
const SE_HOLD = 14, SE_STILL = 24, SE_FLURRY = 60;   // steps the key is held · how long he stands still (0.4 s) · how long the blows fall (1 s)
function seHoldGo() {   // through the nearest foe before him, and to a stop behind it; with no foe, only forward
  const f = p.f; let q = null;
  for (const e of en) { const d = (e.x - p.x) * f; if (!e.dead && d > -10 && d < 280 && Math.abs(e.y - p.y) < 110 && (!q || d < (q.x - p.x) * f)) q = e; }
  const wall = gate ? LW - 48 : LW - 12, tx = Math.max(12, Math.min(wall, q ? q.x + f * ((q.w || 24) / 2 + 36) : p.x + f * 150));   // never through the walls of the arena, nor out of the gate
  SE.hd = { t: 0, T: 9, x: p.x, y: p.y, tx, ty: q ? Math.max(74, Math.min(G, q.y)) : p.y, met: [] };
  SE.atk = 0; SE.ch = 0; SE.fly = 0; p.vx = p.vy = 0; SFX.roll(); SFX.swing && SFX.swing();
}
function seHoldStep() {
  const h = SE.hd; h.t++; p.vx = p.vy = 0;
  if (h.t <= h.T) {
    const u = 1 - Math.pow(1 - h.t / h.T, 2), x0 = p.x, y0 = p.y; p.x = h.x + (h.tx - h.x) * u; p.y = h.y + (h.ty - h.y) * u;
    for (const e of en) if (!e.dead && !h.met.includes(e) && seNear(e, Math.min(x0, p.x) - 14, Math.max(x0, p.x) + 14, Math.min(y0, p.y) - 58, Math.max(y0, p.y) + 14)) h.met.push(e);
    for (let i = 0; i < 3; i++) SE.ash.push({ x: x0 + (p.x - x0) * R(), y: p.y - 12 - R() * 34, vx: -p.f * 0.5, vy: (R() - 0.5) * 0.4, l: 24, m: 24, s: 1.5, c: "#ffb347" });
  } else if (h.t >= h.T + SE_STILL) {
    for (const e of h.met) if (!e.dead) SE.cuts.push({ e, t: 0, a: R() * 6.28, x: e.x, y: e.y, h: e.h || 30 });
    SE.hd = null; SE.glide = 1;
  }
}
function seCutStep() {
  for (const c of SE.cuts) {
    c.t++; if (!c.e.dead && en.includes(c.e)) { c.x = c.e.x; c.y = c.e.y - (c.e.fy || 0); }
    if (c.t < SE_FLURRY && c.t % 6 === 1) { SFX.swing && SFX.swing(); burst(c.x, c.y - c.h * 0.5, 3, "#ffb347", "ember"); }
    if (c.t === SE_FLURRY) { if (!c.e.dead && en.includes(c.e)) seKill(c.e); SFX.hit && SFX.hit(true, false); sh = Math.max(sh, 6); burst(c.x, c.y - c.h * 0.5, 20, "#ffe29a", "ember"); }
  }
  SE.cuts = SE.cuts.filter(c => c.t < SE_FLURRY + 18 && (c.t >= SE_FLURRY || !c.e.dead && en.includes(c.e)));
}
function seDrawCuts() {
  const blade = (x, y, a, L, w, col) => { const dx = Math.cos(a), dy = Math.sin(a); X.fillStyle = col; X.beginPath(); X.moveTo(x - dx * L, y - dy * L); X.quadraticCurveTo(x - dy * w, y + dx * w, x + dx * L, y + dy * L); X.quadraticCurveTo(x + dy * w * 0.4, y - dx * w * 0.4, x - dx * L, y - dy * L); X.fill(); };
  for (const c of SE.cuts) {
    const x = c.x, y = c.y - c.h * 0.5 - lift(c.x), S = 0.7 + Math.min(1.1, c.h / 60);
    for (let i = 0; i * 3 < SE_FLURRY - 3; i++) {   // one after another, each from another side
      const u = (c.t - i * 3) / 9; if (u <= 0 || u >= 1) continue;
      const a = c.a + i * 2.4, off = Math.sin(i * 5.1 + c.a) * c.h * 0.22, L = (30 + i * 7 % 20) * S * Math.min(1, u * 3), w = 5 * (1 - u); X.globalAlpha = 1 - u * 0.5;
      blade(x + off * 0.5, y + off, a, L * 1.08, w * 1.7, "#ff7a28aa"); blade(x + off * 0.5, y + off, a, L, w, "#fff3c8");
    }
    if (c.t >= SE_FLURRY) {   // the last of them, all at once
      const u = (c.t - SE_FLURRY) / 18; X.globalAlpha = 1 - u; for (let i = 0; i < 7; i++) { const a = c.a + i * Math.PI / 7; blade(x, y, a, (46 + u * 40) * S, 6 * (1 - u), i % 2 ? "#ffb347" : "#fff3c8"); }
      X.strokeStyle = "#ffe29a"; X.lineWidth = 2.5 * (1 - u) + 0.3; X.beginPath(); X.arc(x, y, (8 + 56 * Math.sqrt(u)) * S, 0, 7); X.stroke();
    }
  }
  X.globalAlpha = 1;
}
let SE_TODO = null;
function seWarm() {   // his pictures are painted ahead, one at a time
  if (tm % 4) return;
  if (!SE_TODO) { SE_TODO = []; for (const k of ["idle", "atk", "atkv", "run", "jump", "fly", "coil", "dash", "still", "wave", "flash", "fast"]) { const n = SE_LOOP[k] || SE_K[k][SE_K[k].length - 1][0] + 1; for (let t = 0; t < n; t++) if (seFr(k, t) === t) SE_TODO.push([k, t]); } }
  const q = SE_TODO.find(([k, t]) => !SC["SE" + k + t]); if (q) seSpr(q[0], q[1]);
}

function seDrawWorld() {
  seWarm();
  for (const a of SE.ash) {
    X.globalAlpha = Math.min(1, a.l / 40) * 0.9; X.fillStyle = a.c; X.fillRect(a.x | 0, a.y | 0, a.s > 1.8 ? 2 : 1, a.s > 1.8 ? 2 : 1);
  }
  X.globalAlpha = 1;
  X.save(); X.globalCompositeOperation = "lighter";
  seDrawCuts();
  for (const w of SE.waves) {   // a crescent of light that leans into the way it goes
    const g = X.createRadialGradient(w.x, w.y - 26, 2, w.x, w.y - 26, 40); g.addColorStop(0, "#fff8dcdd"); g.addColorStop(0.4, "#ffd47a66"); g.addColorStop(1, "#ffb34700");
    X.fillStyle = g; X.fillRect(w.x - 42, w.y - 70, 84, 88);
    X.fillStyle = "#fffbe8"; X.beginPath(); X.ellipse(w.x, w.y - 26, 7, 28, 0, w.f > 0 ? -1.2 : Math.PI - 1.2, w.f > 0 ? 1.2 : Math.PI + 1.2); X.ellipse(w.x - w.f * 7, w.y - 26, 8, 26, 0, w.f > 0 ? 1.2 : Math.PI + 1.2, w.f > 0 ? -1.2 : Math.PI - 1.2, true); X.fill();
  }
  if (SE.atk > 0 || SE.wv > 0) {   // the stroke: a long flat crescent across, or a tall one down
    const k = SE.wv > 0 ? 1 - SE.wv / 16 : 1 - SE.atk / 14, a = Math.max(0, Math.sin(Math.min(1, Math.max(0, (k - 0.25) / 0.6)) * Math.PI)), f = p.f, vert = SE.atk > 0 && SE.av;
    X.lineCap = "round"; X.translate(0, -lift(p.x));
    for (const [w, col, al] of [[7, "#ff9a2a", 0.35], [3.5, "#ffe29a", 0.8], [1.4, "#ffffff", 0.9]]) {
      X.globalAlpha = a * al; X.strokeStyle = col; X.lineWidth = w; X.beginPath();
      if (vert) { const sw = Math.min(1, Math.max(0.05, (k - 0.3) / 0.5)); X.ellipse(p.x + f * 8, p.y - 56, 40, 52, 0, f > 0 ? -2.2 : Math.PI + 2.2 - 3.2 * 0, f > 0 ? -2.2 + sw * 3.2 : Math.PI + 2.2 - sw * 3.2, f < 0); }
      else { const sw = Math.min(1, Math.max(0.05, (k - 0.25) / 0.5)); X.ellipse(p.x + f * 6, p.y - 26, 76, 11, 0, f > 0 ? -2.4 : Math.PI + 2.4, f > 0 ? -2.4 + sw * 3.6 : Math.PI + 2.4 - sw * 3.6, f < 0); }
      X.stroke();
    }
  }
  X.restore(); X.globalAlpha = 1;
}
function seDrawScreen() {   // Flash of Light: soft, warm, and gone before it tires the eyes
  if (SE.fl <= 0) return;
  const q = SE.fl / 44, a = q > 0.86 ? (1 - q) / 0.14 : Math.pow(q / 0.86, 1.6), v = a * a * (3 - 2 * a);
  X.save();
  const g = X.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, 330); g.addColorStop(0, "rgba(255,250,236," + (0.62 * v) + ")"); g.addColorStop(1, "rgba(255,236,196," + (0.4 * v) + ")");
  X.fillStyle = g; X.fillRect(0, 0, W, H); X.restore();
}

// ---------- the HUD: the Angel's two skills ----------
const SE_SK = [{ n: "Wave Slash", g: "≋", c: "#ffe29a", cd: 18 }, { n: "Flash of Light", g: "✦", c: "#ffffff", cd: 60 }];
function seKitHud(x, y) {
  const keys = hands === "touch" ? ["I", "II"] : [cap("sk1"), cap("sk2")];
  for (let i = 0; i < 2; i++) {
    const bx = x + i * 28, sk = SE_SK[i], cd = i ? SE.flCd : SE.wvCd;
    X.fillStyle = "#080405b8"; X.fillRect(bx, y, 24, 24);
    X.strokeStyle = cd > 0 ? "#6a5a3a" : sk.c; X.strokeRect(bx + 0.5, y + 0.5, 24, 24);
    X.fillStyle = sk.c; X.font = "13px Georgia,serif"; X.textAlign = "center"; X.fillText(sk.g, bx + 12, y + 17);
    if (cd > 0) { const f = cd / sk.cd; X.fillStyle = "#000a"; X.fillRect(bx + 1, y + 1 + 23 * (1 - f), 23, 23 * f); }
    X.fillStyle = "#9b8c76"; X.font = FONT(6); X.textAlign = "left"; X.fillText(keys[i], bx + 2, y + 7, 20);
  }
}

// ---------- the gate opens as he comes ----------
function seClear() {   // everything that is not a guardian is gone; the gate can open
  if (boss) return;
  for (const e of en) seKill(e);
  qm = 0; portals = []; cerPend = null;
  if (goal && goal.k !== "slay") goal.done = 1;
}
function seDrawGate() {   // the glory of a door that opens by itself
  if (!gate) { SE.gOpen = 0; return; }
  const t = Math.min(1, SE.gOpen / 50), gx = LW - 24;
  X.save(); X.globalCompositeOperation = "lighter";
  const g = X.createRadialGradient(gx, G - 30, 4, gx, G - 30, 26 + 40 * t); g.addColorStop(0, "rgba(255,244,200," + 0.7 * t + ")"); g.addColorStop(1, "rgba(255,200,120,0)");
  X.fillStyle = g; X.fillRect(gx - 70, G - 100, 140, 120);
  X.globalAlpha = 0.5 * t; X.fillStyle = "#ffe9b0";
  for (let i = -3; i <= 3; i++) { X.beginPath(); X.moveTo(gx, G - 32); X.lineTo(gx + i * 18 - 5, G - 96 * t); X.lineTo(gx + i * 18 + 5, G - 96 * t); X.fill(); }
  X.restore();
}

// ---------- the Angel's step: he replaces stepP in Super Easy ----------
function seStepP() {
  const S = SE; S.t++;
  p.hp = p.mhp; p.grab = null; p.hidden = 0; p.inv = 2;
  for (const k of ["gold", "chill", "shock", "stg", "stun", "guilty", "psn", "brn", "acid", "hs", "pit", "fin", "plunge"]) if (p[k]) p[k] = 0;
  for (const a of S.ash) { a.x += a.vx; a.y += a.vy; a.vy *= 0.985; a.l--; }
  S.ash = S.ash.filter(a => a.l > 0);
  if (S.fl > 0) S.fl--; if (S.flCd > 0) S.flCd--; if (S.wvCd > 0) S.wvCd--; if (S.wv > 0) S.wv--;
  if (gate) S.gOpen++;
  if (p.dc > 0) p.dc--;
  const l = keyAct("left"), r = keyAct("right"), jh = keyAct("jump"), rh = keyAct("roll");
  const on = p.y >= G - 0.01, busy = S.atk > 0 || S.wv > 0;

  const free = !S.hd;   // in the held attack he is not to be turned aside
  // flight: a hold of the jump key lifts, a tap is a jump
  if (free && prAct("jump")) { S.hold = 0; S.jp = 1; if (on) { p.vy = -8.7; p.y = G - 1; SFX.jump(); } }
  if (jh) S.hold++; else { if (S.fly) S.glide = 1; S.fly = 0; S.hold = 0; S.jp = 0; }
  if (free && jh && S.hold >= 9 && !S.fast) { if (!S.fly) { S.fly = 1; S.glide = 0; SFX.cast && SFX.cast("light"); } }

  // the dash: a tap dashes at once, a hold of ten steps turns into the flight to the gate
  if (free && prAct("roll") && p.dc <= 0 && !S.fast) { p.roll = 14; p.dc = 18; S.dh = 0; SFX.roll(); S.atk = 0; }
  if (rh) S.dh++; else { S.dh = 0; if (S.fast) { S.fast = 0; S.glide = 1; p.vx = 0; } }
  if (free && rh && S.dh >= 10 && !S.fast) { S.fast = 1; p.roll = 0; S.fly = 0; S.glide = 0; SFX.cast && SFX.cast("light"); }

  if (S.hd) seHoldStep();
  else if (S.fast) {   // straight to the gate, through anything in the way
    const tx = LW - 80, ty = boss ? G - 40 : G - 66, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (!boss) { const t0 = p.x - 36, t1 = Math.min(LW, p.x + 80); seSweep(t0, t1, p.y - 60, p.y + 20); }
    else seSweep(p.x - 30, p.x + 30, p.y - 60, p.y + 20);
    if (d < 14) { S.fast = 0; S.glide = 1; p.x = tx; seClear(); }
    else { const v = Math.min(11, d); p.x += dx / d * v; p.y += dy / d * v; p.f = dx >= 0 ? 1 : -1; }
    p.vx = 0; p.vy = 0;
    for (let i = 0; i < 2; i++) S.ash.push({ x: p.x - p.f * 10 + (R() - 0.5) * 8, y: p.y - 22 + (R() - 0.5) * 20, vx: -p.f * 0.6, vy: (R() - 0.5) * 0.4, l: 22, m: 22, s: 1.4, c: "#ffd47a" });
  } else {
    // the foot work
    let ax = 0;
    if (p.roll > 0) { p.roll--; ax = p.f * 8.5; seSweep(p.x - 26, p.x + 26, p.y - 56, p.y + 12); }
    else if (!busy || S.atk > 6) { ax = (r ? 1 : 0) - (l ? 1 : 0); if (ax) p.f = ax; ax *= S.fly ? 3.4 : 3.1; }
    else ax = ((r ? 1 : 0) - (l ? 1 : 0)) * 1.2;
    p.vx += (ax - p.vx) * (p.roll > 0 ? 0.6 : 0.28);
    p.x += p.vx;
    if (S.fly) { p.vy += (-2.6 - p.vy) * 0.18; if (p.roll > 0) p.vy = 0; }
    else { p.vy += 0.5; const cap = S.glide ? 2.0 : 9; if (p.vy > cap) p.vy = cap; }
    p.y += p.vy;
    if (p.y < 74) { p.y = 74; if (p.vy < 0) p.vy = 0; }
    if (p.y >= G) { p.y = G; p.vy = 0; S.glide = 0; }
  }
  p.x = Math.max(8, Math.min(LW - 8, p.x));

  // the sword: one stroke, and whatever it reaches is gone
  if (free && prAct("atk") && !busy && p.roll <= 0 && !S.fast) { S.atk = 14; S.ch = 1; S.atkHit = 0; S.av = S.av ? 0 : 1; S.hist = []; SFX.swing && SFX.swing(); }   // strokes alternate: across, then down
  if (S.atk <= 0 || !keyAct("atk")) S.ch = 0; else if (S.ch) S.ch++;   // a tap is this stroke; if the key is still down when it would fall, he draws back instead, and then goes through them
  if (S.ch >= SE_HOLD) seHoldGo();
  else if (S.atk > 0 && !(S.ch && S.atk === 8)) {
    S.atk--;
    if (S.atk === 7) {
      const f = p.f, a = f > 0 ? p.x : p.x - 112, b = f > 0 ? p.x + 112 : p.x;
      const n = S.av ? seSweep(f > 0 ? p.x - 22 : p.x - 66, f > 0 ? p.x + 66 : p.x + 22, p.y - 125, p.y + 14) : seSweep(a, b, p.y - 62, p.y + 14);
      if (n) SFX.hit && SFX.hit();
    }
  }
  seCutStep();
  p.atk = S.atk;

  // Wave Slash: the light goes on until the edge of the trial
  if (free && prAct("sk1") && S.wvCd <= 0 && !S.fast) {
    S.wvCd = SE_SK[0].cd; S.wv = 16; S.atk = 0; SFX.cast && SFX.cast("light");
    S.waves.push({ x: p.x + p.f * 22, y: p.y, f: p.f });
  }
  for (const w of S.waves) { w.x += w.f * 7; seSweep(w.x - 12, w.x + 12, w.y - 64, w.y + 20); if (R() < 0.5) S.ash.push({ x: w.x - w.f * 4, y: w.y - R() * 52, vx: -w.f * 0.4, vy: -0.2, l: 24, m: 24, s: 1.2, c: "#fff1c0" }); }
  S.waves = S.waves.filter(w => w.x > 0 && w.x < LW);

  // Flash of Light: everything on the screen is ash
  if (free && prAct("sk2") && S.flCd <= 0 && !S.fast) {
    S.flCd = SE_SK[1].cd; S.fl = 44; S.atk = 0; S.wv = 12; SFX.cast && SFX.cast("light");
    for (const e of en) if (!e.dead && e.x > cam - 30 && e.x < cam + W + 30) seKill(e);
    S.fx = 1;
  }

  // what lies on the ground
  dr = dr.filter(d => {
    if (!d.s) { d.s = 1; if (!d.up) d.x = offPit(d.x, 10); }
    const dd = p.x - d.x, near = Math.abs(dd) < 18 && Math.abs(p.y - (G - (d.up || 0))) < 80;
    if (d.it) { if (near) return lootPick(d) ? 0 : 1; if (Math.abs(dd) < 60) d.x += Math.sign(dd) * 2.4; return 1; }
    if (d.rel) { if (near) { swGrant(d.rel); return 0; } if (Math.abs(dd) < 70) d.x += Math.sign(dd) * 2; return 1; }
    if (d.g) { if (near) { p.gd += d.g; SFX.coin(); return 0; } if (Math.abs(dd) < 90) d.x += Math.sign(dd) * 4; return 1; }
    if (!near) return 1;
    if (d.sc) { takeScroll(); return 0; }
    if (d.o) { SFX.heal(); return 0; }
    return 0;
  });

  // the way on: the gate opens by itself when he is near, and he is drawn to it
  if (!boss && !gate && p.x > LW - 260) seClear();
  if (gate && p.x < LW - 36 && !S.fast && !S.hd && (S.fly || p.x > LW - 260 || lv === 90)) p.x += Math.min(3.4, LW - 34 - p.x);
  if (lv === 90 && boss && !en.length) S.end++;   // the guardian is gone: a moment, and on
  if (S.end > 150 && gate && p.x < LW - 36) p.x = LW - 30;

  if (lv === 90 && S.t % 24 === 0 && en.some(e => e.luc && !e.ent)) sh = Math.max(sh, 2.5);   // the hall shakes under him
  // the picture he is drawn as
  S.pose = S.hd ? (S.hd.t <= S.hd.T ? "dash" : "still") : S.fast ? "fast" : p.roll > 0 ? "dash" : S.fl > 24 ? "flash" : S.wv > 0 ? "wave" : S.atk > 0 ? S.ch > 7 && S.atk === 8 ? "coil" : (S.av ? "atkv" : "atk") : p.y < G - 2 ? (S.fly ? "fly" : "jump") : Math.abs(p.vx) > 0.6 ? "run" : "idle";
  S.pf++;
  return true;
}

function seFigure() {   // his picture for this frame: every move runs into the next, and a stroke is over when his body has come to rest
  const S = SE, A = S.A, dt = Math.max(0, tm - (A.tm ?? tm)); if (A.s && A.tm === tm) return A.s; A.tm = tm;
  let pose = S.pose, t = S.pf;
  if (pose === "atk" || pose === "atkv") t = 14 - S.atk; else if (pose === "coil") t = S.ch - 7; else if (pose === "wave") t = 16 - S.wv; else if (pose === "flash") t = 44 - S.fl; else if (pose === "still") t = S.hd ? S.hd.t - S.hd.T : 24;
  else if (pose === "idle" && SE_K[A.pose] && A.pose !== "coil" && A.t < SE_K[A.pose][SE_K[A.pose].length - 1][0]) { pose = A.pose; t = A.t + dt; }
  if (A.f && A.f !== p.f && A.o) { const o = A.o; A.o = Object.assign({}, o, { rot: -o.rot, fl: -o.fl, hx: -o.hx, a: Math.abs(o.a) > 1.57 ? Math.PI * 2 - o.a : -o.a }); A.pose = ""; }   // he turns; he is not flipped over
  A.f = p.f; A.loop = !!SE_LOOP[pose];
  const mix = poseFlow(A, pose, t, sePar(pose, seFr(pose, t)), SE_K[pose] ? 3 : pose === "dash" ? 4 : 9);
  if (mix) { if (A.mix !== tm >> 1 || !SC.SEmix) { A.mix = tm >> 1; delete SC.SEmix; seArt("SEmix", mix); } A.s = SC.SEmix; } else A.s = seSpr(pose, t);
  return A.s;
}
function seDrawAngel() {
  const S = SE, pose = S.pose, s = seFigure();
  if (pose === "fast" || pose === "dash") for (const [d, a] of [[34, 0.12], [20, 0.2], [10, 0.3]]) { X.globalAlpha = a; sePut(s, p.x - p.f * d, p.y, p.f); }
  if (pose === "atk" || pose === "atkv" || pose === "wave") {   // the sprites he leaves behind in a stroke
    const h = S.hist || (S.hist = []); h.push([p.x, p.y, p.f, s]); if (h.length > 4) h.shift();
    h.slice(0, -1).forEach((q, i, A) => { X.globalAlpha = 0.14 + 0.12 * (i + 1) / A.length; sePut(q[3], q[0] - q[2] * (A.length - i) * 2, q[1], q[2]); });
  } else S.hist = [];
  X.globalAlpha = 1;
  X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(p.x, p.y - 34, 4, p.x, p.y - 34, 52); g.addColorStop(0, "rgba(255,214,150,0.22)"); g.addColorStop(1, "rgba(255,150,70,0)"); X.fillStyle = g; X.fillRect(p.x - 54, p.y - 88, 108, 108); X.restore();
  sePut(s, p.x, p.y, p.f);
}

// ---------- the cutscenes ----------
function seBack(t, top, bot, glowCol) {   // a dark sky, embers, a glow low down
  const g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); X.fillStyle = g; X.fillRect(0, 0, W, H);
  if (glowCol) { const q = X.createRadialGradient(W / 2, H, 10, W / 2, H, 280); q.addColorStop(0, glowCol); q.addColorStop(1, "#0000"); X.fillStyle = q; X.fillRect(0, 0, W, H); }
  X.fillStyle = "#ffb060";
  for (let i = 0; i < 26; i++) { const x = (i * 97 + t * (0.25 + (i % 5) * 0.08)) % W, y = H - ((i * 53 + t * (0.4 + (i % 4) * 0.12)) % H); X.globalAlpha = 0.25 + (i % 3) * 0.15; X.fillRect(x | 0, y | 0, 1.5, 1.5); }
  X.globalAlpha = 1;
}
function seIce(t, cracked) {   // the frozen lake, broken
  X.fillStyle = "#9fc4dc"; X.fillRect(0, 196, W, H - 196);
  X.fillStyle = "#6f98b8"; X.fillRect(0, 214, W, H - 214);
  const R2 = n => ((Math.sin(n * 91.7) * 43758.5) % 1 + 1) % 1;
  for (let i = 0; i < 22; i++) { const x = R2(i) * W, y = 196 + R2(i + 40) * 70, a = cracked ? 1 : 0.2; X.globalAlpha = a; X.strokeStyle = "#e8f6ff"; X.beginPath(); X.moveTo(x, y); X.lineTo(x + (R2(i + 3) - 0.5) * 70, y + (R2(i + 7) - 0.3) * 30); X.stroke(); }
  X.globalAlpha = 1;
  if (cracked) {   // a red light under the ice, and a hole where something stood
    const q = X.createRadialGradient(W / 2, 226, 4, W / 2, 226, 130); q.addColorStop(0, "rgba(255,90,60,0.9)"); q.addColorStop(0.4, "rgba(200,30,40,0.45)"); q.addColorStop(1, "#0000"); X.fillStyle = q; X.fillRect(0, 150, W, 120);
    X.fillStyle = "#1a0408"; X.beginPath(); X.ellipse(W / 2, 228, 60 + Math.sin(t / 20) * 2, 12, 0, 0, 7); X.fill();
    X.fillStyle = "#cfe6f4"; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; X.beginPath(); X.moveTo(W / 2 + Math.cos(a) * 58, 228 + Math.sin(a) * 11); X.lineTo(W / 2 + Math.cos(a + 0.2) * 70, 224 + Math.sin(a + 0.2) * 12 - 10); X.lineTo(W / 2 + Math.cos(a + 0.4) * 58, 228 + Math.sin(a + 0.4) * 11); X.fill(); }
  }
}
function seOpening(then) {
  const go = () => {
    playScene([
      { k: "se1", T: 200, words: 36, say: "The angel of the Lord came down to Hades.", by: "", draw: (t, u) => { seBack(t, "#070308", "#3a0c10", "#8a2418"); const y = -30 + u * 190; seDrawAt(W / 2, y, 1, "fly", t, 2.3); } },
      { k: "se2", T: 200, words: 36, say: "Far below, the ice is broken. The Morning Star is loose.", by: "", draw: (t, u) => { seBack(t, "#050308", "#1c0710", "#6a1020"); seIce(t, 1); seDrawAt(W / 2 - 150 + u * 20, 140, 1, "idle", t, 1.6); } }
    ], then);
    scene.ci = 0;
  };
  if (st === "title") { go(); trans = 14; transNext = null; } else triggerTransition(go);
}
function seTalk(k, who, say, draw) { return { k, T: 220, words: 36, say, by: who, draw }; }
function seBossScene(then) {
  const hall = (t, ang, lk) => {
    seBack(t, "#05020a", "#2a0810", "#7a1a20");
    X.fillStyle = "#12060c"; X.fillRect(0, 204, W, 66); X.fillStyle = "#2a0c14"; X.fillRect(0, 204, W, 2);
    const sh = (lk ? Math.sin(t / 3) * 1.2 : 0);
    dsLuc(mkLuc(1, "idle", (t / 9 | 0)), 350 + sh, 214, -1, LC_K * 1.5 / SE_LK * (lk ? 1.08 : 1));
    seDrawAt(120, 214, 1, ang || "idle", t, 1.7);
  };
  const L = (k, who, say, lk) => seTalk(k, who, say, (t) => hall(t, "idle", lk));
  const go = () => {
    playScene([
      L("sb1", "The Angel", "Be afraid."),
      L("sb2", "Lucifer", "Of you? They sent an errand boy."),
      L("sb3", "The Angel", "They sent one. It was enough last time."),
      L("sb4", "Lucifer", "Last time I had a sky to fall from. I have had ages in the ice to plan the way back. I will sit upon the throne of Heaven, and you will kneel at its steps."),
      L("sb5", "The Angel", "You could not keep a throne of ice."),
      { k: "sb6", T: 200, words: 36, say: "Then watch me take a better one!", by: "Lucifer", draw: (t, u) => { hall(t, "idle", 1); X.globalAlpha = Math.min(0.4, u * 0.6); X.fillStyle = "#ff3030"; X.fillRect(0, 0, W, H); X.globalAlpha = 1; sh = Math.max(sh, 3); } }
    ], then);
    scene.ci = 8; scene.song = "g17";
  };
  if (st === "title") { go(); trans = 14; transNext = null; } else triggerTransition(go);
}
ENDS.se = { n: "The Angel", l: "Who is like God?" };
function seEnding(then) {
  const edge = (t, hands, foot) => {
    seBack(t, "#050206", "#240a10", "#5a1018");
    X.fillStyle = "#1a0a10"; X.fillRect(0, 178, W / 2 + 10, H - 178); X.fillStyle = "#35151c"; X.fillRect(0, 178, W / 2 + 10, 3);   // the edge of the abyss
    X.fillStyle = "#020102"; X.fillRect(W / 2 + 10, 178, W, H);
    if (hands) {   // clawed fingers over the edge
      X.fillStyle = "#6a1a28"; for (let i = 0; i < 4; i++) { X.fillRect(W / 2 - 24 + i * 9, 172, 5, 8); X.fillRect(W / 2 - 24 + i * 9 + 1, 166, 3, 7); }
      X.fillStyle = "#2a0810"; X.fillRect(W / 2 - 26, 177, 38, 3);
    }
    seDrawAt(W / 2 - 70 + (foot || 0) * 36, 178, 1, "idle", t, 2.2);
  };
  const go = () => {
    playScene([
      { k: "se1", T: 230, words: 36, say: "Lucifer clings to the edge of the abyss. The Angel steps on his fingers.", by: "", draw: t => edge(t, 1, Math.min(1, t / 60)) },
      { k: "se1", T: 200, words: 36, say: "Wait. We were brothers.", by: "Lucifer", draw: t => edge(t, 1, 1) },
      { k: "se1", T: 230, words: 36, say: "Tell me again, Lucifer... Who is like God?", by: "The Angel", draw: t => { edge(t, 1, 1.05 + Math.min(0.2, t / 400)); } },
      { k: "se4", T: 130, words: 0, say: "", by: "", draw: (t, u) => { edge(t, 1, 1.2); X.globalAlpha = Math.max(0, (u - 0.35) / 0.65); X.fillStyle = "#000"; X.fillRect(0, 0, W, H); X.globalAlpha = 1; } }
    ], () => { finale = { id: "se", pic: null }; st = "win"; winTimer = 0; then(); });
    scene.ci = 8; scene.song = "stars";
  };
  triggerTransition(go);
}

// ---------- Lucifer, six-winged and huge ----------
function seLucWings(e) {   // two pairs more, behind him
  const al = e.al == null ? 1 : e.al, k = LC_K * SE_LK, bx = e.x, by = e.y - 34 * k;
  X.save(); X.globalAlpha = 0.85 * al;
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const th = (r ? -0.1 - i * 0.16 : 0.5 + i * 0.15) + Math.sin(tm / 24 + i * 0.3) * 0.05, L = (r ? 56 : 66) * k - i * 4 * k * 0.8;
    const ang = Math.atan2(-Math.sin(th), s * Math.cos(th)), dx = Math.cos(ang), dy = Math.sin(ang);
    X.fillStyle = r ? "#2a1232" : "#3a1840"; X.beginPath(); X.moveTo(bx + s * 8, by - r * -8); X.quadraticCurveTo(bx + s * 8 + dx * L * 0.6 - dy * 7, by + dy * L * 0.6 + dx * 7, bx + s * 8 + dx * L, by + dy * L); X.quadraticCurveTo(bx + s * 8 + dx * L * 0.6 + dy * 7, by + dy * L * 0.6 - dx * 7, bx + s * 8, by); X.fill();
  }
  X.restore();
}
