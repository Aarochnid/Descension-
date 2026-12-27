// ===== Dante: procedural sprite and animation =====
// A tall pointed hood, a dark layered mantle and robe with crimson trim, a red sash and a long red scarf.
// Drawn in code (same canvas style as the rest of the cast, built on the lc* helpers), one cached sprite per
// pose. Units are game pixels, origin = centre of the feet, figure faces +x (mirrored when drawn).
// Every pose also reports where the front hand is, so the weapon is held in it and swings with the pose.
// Weapon styles: blades, claws and whips cut horizontally and vertically (the combo alternates), spears pierce.
const DT_SC = 0.7;   // Dante (hood tip to boots) stands as tall as Filippo Argenti, about 44 px
const DT = {
  robe: ["#06040a", "#18121a", "#31253a"], cloak: ["#08060b", "#21171f", "#42304a"],
  red: ["#33060e", "#8a1424", "#c8303f"], scarf: ["#6e0c1c", "#c01c30", "#ff5a62"], skin: ["#7a5a4e", "#d6b69e", "#f2dac8"], boot: ["#030203", "#110b0f", "#2b1c24"],
  eye: "#ffb347", on: null, al: 1   // the ember under the hood, the detail of the cloak he wears (src/cloak.js), and how much of him is there
};
const DT_TWO = { greatsword: 1, scythe: 1, spear: 1, cleaver: 1 };
const dtEase = t => t * t * (3 - 2 * t);
const dtLerp = (a, b, t) => a + (b - a) * t;
const dtClamp = (t, a, b) => Math.max(a, Math.min(b, t));

// attack style for a weapon right now: "h" horizontal, "v" vertical, "u" rising, "d" plunge, "p" pierce, "pu" pierce upward
function dtVariant(w) {
  if (p.plunge || p.atkDir === "down") return w && w.k === "spear" ? "pd" : "d";
  if (w && w.k === "spear") return p.atkDir === "up" ? "pu" : "p";
  if (p.atkDir === "up") return "u";
  return p.combo === 1 ? "v" : "h";
}

// hand target (relative to the shoulder) and weapon angle at the key points of each attack: [windup, strike end]
const DT_HAND = { h: [[-9, -1], [16, 5]], v: [[1, -17], [14, 12]], u: [[9, 14], [5, -17]], p: [[-5, 3], [19, 1]], pu: [[-3, 6], [14, -12]], d: [[3, -15], [7, 14]], pd: [[3, -13], [8, 14]] };
const DT_ANG = {
  blade: { h: [-1.9, 1.7], v: [-0.6, 2.55], u: [2.4, -0.3], d: [2.8, 3.1], p: [1.3, 1.5] },
  claw: { h: [0.5, 1.6], v: [-0.3, 2.2], u: [2.0, 0.0], d: [2.6, 3.0] },
  whip: { h: [-2.1, 1.8], v: [-0.5, 2.6], u: [2.4, -0.5], d: [2.7, 3.1] },
  spear: { p: [1.35, 1.45], pu: [0.75, 0.8], pd: [2.5, 2.9] },
};
const dtClass = k => k === "claw" ? "claw" : k === "whip" ? "whip" : k === "spear" ? "spear" : "blade";
function dtPhase(t, a, b, rest) {   // windup (0-.2) -> strike (.2-.62) -> recover (.62-1)
  if (t < 0.2) return dtLerp(rest, a, dtEase(t / 0.2));
  if (t < 0.62) return dtLerp(a, b, dtEase((t - 0.2) / 0.42));
  return dtLerp(b, rest, dtEase((t - 0.62) / 0.38));
}
// weapon angle (radians, 0 = up, + = toward the front) for the current attack time t, or a resting angle for a pose
function dtWAng(w, v, t) {
  const A = DT_ANG[dtClass(w.k)][v] || DT_ANG.blade[v === "pd" ? "d" : "h"];
  return dtPhase(t, A[0], A[1], -2.2);
}
const dtRestAng = { idle: -1.95, walk: -1.85, run: -1.7, jump: -1.2, dash: -2.4, guard: 0.12, parry: 0.1, land: -1.85, hurt: -2.55, skid: -1.45, front: -1.95, charge: -2.35 };

// ----- pose: returns skeleton points for one state/frame -----
// `fr` may be any number, not only a whole one: every pose is a smooth function of it, so Dante moves on dozens of small in-between
// drawings. Whole numbers give the key drawings that the menus ask for.
const DT_BASE = () => ({ lean: 0, flow: 0.1, ph: 0, hipDrop: 0, air: 0, hoodBack: 0, fl: [0.12, -0.05], bl: [-0.14, 0.05], fh: [9, 10], bh: [-5, 11], stride: 0, sc: 1, bob: 0, lunge: 0 });
function dtMix(a, b, k) {   // the drawing between two poses
  const q = {};
  for (const n in a) q[n] = Array.isArray(a[n]) ? a[n].map((v, i) => dtLerp(v, b[n][i], k)) : dtLerp(a[n], b[n], k);
  return q;
}
const dtKey = (L, fr) => { const i = dtClamp(Math.floor(fr), 0, L.length - 2), k = dtClamp(fr - i, 0, 1); return [L[i], L[i + 1], k]; };
const DT_JUMP = [
  { fl: [0.75, -1.25], bl: [-0.3, -0.95], fh: [9, -3], bh: [-6, 1], lean: 0.12, flow: -0.5 },
  { fl: [0.55, -0.95], bl: [-0.2, -0.65], fh: [9, 2], bh: [-7, 3], lean: 0.08, flow: -0.2 },
  { fl: [0.35, -0.5], bl: [-0.35, -0.4], fh: [10, 3], bh: [-8, 4], lean: 0.03, flow: 0.15 },
  { fl: [0.28, -0.2], bl: [-0.28, -0.1], fh: [11, -2], bh: [-9, -1], lean: -0.02, flow: -1.0 },
];
const DT_DASH = [0.55, 1.0, 1.05, 1.0, 0.6];
function dtParams(state, fr, v, two) {
  const q = DT_BASE(), T = Math.PI * 2;
  if (state === "idle") {
    const b = Math.sin(fr / 4 * T);
    q.lean = 0.05; q.fh = [8, 10 + b * 0.7]; q.bh = [-5, 11 - b * 0.5]; q.ph = fr / 4; q.flow = 0.12 + b * 0.05; q.bob = b * 0.4;
  } else if (state === "walk" || state === "run") {
    const run = state === "run", ph = fr / 8, A = run ? 0.95 : 0.6, bd = run ? 1.35 : 0.8;
    const lg = [0, 1].map(i => { const s = ph * T + i * Math.PI; return [A * Math.sin(s), -0.12 - bd * Math.max(0, Math.cos(s))]; });
    q.fl = lg[0]; q.bl = lg[1]; q.ph = ph;
    q.lean = run ? 0.4 : 0.12; q.flow = run ? 1.2 : 0.45;
    const sw = Math.sin(ph * T);
    q.fh = run ? [8 - sw * 7, 8 + Math.abs(sw) * -2] : [6 - sw * 6, 10]; q.bh = run ? [-6 + sw * 7, 8] : [-4 + sw * 6, 11];
    q.bob = run ? -Math.abs(Math.cos(ph * T)) * 1.6 : -Math.abs(Math.cos(ph * T)) * 0.7; q.hoodBack = run ? 0.25 : 0.05;
  } else if (state === "jump") {
    const [a, b, k] = dtKey(DT_JUMP, fr);
    Object.assign(q, dtMix(a, b, k)); q.air = 1; q.ph = fr / 4;
  } else if (state === "land") {   // 0 = the knees take the weight, 1 = standing again
    q.lean = 0.32; q.hipDrop = 5; q.fl = [0.95, -1.55]; q.bl = [-0.65, -1.25]; q.fh = [7, 13]; q.bh = [-3, 14]; q.flow = 0.6;
    if (fr > 0) return dtMix(q, dtParams("idle", 0, "", two), dtEase(dtClamp(fr, 0, 1)));
  } else if (state === "skid") {   // 0 = leaning back on a braced leg, 1 = standing again
    q.lean = -0.3; q.hipDrop = 4; q.fl = [0.92, -0.22]; q.bl = [0.1, -1.12]; q.fh = [12, 3]; q.bh = [-9, 1]; q.flow = -0.3; q.hoodBack = -0.35; q.ph = 0.3;
    if (fr > 0) return dtMix(q, dtParams("idle", 0, "", two), dtEase(dtClamp(fr, 0, 1)));
  } else if (state === "front") {  // facing the player, half-way round a turn: 0 standing, 1 low and fast, 2 in the air
    q.fh = [8.5, 11]; q.bh = [-8.5, 11];
    if (fr >= 2) { q.air = 1; q.fl = [0.3, -0.9]; q.bl = [-0.3, -0.6]; q.fh = [10, 2]; q.bh = [-10, 2]; q.flow = -0.6; }
    else if (fr >= 1) { q.hipDrop = 3; q.fl = [0.3, -0.75]; q.bl = [-0.3, -0.35]; q.fh = [10, 7]; q.bh = [-10, 7]; q.flow = 0.5; }
  } else if (state === "dash") {
    const [a, b, k] = dtKey(DT_DASH, fr), L = dtLerp(a, b, k);
    q.lean = L; q.hipDrop = 3 + L * 2; q.fl = [1.0, -0.85]; q.bl = [-1.15, -0.45]; q.fh = [13, 7]; q.bh = [-9, 8]; q.flow = 1.6; q.ph = fr / 5; q.hoodBack = 0.3; q.stride = 1;
  } else if (state === "guard") {
    const b = Math.sin(fr * 3.14);
    q.lean = -0.1; q.hipDrop = 2; q.fl = [0.5, -0.55]; q.bl = [-0.5, -0.2]; q.fh = [11, -4 + b * 0.5]; q.bh = [7, 1]; q.flow = 0.05; q.ph = fr / 2;
  } else if (state === "parry") {
    const k = dtClamp(fr, 0, 1);
    q.lean = dtLerp(0.28, 0.12, k); q.hipDrop = 1; q.fl = [0.55, -0.45]; q.bl = [-0.6, -0.15]; q.fh = [dtLerp(17, 14, k), -3]; q.bh = [dtLerp(9, 8, k), 2]; q.flow = 0.7;
  } else if (state === "hurt") {
    const air = fr >= 2, k = dtClamp(fr - (air ? 2 : 0), 0, 1);   // k: from the blow (0) to finding his feet (1)
    q.air = air ? 1 : 0; q.lean = dtLerp(-0.34, -0.17, k); q.hipDrop = dtLerp(3, 1.5, k);
    q.fl = air ? [0.58, -0.65] : [-0.62, -1.02]; q.bl = air ? [-0.3, -0.45] : [0.28, -0.72];
    q.fh = [dtLerp(-2, 1, k), dtLerp(-10, -5, k)]; q.bh = [dtLerp(-8, -6, k), dtLerp(-5, -1, k)];
    q.flow = dtLerp(-0.9, -0.35, k); q.hoodBack = -0.2; q.ph = dtLerp(0.32, 0.18, k);
  } else if (state === "atk") {
    const t = (fr + 0.5) / 8, v2 = v || "h", H = DT_HAND[v2] || DT_HAND.h, rest = [9, 10];
    q.fh = [dtPhase(t, H[0][0], H[1][0], rest[0]), dtPhase(t, H[0][1], H[1][1], rest[1])];
    const k = t < 0.2 ? 0 : t < 0.62 ? dtEase((t - 0.2) / 0.42) : 1 - dtEase((t - 0.62) / 0.38);   // how far into the strike
    const wind = t < 0.2 ? dtEase(t / 0.2) : t < 0.62 ? 1 - k : 0;
    const pierce = v2[0] === "p";
    q.lean = dtLerp(0.05, pierce ? 0.38 : v2 === "u" ? 0.0 : 0.3, k) - wind * (pierce ? 0.08 : 0.18);
    q.lunge = k * (pierce ? 4 : 2.6) - wind * 1.5;
    q.fl = [0.12 + 0.45 * k, -0.05 - 0.45 * k]; q.bl = [-0.14 - 0.45 * k, -0.05 + 0.15 * k];
    if (v2 === "u") { q.fl = [0.12 + 0.2 * k, -0.4 * k]; q.hipDrop = (1 - k) * 2; }
    q.bh = two ? [q.fh[0] - 4, q.fh[1] + 1.5] : [-5 + (q.fh[0] - 9) * 0.25, 9 + (q.fh[1] - 10) * 0.2];
    q.flow = 0.2 + k * 0.7; q.ph = t; q.hoodBack = -k * 0.08;
  } else if (state === "charge") {   // the sword drawn far back, both hands on it, gathering strength: 0 = begun, 1 = ready
    const k = dtClamp(fr, 0, 1);
    q.lean = dtLerp(0.02, -0.24, k); q.hipDrop = dtLerp(1.5, 4.5, k); q.fl = [dtLerp(0.3, 0.72, k), dtLerp(-0.3, -0.75, k)]; q.bl = [dtLerp(-0.3, -0.62, k), dtLerp(-0.2, -0.5, k)];
    q.fh = [dtLerp(4, -9, k), dtLerp(6, -5, k)]; q.bh = [dtLerp(0, -11, k), dtLerp(8, -1, k)]; q.flow = dtLerp(0.1, 0.75, k); q.ph = 0.2 + k * 0.4; q.lunge = -1.5 * k;
  } else if (state === "plunge") {
    q.lean = 0.2; q.air = 1; q.fl = [0.5, -0.9]; q.bl = [-0.1, -0.7]; q.fh = [5, -13 + fr * 3]; q.bh = two ? [3, -11 + fr * 3] : [-6, 0]; q.flow = -1.4; q.ph = fr / 2;
  }
  return q;
}
function dtPose(state, fr, v, two) {
  const q = dtParams(state, fr, v, two);
  // skeleton
  const lg = [q.fl, q.bl], reach = a => 8.5 * Math.cos(a[0]) + 8.5 * Math.cos(a[0] + a[1]);
  let hipY = q.air ? -14.5 : -Math.max(reach(lg[0]), reach(lg[1])) + q.hipDrop * 0.4;
  hipY += q.bob || 0;
  const hx0 = (q.lunge || 0) - Math.sin(q.lean) * 1.5, hy = hipY;
  const len = 14.5 - q.hipDrop * 0.2;
  const S = [hx0 + Math.sin(q.lean) * len, hy - Math.cos(q.lean) * len];
  const head = [S[0] + Math.sin(q.lean * 0.8) * 4 + 0.6, S[1] - 7.5];
  q.H = [hx0, hy]; q.S = S; q.head = head;
  q.armF = [S[0] + 1.5 + q.fh[0], S[1] + 1 + q.fh[1]];
  q.armB = [S[0] - 1.5 + q.bh[0], S[1] + 1 + q.bh[1]];
  q.hand = q.armF;
  return q;
}

// ----- drawing -----
function dtArm(c, sx, sy, tx, ty, back, hand) {
  const L = 9.5, dx = tx - sx, dy = ty - sy, d0 = Math.hypot(dx, dy) || 1, d = Math.min(d0, 2 * L - 0.2), a = Math.atan2(dy, dx);
  const ex0 = sx + Math.cos(a) * d, ey0 = sy + Math.sin(a) * d;
  const h = Math.sqrt(Math.max(0.5, L * L - (d / 2) * (d / 2)));
  const mx = sx + Math.cos(a) * d / 2, my = sy + Math.sin(a) * d / 2, ex = mx - Math.sin(a) * h, ey = my + Math.cos(a) * h;
  const cl = back ? DT.robe : DT.cloak;
  lcBone(c, sx, sy, ex, ey, 3.2, 2.7, cl);
  lcBone(c, ex, ey, ex0, ey0, 2.7, 2.1, cl);
  lcDot(c, ex, ey, 2.3, cl[1]);
  lcLine(c, [ex0 - (ex0 - ex) * 0.22, ey0 - (ey0 - ey) * 0.22, ex0, ey0], DT.red[1], 2.8);   // red cuff
  lcDot(c, ex0 + Math.cos(a) * 1, ey0 + Math.sin(a) * 1, 1.9, DT.skin[1]);
  if (hand) lcDot(c, ex0 + Math.cos(a) * 1.1 - 0.4, ey0 + Math.sin(a) * 1.1 - 0.5, 0.8, DT.skin[2]);
}

function dtDraw(c, q, still) {
  const { H, S, head } = q, flow = q.flow, ph = q.ph;
  const wob = (i, a) => Math.sin(ph * 6.283 + i * 0.9) * a;
  // scarf: a long red tail from the neck streaming behind (in the game it is live cloth: drawScarf in motion.js)
  if (still) {
    const top = [], bot = [], n = 6;
    for (let i = 0; i <= n; i++) {
      const u = i / n, sp = (1.1 + flow * 1.7) * (i + 0.5);
      const x = S[0] + 1 - sp * 1.3 - u * 2, y = S[1] - 1 + u * (9 - flow * 4.5) + (q.air && flow < 0 ? -u * 9 * -flow : 0) + wob(i, 1.4 * (0.4 + Math.abs(flow)));
      const w = 2.3 * (1 - u * 0.7);
      top.push(x, y - w); bot.unshift(x, y + w);
    }
    lcPoly(c, top.concat(bot), DT.red[1]);
    lcLine(c, top, DT.red[2], 0.8);
    lcLine(c, bot, DT.red[0], 0.9);
  }
  // back cloak: a ragged cape behind the shoulders
  {
    const f = flow, s = 5 + f * 9;
    const hem = H[1] + 6;
    lcPoly(c, [S[0] - 2, S[1] - 1, S[0] - 6.5, S[1] + 1.5, S[0] - 8 - s * 0.9, hem - 2 + wob(1, 1.2), S[0] - 5 - s * 0.7, hem + 2 + wob(2, 1.5), S[0] - 2 - s * 0.3, hem + 3 + wob(3, 1.2), H[0] + 1, hem + 1], DT.cloak[0]);
    lcPoly(c, [S[0] - 2, S[1] - 1, S[0] - 5, S[1] + 2, S[0] - 6.5 - s * 0.7, hem - 4 + wob(1, 1), S[0] - 3 - s * 0.4, hem + wob(2, 1), H[0] + 1, hem - 1], DT.cloak[1]);
    lcLine(c, [S[0] - 8 - s * 0.9, hem - 2 + wob(1, 1.2), S[0] - 5 - s * 0.7, hem + 2 + wob(2, 1.5), S[0] - 2 - s * 0.3, hem + 3 + wob(3, 1.2)], DT.red[1], 1);
  }
  dtArm(c, S[0] - 1.5, S[1] + 1.5, q.armB[0], q.armB[1], 1, 0);
  // legs: back first, then the skirt, then the front leg
  const leg = (a, hx, col) => {
    const L = npLimb(c, hx, H[1], 8.5, 8.5, a[0], a[1], 3, 2.3, col), ex = L.e[0], ey = L.e[1];
    lcPoly(c, [ex - 2.4, ey - 1.2, ex + 2.5, ey - 1, ex + 6, ey + 0.6, ex + 5.6, ey + 2, ex - 2.8, ey + 2], DT.boot[1]);
    lcLine(c, [ex - 2.4, ey - 1.2, ex + 2.5, ey - 1, ex + 6, ey + 0.6], DT.boot[2], 0.7);
    lcLine(c, [ex - 2.8, ey + 1.5, ex + 5.4, ey + 1.5], DT.red[0], 0.8);
    return L;
  };
  const bL = leg(q.bl, H[0] - 1.5, DT.robe);
  let hm;   // the hem: back, front, height (for the details of the cloaks)
  // skirt / robe
  {
    const fo = q.fl[0], bo = q.bl[0], hy = H[1];
    const hemY = Math.min(-1.5, hy + 15), hemF = H[0] + 7.5 + Math.max(0, fo) * 7 - flow * 1.5, hemB = H[0] - 8 + Math.min(0, bo) * 6 - flow * 4 - (q.stride ? 3 : 0); hm = [hemB, hemF, hemY];
    lcPoly(c, [S[0] - 5.5, S[1] + 4, S[0] + 5.5, S[1] + 4, H[0] + 6.5, hy, hemF, hemY + wob(0, 0.8), H[0] + 1, hemY + 2 + wob(2, 0.8), hemB, hemY + wob(1, 0.8), H[0] - 6, hy], DT.robe[1]);
    lcPoly(c, [S[0] - 5.5, S[1] + 4, S[0] - 1, S[1] + 4, H[0], hy, hemB, hemY + wob(1, 0.8), H[0] - 6, hy], DT.robe[0]);
    lcLine(c, [hemB, hemY + wob(1, 0.8), H[0] + 1, hemY + 2 + wob(2, 0.8), hemF, hemY + wob(0, 0.8)], DT.red[1], 1.3);
    lcLine(c, [H[0] + 1, hy + 2, H[0] + 1.5, hemY + 2], DT.red[0], 1);   // the split of the robe
    lcLine(c, [S[0] + 5.5, S[1] + 4, H[0] + 6.5, hy, hemF, hemY + wob(0, 0.8)], DT.robe[2], 0.8);
  }
  const fL = leg(q.fl, H[0] + 1.5, DT.robe);
  // torso, straps and sash
  lcPoly(c, [S[0] - 5.5, S[1] + 1, S[0] + 5.5, S[1] + 1, H[0] + 5, H[1] - 1, H[0] - 5, H[1] - 1], DT.robe[1]);
  lcLine(c, [S[0] - 4, S[1] + 2, H[0] + 4, H[1] - 3], DT.red[1], 1.5);
  lcLine(c, [S[0] + 4, S[1] + 2, H[0] - 4, H[1] - 3], DT.red[0], 1.2);
  lcPoly(c, [H[0] - 5.6, H[1] - 3.4, H[0] + 5.6, H[1] - 3.4, H[0] + 5.4, H[1] - 0.6, H[0] - 5.4, H[1] - 0.6], DT.red[1]);
  lcLine(c, [H[0] - 5.6, H[1] - 3.4, H[0] + 5.6, H[1] - 3.4], DT.red[2], 0.8);
  lcDot(c, H[0] + 4.4, H[1] - 2, 1.9, DT.red[0]);
  lcPoly(c, [H[0] + 3.4, H[1] - 1, H[0] + 6.2, H[1] - 1, H[0] + 6.8 + wob(0, 1) + flow * -1.5, H[1] + 9, H[0] + 4 + wob(1, 1), H[1] + 10], DT.red[1]);   // hanging sash end
  // mantle: two layered shoulder capes with red trim
  lcPoly(c, [S[0] - 9, S[1] + 1, S[0] - 5, S[1] - 3.5, S[0] + 4, S[1] - 3.5, S[0] + 9.5, S[1] + 1.5, S[0] + 7, S[1] + 5.5, S[0] - 7, S[1] + 6], DT.cloak[1]);
  lcPoly(c, [S[0] - 9, S[1] + 1, S[0] - 5, S[1] - 3.5, S[0] - 1, S[1] - 3.5, S[0] - 3, S[1] + 4, S[0] - 7, S[1] + 6], DT.cloak[0]);
  lcLine(c, [S[0] - 5, S[1] - 3.5, S[0] + 4, S[1] - 3.5, S[0] + 9.5, S[1] + 1.5], DT.cloak[2], 0.9);
  lcLine(c, [S[0] - 7, S[1] + 6, S[0] + 7, S[1] + 5.5, S[0] + 9.5, S[1] + 1.5], DT.red[1], 1.3);
  lcLine(c, [S[0] - 8, S[1] + 2.6, S[0] + 7.6, S[1] + 2.6], DT.cloak[0], 0.8);
  if (DT.on) DT.on(c, { S, H, head, hm, wob, flow }, 0);
  // hood: tall, pointed, curving back at the tip; the face is only an ember in the dark (a cloak with a bare head, src/skins2.js, takes it off)
  if (DT.bare) dtBare(c, { S, H, head, hm, wob, flow });
  else {
    const hb = q.hoodBack || 0, hx = head[0], hy = head[1], tip = [hx - 5 - hb * 10, hy - 20];
    lcPoly(c, [hx - 5, hy + 5.5, hx - 6.6, hy - 1.5, hx - 4.4, hy - 8, tip[0], tip[1], hx + 1.2, hy - 9.5, hx + 4.8, hy - 4, hx + 5.6, hy + 2.5, hx + 3, hy + 6], DT.cloak[1]);
    lcPoly(c, [hx - 5, hy + 5.5, hx - 6.6, hy - 1.5, hx - 4.4, hy - 8, tip[0], tip[1], hx - 2.6, hy - 6, hx - 3, hy + 3], DT.cloak[0]);
    lcLine(c, [tip[0], tip[1], hx + 1.2, hy - 9.5, hx + 4.8, hy - 4], DT.cloak[2], 0.9);
    lcPoly(c, [hx + 0.2, hy - 4.2, hx + 4, hy - 3, hx + 4.6, hy + 2.4, hx + 2.4, hy + 5, hx - 0.4, hy + 1.5], "#020103");
    lcDot(c, hx + 3.1, hy - 0.4, 0.95, DT.eye); lcDot(c, hx + 3.1, hy - 0.4, 1.9, DT.eye + "38");
    lcLine(c, [hx - 5, hy + 5.5, hx + 3, hy + 6], DT.red[1], 1.2);
    lcLine(c, [hx - 4.6, hy + 3.2, hx - 3.2, hy + 3.2], DT.red[0], 0.8);
    if (DT.on) DT.on(c, { S, H, head, hm, wob, flow }, 1);
  }
  dtArm(c, S[0] + 2, S[1] + 2, q.armF[0], q.armF[1], 0, 1);
}

// Dante seen from the front: only ever on screen for the middle of a turn
function dtFront(c, q) {
  const { H, S } = q, f = q.flow, hx = S[0], hy = S[1] - 8.5, hem = q.air ? H[1] + 13 : -2.2;
  lcPoly(c, [-6, S[1] - 1, 6, S[1] - 1, 11 + f * 3, hem - 3, 6, hem + 1, 0, hem - 1, -6, hem + 1, -11 - f * 3, hem - 3], DT.cloak[0]);   // the cloak behind him
  lcLine(c, [-11 - f * 3, hem - 3, -6, hem + 1], DT.red[1], 1); lcLine(c, [11 + f * 3, hem - 3, 6, hem + 1], DT.red[1], 1);
  for (const s of [1, -1]) {   // the legs, one of them lifted when he turns at a run
    const L = s > 0 ? q.fl : q.bl, up = Math.max(0, -L[1] - 0.1) * 4, x = s * 3.4, y = (q.air ? H[1] + 16 : 0) - up;
    lcBone(c, s * 2.4, H[1], x, y - 3, 3, 2.4, DT.robe);
    lcPoly(c, [x - 2.6, y - 3.2, x + 2.6, y - 3.2, x + 3.2, y + 1.6, x - 3.2, y + 1.6], DT.boot[1]); lcLine(c, [x - 2.6, y - 3.2, x + 2.6, y - 3.2], DT.boot[2], 0.7); lcLine(c, [x - 3, y + 1.3, x + 3, y + 1.3], DT.red[0], 0.8);
  }
  lcPoly(c, [-5.5, S[1] + 4, 5.5, S[1] + 4, 6, H[1], 8.6 + f, hem - 3, 1.4, hem - 5.5, -1.4, hem - 5.5, -8.6 - f, hem - 3, -6, H[1]], DT.robe[1]);   // the robe, split down the middle
  lcPoly(c, [-5.5, S[1] + 4, -1, S[1] + 4, -1.4, hem - 5.5, -8.6 - f, hem - 3, -6, H[1]], DT.robe[0]);
  lcLine(c, [-8.6 - f, hem - 3, -1.4, hem - 5.5], DT.red[1], 1.3); lcLine(c, [8.6 + f, hem - 3, 1.4, hem - 5.5], DT.red[1], 1.3); lcLine(c, [0, H[1], 0, hem - 5.5], DT.red[0], 1);
  lcLine(c, [-4.6, S[1] + 2, 4.2, H[1] - 3], DT.red[1], 1.5); lcLine(c, [4.6, S[1] + 2, -4.2, H[1] - 3], DT.red[0], 1.3);
  lcPoly(c, [-5.8, H[1] - 3.4, 5.8, H[1] - 3.4, 5.6, H[1] - 0.6, -5.6, H[1] - 0.6], DT.red[1]); lcLine(c, [-5.8, H[1] - 3.4, 5.8, H[1] - 3.4], DT.red[2], 0.8);
  lcPoly(c, [1.4, H[1] - 1, 4.2, H[1] - 1, 4.6, H[1] + 9, 2, H[1] + 10], DT.red[1]); lcDot(c, 2.6, H[1] - 2, 2, DT.red[0]);
  dtArm(c, -6, S[1] + 2, q.armB[0], q.armB[1], 1, 0);
  dtArm(c, 6, S[1] + 2, q.armF[0], q.armF[1], 0, 1);
  lcPoly(c, [-10, S[1] + 2, -5, S[1] - 3.5, 5, S[1] - 3.5, 10, S[1] + 2, 7, S[1] + 6, 0, S[1] + 7.5, -7, S[1] + 6], DT.cloak[1]);   // the mantle
  lcPoly(c, [-10, S[1] + 2, -5, S[1] - 3.5, -2, S[1] - 3.5, -3, S[1] + 6.5, -7, S[1] + 6], DT.cloak[0]);
  lcLine(c, [-10, S[1] + 2, -7, S[1] + 6, 0, S[1] + 7.5, 7, S[1] + 6, 10, S[1] + 2], DT.red[1], 1.3); lcLine(c, [2, S[1] - 3.5, 5, S[1] - 3.5, 10, S[1] + 2], DT.cloak[2], 0.9);
  lcPoly(c, [-5, S[1] - 4.4, 5, S[1] - 4.4, 5.6, S[1] - 0.6, 0, S[1] + 1.6, -5.6, S[1] - 0.6], DT.scarf[1]); lcLine(c, [-5, S[1] - 4.4, 5, S[1] - 4.4], DT.scarf[2], 0.8);   // the scarf round his neck
  if (DT.bare) dtBare(c, { S, H, head: [hx, hy], hm: [-8.6 - f, 8.6 + f, hem - 4], wob: () => 0, flow: 0, front: 1 });
  else {
  lcPoly(c, [hx - 6.4, hy + 5, hx - 6.6, hy - 3, hx - 4, hy - 9.5, hx - 0.8, hy - 20, hx + 3.8, hy - 9.5, hx + 6.6, hy - 3, hx + 6.4, hy + 5, hx, hy + 7.6], DT.cloak[1]);   // the hood
  lcPoly(c, [hx - 6.4, hy + 5, hx - 6.6, hy - 3, hx - 4, hy - 9.5, hx - 0.8, hy - 20, hx - 1.6, hy - 8, hx - 4, hy + 2], DT.cloak[0]); lcLine(c, [hx - 0.8, hy - 20, hx + 3.8, hy - 9.5, hx + 6.6, hy - 3], DT.cloak[2], 0.9);
  lcPoly(c, [hx, hy - 7, hx + 3.8, hy - 3, hx + 3.8, hy + 2.4, hx, hy + 6, hx - 3.8, hy + 2.4, hx - 3.8, hy - 3], "#020103");
  for (const s of [-1.7, 1.7]) { lcDot(c, hx + s, hy - 0.2, 0.9, DT.eye); lcDot(c, hx + s, hy - 0.2, 1.7, DT.eye + "33"); }
  }
  if (DT.on) { const A = { S, H, head: [hx, hy], hm: [-8.6 - f, 8.6 + f, hem - 4], wob: () => 0, flow: 0, front: 1 }; DT.on(c, A, 0); if (!DT.bare) DT.on(c, A, 1); }
}

// state, frame and style -> cached sprite (hand position attached)
const DTW = 104, DTH = 88, DTAX = 56, DTAY = 72;   // the box one drawing needs, and where his feet stand in it
function dtSprite(state, fr, v, two, still) {
  const k = "dt|" + state + "|" + Math.round(fr * 100) + "|" + (v || "") + "|" + (two ? 1 : 0) + (still ? "s" : "");
  let s = SC[k];
  if (s && s.hand) return s;
  const q = dtPose(state, fr, v, two);
  s = mkSprite(k, DTW, DTH, DTAX, DTAY, c => state === "front" ? dtFront(c, q) : dtDraw(c, q, still), LC_LOOK);
  s.hand = q.hand; s.neck = q.S; s.lean = q.lean; s.top = q.head[1] - 20;
  return s;
}
function dtBlit(g, s, x, y, f, sx, sy, sc, rim) {
  g.save();
  g.translate(g === X ? wSnap(x) : x | 0, g === X ? wSnap(y) : y | 0);
  g.scale(f * (sc || DT_SC) * (sx || 1), (sc || DT_SC) * (sy || 1));
  if (DT.al < 1) g.globalAlpha *= DT.al;
  if (rim) blitRim(g, s, -DTAX, -DTAY, rim, 0.8);
  blit(g, s, -DTAX, -DTAY);
  g.restore();
}
