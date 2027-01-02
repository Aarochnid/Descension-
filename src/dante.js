// ===== Dante: procedural sprite and animation =====
// A tall pointed hood with one eye in the dark of it, a layered torn mantle, a long tattered coat with crimson trim, a sash and its long ribbon.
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
const DT_LOW = -2.06;   // the sword as he carries it: back and down, its tip just above the ground
function dtPhase(t, a, b, rest, back) {   // windup (0-.2) -> strike (.2-.62) -> follow-through; back: and home again (the pictures of the menu, which have nothing to flow into)
  if (t < 0.2) return dtLerp(rest, a, dtEase(t / 0.2));
  if (t < 0.62) return dtLerp(a, b, dtEase((t - 0.2) / 0.42));
  const u = (t - 0.62) / 0.38;
  return back ? dtLerp(b, rest, dtEase(u)) : b + (b - a) * 0.07 * Math.sin(Math.min(1, u) * Math.PI * 0.5);   // the blow is carried a little further; the way back is the flow into the next pose
}
// weapon angle (radians, 0 = up, + = toward the front) for the current attack time t
function dtWAng(w, v, t, back) {
  const A = DT_ANG[dtClass(w.k)][v] || DT_ANG.blade[v === "pd" ? "d" : "h"], rest = A[0] - DT_LOW > Math.PI ? DT_LOW + Math.PI * 2 : DT_LOW;
  return dtPhase(t, A[0], A[1], rest, back);
}

// ----- pose: where everything is, for one state and frame -----
// `fr` may be any number, not only a whole one: every pose is a smooth function of it. Whole numbers give the key drawings the menus ask for.
// A pose says where the feet stand and the legs follow, so a foot that is down can stay where it is.
// hx, hy: the hips · lean · ax, ay / rx, ry: the near foot and the far one (from the point between his feet, up is minus) · at, rt: how far a foot is tipped
// fh: the sword hand, bh: the other (from the shoulder) · wa: the angle of the sword · flow: how far the cloth streams back · lift: how far it is blown up
// hood: the tip of the hood swung forward · ph: the ripple of the cloth
const DT_HOME = [-10.5, 12.4];
let DT_GRIP = 0.84;   // ground he really covers for each pixel his legs are turned for (dtLive reads it from his steps)
const DT_BASE = () => ({ hx: 0, hy: -16.6, lean: 0.04, ax: 4.6, ay: 0, rx: -5, ry: 0, at: 0, rt: 0, fh: DT_HOME.slice(), bh: [7, 9.5], wa: DT_LOW, flow: 0.12, lift: 0, hood: 0, ph: 0 });
function dtMix(a, b, k) {   // the drawing between two poses; the sword takes the short way round
  const q = {};
  for (const n in a) if (n === "wa") { let d = (b.wa - a.wa) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; q.wa = a.wa + d * k; }
    else q[n] = Array.isArray(a[n]) ? a[n].map((v, i) => dtLerp(v, b[n][i], k)) : dtLerp(a[n], b[n], k);
  return q;
}
const dtKey = (L, fr) => { const i = dtClamp(Math.floor(fr), 0, L.length - 2), k = dtClamp(fr - i, 0, 1); return [L[i], L[i + 1], k]; };
const dtPut = o => Object.assign(DT_BASE(), o);
// One step: the foot is down for `st` of the round and goes back exactly as fast as the ground does, then swings forward. per: ground of one whole round, in units of the drawing
function dtStep(u, st, per, h) {
  u = (u % 1 + 1) % 1; const L = st * per;
  if (u < st) return [L / 2 - per * u, 0, 0];
  const v = (u - st) / (1 - st);
  return [-L / 2 + L * dtEase(v), -h * Math.pow(Math.sin(v * Math.PI), 0.8) * (1.15 - 0.3 * v), 0.95 * (1 - v) * Math.sin(Math.min(1, v * 2.2) * Math.PI * 0.5) - 0.3 * v * v];
}
const DT_JUMP = [   // off the ground, rising, the top, falling
  { hy: -17.2, lean: 0.16, ax: 6, ay: -7.5, rx: -6.5, ry: -0.5, rt: 0.9, fh: [-11, 9], bh: [8, 3], wa: -2.3, flow: 0.35, lift: -0.5, hood: -0.15 },
  { hy: -17, lean: 0.1, ax: 5.8, ay: -8.5, rx: -4.5, ry: -5, rt: 0.7, at: 0.1, fh: [-11, 7], bh: [8, 2], wa: -2.1, flow: 0.3, lift: -0.2, hood: -0.1 },
  { hy: -16.8, lean: 0.04, ax: 5, ay: -7, rx: -4, ry: -5.5, rt: 0.5, at: 0.15, fh: [-11.5, 5], bh: [8.5, 0], wa: -1.85, flow: 0.2, lift: 0.35 },
  { hy: -16.6, lean: -0.03, ax: 4, ay: -2.4, rx: -5, ry: -4, rt: 0.35, at: 0.2, fh: [-12, 1], bh: [9, -3], wa: -1.6, flow: 0.15, lift: 1, hood: 0.15 },
].map(dtPut);
const DT_DASH = [   // gathered, thrown forward, low over the ground, a foot down again
  { hx: -1, hy: -11.5, lean: 0.5, ax: 7, ay: -0.8, rx: -9, ry: -0.5, rt: 0.5, fh: [-11, 9], bh: [6, 10], wa: -1.85, flow: 0.8, hood: -0.2 },
  { hx: 1, hy: -11, lean: 0.8, ax: 13, ay: -2.5, rx: -13, ry: -4, rt: 1.1, at: -0.25, fh: [-13, 5], bh: [5, 11], wa: -1.72, flow: 1.6, lift: 0.1, hood: -0.35 },
  { hx: 1.5, hy: -11, lean: 0.84, ax: 13.5, ay: -2, rx: -13.5, ry: -4.5, rt: 1.15, at: -0.25, fh: [-13.5, 4], bh: [5, 11], wa: -1.68, flow: 1.7, lift: 0.12, hood: -0.35 },
  { hx: 1, hy: -11.2, lean: 0.76, ax: 12.5, ay: -0.5, rx: -12.5, ry: -3, rt: 1, fh: [-13, 5], bh: [6, 10], wa: -1.72, flow: 1.5, lift: 0.08, hood: -0.3 },
  { hx: 0, hy: -12.5, lean: 0.55, ax: 9, ay: -0.8, rx: -9, ry: -1, rt: 0.6, fh: [-12, 8], bh: [8, 9], wa: -1.85, flow: 0.9, hood: -0.1 },
].map(dtPut);
function dtParams(state, fr, v, two, back) {
  const q = DT_BASE(), T = Math.PI * 2;
  if (state === "idle") {   // slow breath; coat and ribbon sway after it, the tip of the blade last
    const a = fr / 4 * T, b = Math.sin(a), c = Math.sin(a - 0.9), d = Math.sin(a - 1.5);
    q.hy += b * 0.35; q.lean = 0.04 + b * 0.012; q.fh[1] += b * 0.5; q.fh[0] += c * 0.35; q.bh[1] -= b * 0.4; q.ph = fr / 4; q.flow = 0.12 + c * 0.1; q.wa += d * 0.045; q.hood = d * 0.05;
  } else if (state === "walk" || state === "run") {
    const run = state === "run", ph = fr / 8, per = (run ? 78 : 62) * DT_GRIP / DT_SC, st = run ? 0.2 : 0.24, A = dtStep(ph, st, per, run ? 9 : 5.5), B = dtStep(ph + 0.5, st, per, run ? 9 : 5.5);
    const sw = Math.sin((ph - st / 2) * T), bob = Math.cos((ph - st / 2) * T * 2), off = run ? 1.5 : 0.6;   // bob: 1 while a foot carries him, -1 between two steps
    q.ax = A[0] + off; q.ay = A[1]; q.at = A[2]; q.rx = B[0] + off; q.ry = B[1]; q.rt = B[2]; q.ph = ph;
    q.hy = run ? -14.9 + bob * 1.1 : -15.2 + bob * 0.6; q.lean = run ? 0.42 + bob * 0.03 : 0.14; q.flow = run ? 1.15 : 0.5; q.lift = run ? 0.1 : 0;
    q.fh = run ? [-12 + sw * 1.8, 8.5 + bob * 0.8] : [-10.5 + sw * 1.4, 12]; q.bh = run ? [5 + sw * 5, 7.5 - Math.abs(sw) * 1.5] : [6 + sw * 3.5, 9.5];
    q.wa = (run ? -1.8 : -1.98) + sw * 0.05 + bob * 0.03; q.hood = run ? -0.16 - bob * 0.05 : -0.04;
  } else if (state === "jump") {
    const [a, b, k] = dtKey(DT_JUMP, fr); Object.assign(q, dtMix(a, b, k)); q.ph = fr / 4;
  } else if (state === "land") {   // 0 = the knees take the weight, 1 = standing again
    Object.assign(q, { hx: 0.5, hy: -9.8, lean: 0.46, ax: 7.5, rx: -7.5, rt: 0.5, fh: [-11, 6], bh: [7, 13], wa: -1.72, flow: 0.2, lift: 0.55, hood: 0.3 });
    if (fr > 0) return dtMix(q, dtParams("idle", 0, "", two), dtEase(dtClamp(fr, 0, 1)));
  } else if (state === "skid") {   // 0 = leaning back on a braced leg, 1 = standing again
    Object.assign(q, { hx: -2, hy: -13, lean: -0.34, ax: 11, at: -0.35, rx: -5, fh: [-11, 7], bh: [10, 3], wa: -1.8, flow: -0.5, lift: 0.15, hood: 0.3, ph: 0.3 });
    if (fr > 0) return dtMix(q, dtParams("idle", 0, "", two), dtEase(dtClamp(fr, 0, 1)));
  } else if (state === "front") {  // facing the player, half-way round a turn: 0 standing, 1 low and fast, 2 in the air
    Object.assign(q, { ax: 4, rx: -4, fh: [-9, 12], bh: [8, 11] });
    if (fr >= 2) { q.ay = -6; q.ry = -4; q.lift = 0.4; } else if (fr >= 1) { q.hy = -14.5; q.ay = -3; q.flow = 0.5; }
  } else if (state === "dash") {
    const [a, b, k] = dtKey(DT_DASH, fr); Object.assign(q, dtMix(a, b, k)); q.ph = fr / 5;
  } else if (state === "guard") {
    const b = Math.sin(fr * 3.14); Object.assign(q, { hx: -1, hy: -14.2 + b * 0.3, lean: -0.08, ax: 7, rx: -7.5, fh: [11, -3 + b * 0.5], bh: [8, 2 + b * 0.4], wa: 0.12 + b * 0.02, flow: 0.05 + b * 0.05, ph: fr / 2 });
  } else if (state === "parry") {   // thrown into the blow, then held
    const k = dtEase(dtClamp(fr, 0, 1)); Object.assign(q, { hx: dtLerp(2, 0.5, k), hy: -13.8, lean: dtLerp(0.32, 0.12, k), ax: 9, rx: -8.5, rt: 0.35, fh: [dtLerp(17, 13.5, k), dtLerp(-5, -3, k)], bh: [dtLerp(10, 9, k), dtLerp(0, 2, k)], wa: dtLerp(0.3, 0.1, k), flow: dtLerp(0.9, 0.5, k), hood: dtLerp(-0.2, 0.05, k) });
  } else if (state === "hurt") {
    const air = fr >= 2, k = dtEase(dtClamp(fr - (air ? 2 : 0), 0, 1));   // k: from the blow (0) to finding his feet (1)
    Object.assign(q, { hx: dtLerp(-2.5, -1, k), hy: dtLerp(-14, -15, k), lean: dtLerp(-0.42, -0.16, k), ax: 6.5, at: dtLerp(-0.4, 0, k), rx: -6.5, fh: [dtLerp(-9, -10, k), dtLerp(4, 9, k)], bh: [dtLerp(11, 9, k), dtLerp(-4, 4, k)], wa: dtLerp(-1.55, -1.85, k), flow: dtLerp(-0.9, -0.3, k), hood: dtLerp(0.5, 0.15, k), ph: dtLerp(0.32, 0.18, k) });
    if (air) { q.ay = -5; q.ry = -2.5; q.ax = 7; q.lift = 0.3; }
  } else if (state === "atk") {
    const t = (fr + 0.5) / 8, v2 = v || "h", H = DT_HAND[v2] || DT_HAND.h;
    q.fh = [0, 1].map(i => dtPhase(t, H[0][i], H[1][i], DT_HOME[i], back));
    const k = t < 0.2 ? 0 : t < 0.62 ? dtEase((t - 0.2) / 0.42) : back ? 1 - dtEase((t - 0.62) / 0.38) : 1;   // how far into the strike
    const wind = t < 0.2 ? dtEase(t / 0.2) : t < 0.62 ? 1 - k : 0, pierce = v2[0] === "p", up = v2 === "u" || v2 === "pu";
    q.lean = dtLerp(0.05, pierce ? 0.42 : up ? -0.08 : 0.34, k) - wind * (pierce ? 0.12 : up ? -0.3 : 0.22);
    q.hx = k * (pierce ? 4.5 : 3) - wind * 2; q.hy = -16 + wind * (up ? 3.5 : 1.6) + k * (up ? -0.4 : 2);
    q.ax = 4.6 + 5.5 * k; q.ay = t < 0.62 ? -2.2 * Math.sin(k * Math.PI) : 0; q.rx = -5 - 2.5 * k; q.rt = 0.6 * k;
    q.bh = two ? [q.fh[0] - 3.5, q.fh[1] + 2] : [7 - 14 * k + wind * 2, 9.5 - wind * 5];   // the free hand points the way, then is thrown back
    q.flow = 0.15 - wind * 0.35 + k * 0.75; q.lift = k * (up ? -0.3 : 0.12); q.ph = t; q.hood = wind * 0.1 - k * 0.14;
    q.wa = dtWAng({ k: v2[0] === "p" ? "spear" : "sword" }, v2, t, back);
  } else if (state === "charge") {   // the sword drawn far back, both hands on it, gathering strength: 0 = begun, 1 = ready
    const k = dtEase(dtClamp(fr, 0, 1)); Object.assign(q, { hx: -2.2 * k, hy: dtLerp(-16, -12.6, k), lean: dtLerp(0.02, -0.2, k), ax: dtLerp(4.6, 8.5, k), rx: dtLerp(-5, -8.5, k), fh: [dtLerp(-10.5, -12, k), dtLerp(11, 1, k)], bh: [dtLerp(5, -4, k), dtLerp(9, 4, k)], wa: dtLerp(-2.06, -2.3, k), flow: dtLerp(0.1, 0.6, k), lift: 0.35 * k, ph: 0.2 + k * 0.4, hood: 0.1 * k });
  } else if (state === "plunge") {
    Object.assign(q, { hy: -17.5, lean: 0.24, ax: 5.5, ay: -8, rx: -3.5, ry: -6.5, rt: 0.9, at: 0.2, fh: [6, -11 + fr * 3], bh: two ? [4, -9 + fr * 3] : [3, -8 + fr * 3], wa: 3, flow: 0.1, lift: 1.15, ph: fr / 2, hood: 0.2 });
  }
  return q;
}
function dtBones(q) {   // what follows from a pose: shoulders, head, hands
  const S = [q.hx + Math.sin(q.lean) * 14.5, q.hy - Math.cos(q.lean) * 14.5];
  q.H = [q.hx, q.hy]; q.S = S; q.head = [S[0] + Math.sin(q.lean * 0.8) * 4 + 0.6, S[1] - 7.5];
  const arm = (x, y) => { const d = Math.hypot(x, y), m = 18.6; return d > m ? [x * m / d, y * m / d] : [x, y]; }, A = arm(...q.fh), B = arm(...q.bh);
  q.armF = [S[0] - 0.5 + A[0], S[1] + 1.6 + A[1]]; q.armB = [S[0] + 0.5 + B[0], S[1] + 1.6 + B[1]]; q.hand = q.armF;
  return q;
}
const dtPose = (state, fr, v, two, back) => dtBones(dtParams(state, fr, v, two, back));

// ----- drawing -----
function dtArm(c, sx, sy, tx, ty, back) {
  const L = 9.6, dx = tx - sx, dy = ty - sy, d = Math.min(Math.hypot(dx, dy) || 1, 2 * L - 0.2), a = Math.atan2(dy, dx), h = Math.sqrt(Math.max(0.5, L * L - d * d / 4)) * (dx < 0 ? 1 : 1);
  const x1 = sx + Math.cos(a) * d, y1 = sy + Math.sin(a) * d, side = Math.cos(a) < -0.25 && dy > -4 ? -0.55 : 1;   // an arm held behind him bends the other way: the elbow points back
  const ex = sx + Math.cos(a) * d / 2 - Math.sin(a) * h * side, ey = sy + Math.sin(a) * d / 2 + Math.cos(a) * h * side, cl = back ? DT.robe : DT.cloak;
  lcBone(c, sx, sy, ex, ey, 3.3, 2.5, cl); lcBone(c, ex, ey, x1, y1, 2.7, 1.8, cl); lcDot(c, ex, ey, 2.3, cl[1]);
  const ux = (x1 - ex) / L, uy = (y1 - ey) / L;
  if (!back) { lcLine(c, [ex - uy * 2.2 + ux * 2, ey + ux * 2.2 + uy * 2, ex + uy * 2.2 + ux * 2, ey - ux * 2.2 + uy * 2], DT.cloak[2], 0.7); lcLine(c, [sx - 2.6, sy + 3.4, sx + 2.8, sy + 4.2], DT.red[1], 1.1); }   // bracer and the band round his arm
  lcLine(c, [x1 - ux * 3.2 - uy * 1.9, y1 - uy * 3.2 + ux * 1.9, x1 - ux * 3.2 + uy * 1.9, y1 - uy * 3.2 - ux * 1.9], DT.red[1], 1.2);   // the cuff
  lcDot(c, x1, y1, 1.9, DT.bare ? DT.skin[1] : DT.boot[2]); if (!back) lcDot(c, x1 - 0.4, y1 - 0.5, 0.8, DT.bare ? DT.skin[2] : DT.cloak[2]);
}
function dtLeg(c, hx, hy, fx, fy, tip, front) {   // hip and foot are given, the knee bends forward
  const L = 9, ax = fx - Math.sin(tip) * 1.6, ay = fy - 1.7 - Math.sin(Math.max(0, tip)) * 2.4, dx = ax - hx, dy = ay - hy, d = Math.min(Math.hypot(dx, dy) || 1, 2 * L - 0.1), a = Math.atan2(dy, dx), h = Math.sqrt(L * L - d * d / 4);
  const ex = hx + Math.cos(a) * d, ey = hy + Math.sin(a) * d, kx = hx + Math.cos(a) * d / 2 + Math.sin(a) * h, ky = hy + Math.sin(a) * d / 2 - Math.cos(a) * h, col = front ? DT.robe : [DT.robe[0], DT.robe[0], DT.robe[1]];
  lcBone(c, hx, hy, kx, ky, 3.1, 2.5, col); lcBone(c, kx, ky, ex, ey, 2.5, 2, [DT.boot[0], DT.boot[1], DT.boot[2]]); lcDot(c, kx, ky, 2.5, col[1]);
  if (front) lcLine(c, [kx - 2, ky + 2.2, kx + 2.4, ky + 1.6], DT.boot[2], 0.8);
  c.save(); c.translate(ex, ey); c.rotate(tip * 0.9);   // the boot
  lcPoly(c, [-2.3, -2.4, 2.1, -2.4, 3, -0.6, 6, 0.5, 5.9, 1.7, -2.6, 1.7], DT.boot[1]); lcLine(c, [2, -1.8, 3, -0.5, 5.8, 0.6], DT.boot[2], 0.7); lcLine(c, [-2.5, 1.4, 5.6, 1.4], DT.red[0], 0.6);
  c.restore();
}
// The ribbon of the sash where nothing moves it (menus and portraits). In the game it is live cloth: drawScarf in motion.js
function dtRibbon(c, q) {
  const f = q.flow, calm = f < 0.4 && f > -0.4, side = calm ? 1 : -1, [x0, y0] = q.tie, top = [], bot = [];
  for (let i = 0; i <= 9; i++) { const u = i / 9, x = x0 + side * u * (calm ? 21 : 15 + 12 * Math.abs(f)), y = Math.min(-0.5, y0 + (calm ? u * 15 : u * (10 - 7 * f)) + Math.sin(u * 7.5 + q.ph * 6.283) * (0.5 + u * 1.9)), w = 1.5 * (1 - u * 0.6); top.push(x, y - w); bot.unshift(x, y + w); }
  lcPoly(c, top.concat(bot), DT.scarf[1]); lcLine(c, top, DT.scarf[2], 0.7); lcLine(c, bot, DT.scarf[0], 0.8);
}
// A tail of the coat: from the belt to a torn end, bending as the air takes it. Returns its end.
function dtTail(c, x0, y0, w0, x1, y1, w1, bend, cols, trim) {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2, a = Math.atan2(y1 - my, x1 - mx), nx = -Math.sin(a), ny = Math.cos(a), P = (u, v) => [x1 + Math.cos(a) * u + nx * v, y1 + Math.sin(a) * u + ny * v];
  const E = [P(-3, w1), P(0.6, w1 * 0.72), P(-2.4, w1 * 0.3), P(2.2, -w1 * 0.1), P(-1.8, -w1 * 0.5), P(-0.2, -w1 * 0.95), P(-4, -w1)];
  lcPoly(c, [x0 + w0, y0, x0 - w0, y0, mx - (w0 + w1) * 0.52, my, ...E[0], ...E[1], ...E[2], ...E[3], ...E[4], ...E[5], ...E[6], mx + (w0 + w1) * 0.52, my], cols[1]);
  lcPoly(c, [x0 - w0 * 0.1, y0, x0 - w0, y0, mx - (w0 + w1) * 0.52, my, ...E[0], ...E[1], mx - w1 * 0.1, my], cols[0]);
  lcLine(c, [x0 + w0 * 0.55, y0 + 2, mx + w1 * 0.45, my, ...P(-3, -w1 * 0.55)], cols[2], 0.7);
  if (trim) { lcLine(c, [...E[0], ...E[1], ...E[2], ...E[3]], DT.red[1], trim); lcLine(c, [...E[3], ...E[4], ...E[5]], DT.red[0], trim); }
}
function dtCoat(c, q, wob, far) {   // far: the half of the coat behind his legs
  const { H } = q, f = q.flow, up = q.lift, N = 6, hemY = Math.min(-2.2, H[1] + 14), back = Math.min(q.ax, q.rx) - H[0] + 5, fore = Math.max(q.ax, q.rx) - H[0] - 4.6, E = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), b = 1 - u, root = -4.6 + u * 9.2, len = hemY - H[1] + (i % 2 ? 1 : -0.6) + b * 1.2;
    let x = H[0] + root * 2.15 - f * (3.5 + b * 9) + wob(i * 1.3, 0.9 + Math.abs(f) * 0.9) + b * Math.min(0, back) * 0.55 + u * Math.max(0, fore) * 0.6 + Math.sign(root) * Math.max(0, up) * (2 + Math.abs(root) * 0.7);
    let y = H[1] + len - Math.max(0, f) * (1.2 + b * 4.2) - Math.max(0, up) * (5 + b * 4.5) + Math.min(0, f) * u * 2 + wob(i + 2, 0.5) + Math.max(0, -up) * 1.5;
    E.push([x, Math.min(-0.4, y)]);
  }
  q.hm = [E[0][0], E[5][0], Math.min(-1.5, (E[0][1] + E[2][1] + E[5][1]) / 3)];
  if (far) { for (const i of [0, 2, 4]) dtTail(c, H[0] - 4 + i * 1.6, H[1] - 1, 2.8, E[i][0] - 1.5 - f, E[i][1] + 1, 3, -f * 1.4 + wob(i, 0.6), [DT.cloak[0], DT.cloak[0], DT.cloak[1]], 0); return; }
  const K = (a, b, k) => [dtLerp(H[0] + a, E[b][0], k), dtLerp(H[1], E[b][1], k)];   // the whole skirt of it, as far down as the knees
  lcPoly(c, [H[0] - 5.2, H[1] - 2, H[0] + 5.2, H[1] - 2, ...K(5.5, 5, 0.58), ...K(1, 3, 0.66), ...K(-1, 2, 0.6), ...K(-5.5, 0, 0.62)], DT.robe[0]);
  for (const i of [0, 5, 1, 4, 2, 3]) dtTail(c, H[0] - 4.2 + i * 1.68, H[1] - 1, 2.3, E[i][0], E[i][1], 2.7, -f * 1.6 + wob(i + 1, 0.7) + (i - 2.5) * 0.5, i < 2 ? [DT.robe[0], DT.robe[0], DT.robe[1]] : DT.robe, i === 0 || i === 4 ? 1.1 : i === 2 ? 0.8 : 0);
}
function dtSash(c, q, wob) {
  const { H } = q, f = q.flow, up = Math.max(0, q.lift);
  lcPoly(c, [H[0] - 5.5, H[1] - 3.8, H[0] + 5.5, H[1] - 3.2, H[0] + 5.3, H[1] - 0.6, H[0] - 5.3, H[1] - 1.2], DT.red[1]); lcLine(c, [H[0] - 5.4, H[1] - 3.7, H[0] + 5.4, H[1] - 3.1], DT.red[2], 0.8); lcLine(c, [H[0] - 5.2, H[1] - 1, H[0] + 5.2, H[1] - 0.5], DT.red[0], 0.7);
  for (const [x, l, w, i] of [[0.9, 12.5, 1.5, 0], [3.4, 9.5, 1.3, 1]]) {   // its two long ends, in front
    const x0 = H[0] + x, y0 = H[1] - 1.4, x1 = x0 + 0.6 + i * 1.2 - f * (3 + i) + wob(i, 0.9), y1 = y0 + l - up * 6 - Math.max(0, f) * 1.4, mx = (x0 + x1) / 2 + wob(i + 1, 0.5), my = (y0 + y1) / 2;
    lcPoly(c, [x0 - w * 0.7, y0, x0 + w * 0.8, y0, mx + w, my, x1 + w, y1 - 1.4, x1 + 0.2, y1 - 2.6, x1 - w, y1 + 0.6, mx - w, my], DT.red[1]); lcLine(c, [x0 + w * 0.3, y0 + 1, mx + w * 0.4, my, x1 + w * 0.4, y1 - 2.4], DT.red[2], 0.6); lcLine(c, [x0 - w * 0.6, y0 + 1, mx - w * 0.8, my, x1 - w * 0.8, y1 - 0.4], DT.red[0], 0.7);
  }
  lcPoly(c, [H[0] + 0.2, H[1] - 4.2, H[0] + 4, H[1] - 4, H[0] + 4.2, H[1] - 0.4, H[0] + 0.4, H[1] - 0.6], DT.red[1]); lcLine(c, [H[0] + 0.4, H[1] - 4, H[0] + 3.8, H[1] - 3.8], DT.red[2], 0.7); lcLine(c, [H[0] + 2.2, H[1] - 3.4, H[0] + 1.8, H[1] - 1], DT.red[0], 0.7);   // the knot
}
function dtDraw(c, q, still) {
  const { H, S, head } = q, f = q.flow, up = Math.max(0, q.lift), wob = (i, a) => Math.sin(q.ph * 6.283 + i * 0.9) * a;
  if (still) dtRibbon(c, q);
  {   // the torn back of the mantle, over his shoulder blades
    const s = 2 + f * 6.5, y = S[1] + 12 - Math.max(0, f) * 3.5 - up * 6;
    lcPoly(c, [S[0] + 1, S[1] - 1, S[0] - 7, S[1] + 0.5, S[0] - 9 - s * 0.7, y - 3 + wob(1, 0.8), S[0] - 10.5 - s, y + 1.5 + wob(1, 1), S[0] - 7.5 - s * 0.7, y - 1 + wob(2, 0.8), S[0] - 7 - s * 0.8, y + 4 + wob(2, 1), S[0] - 4.6 - s * 0.4, y + 0.5, S[0] - 3.4 - s * 0.4, y + 3 + wob(3, 0.8), H[0] + 1, H[1] - 5], DT.cloak[0]);
    lcLine(c, [S[0] - 9 - s * 0.7, y - 3 + wob(1, 0.8), S[0] - 10.5 - s, y + 1.5 + wob(1, 1), S[0] - 7.5 - s * 0.7, y - 1 + wob(2, 0.8), S[0] - 7 - s * 0.8, y + 4 + wob(2, 1), S[0] - 4.6 - s * 0.4, y + 0.5], DT.red[1], 0.9);
  }
  dtCoat(c, q, wob, 1);
  dtLeg(c, H[0] - 1.2, H[1], q.rx, q.ry, q.rt, 0); dtLeg(c, H[0] + 1.2, H[1], q.ax, q.ay, q.at, 1);
  dtCoat(c, q, wob, 0);
  // the body, with its straps
  lcPoly(c, [S[0] - 5.6, S[1] + 1, S[0] + 5.2, S[1] + 1, H[0] + 5, H[1] - 2, H[0] - 5, H[1] - 2], DT.robe[1]); lcPoly(c, [S[0] - 5.6, S[1] + 1, S[0] - 1.4, S[1] + 1, H[0] - 1.6, H[1] - 2, H[0] - 5, H[1] - 2], DT.robe[0]);
  lcLine(c, [S[0] + 4.8, S[1] + 3, H[0] + 4.7, H[1] - 4], DT.robe[2], 0.8);
  lcLine(c, [S[0] - 3, S[1] + 4, H[0] + 3.6, H[1] - 4.4], DT.red[1], 1.3); lcLine(c, [S[0] + 4, S[1] + 4, H[0] - 3.4, H[1] - 4.4], DT.red[0], 1.1);
  dtSash(c, q, wob);
  dtArm(c, S[0] + 2.4, S[1] + 2.2, q.armB[0], q.armB[1], 1);   // the far arm, in front of his chest, under the mantle
  // the mantle: a wide torn layer with a crimson edge, a shorter one on it, and the folds at the neck
  lcPoly(c, [S[0] - 10.4, S[1] + 1.6, S[0] - 5.4, S[1] - 3.4, S[0] + 4, S[1] - 3.4, S[0] + 9.6, S[1] + 1.2, S[0] + 9.2, S[1] + 5, S[0] + 6.2, S[1] + 3.6, S[0] + 4.6, S[1] + 7, S[0] + 1.4, S[1] + 4.6, S[0] - 0.6, S[1] + 7.6, S[0] - 3, S[1] + 5, S[0] - 6, S[1] + 8.2, S[0] - 7.6, S[1] + 4.8, S[0] - 12, S[1] + 6.4], DT.cloak[1]);
  lcPoly(c, [S[0] - 10.4, S[1] + 1.6, S[0] - 7, S[1] - 1.6, S[0] - 5, S[1] + 6, S[0] - 6, S[1] + 8.2, S[0] - 7.6, S[1] + 4.8, S[0] - 12, S[1] + 6.4], DT.cloak[0]);
  lcLine(c, [S[0] + 9.2, S[1] + 5, S[0] + 6.2, S[1] + 3.6, S[0] + 4.6, S[1] + 7], DT.red[0], 1); lcLine(c, [S[0] - 3, S[1] + 5, S[0] - 6, S[1] + 8.2, S[0] - 7.6, S[1] + 4.8, S[0] - 12, S[1] + 6.4, S[0] - 10.4, S[1] + 2], DT.red[1], 1.2);
  dtArm(c, S[0] - 3.4, S[1] + 3, q.armF[0], q.armF[1], 0);   // the sword arm, out from under the upper layer
  lcPoly(c, [S[0] - 9, S[1] + 1.8, S[0] - 5, S[1] - 4, S[0] + 3.8, S[1] - 4, S[0] + 7.6, S[1] + 0.2, S[0] + 5, S[1] + 1.8, S[0] + 2.4, S[1] + 3.4, S[0] - 0.6, S[1] + 2.4, S[0] - 3.4, S[1] + 4.2, S[0] - 5.6, S[1] + 2.2], DT.cloak[1]);
  lcLine(c, [S[0] - 8, S[1] + 1.4, S[0] - 5.6, S[1] + 2, S[0] - 3.4, S[1] + 4, S[0] - 0.6, S[1] + 2.2, S[0] + 2.4, S[1] + 3.2, S[0] + 7.2, S[1] + 0.3], DT.cloak[0], 0.9); lcLine(c, [S[0] - 8.4, S[1] + 1, S[0] - 4.8, S[1] - 3.2], DT.cloak[2], 1);
  lcLine(c, [S[0] - 5.6, S[1] - 0.8, S[0] - 1, S[1] + 1.2, S[0] + 5.2, S[1] - 1.2], DT.cloak[2], 0.9); lcLine(c, [S[0] - 4.6, S[1] - 2.6, S[0], S[1] - 0.8, S[0] + 4.6, S[1] - 2.8], DT.cloak[2], 0.8);
  const A = { S, H, head, hm: q.hm, wob, flow: f };
  if (DT.on) DT.on(c, A, 0);
  // the hood: tall and pointed; in the dark of it one eye (a cloak with a bare head, src/skins2.js, takes it off)
  if (DT.bare) { dtBare(c, A); return; }
  const [hx, hy] = head, hb = q.hood || 0, tx = hx - 3.4 + hb * 9 - Math.max(0, f) * 1.6, ty = hy - 22 + Math.abs(hb) * 1.5, mx = hx - 3 + hb * 3;
  lcPoly(c, [hx - 5.2, hy + 6, hx - 5.5, hy - 0.5, hx - 4.4, hy - 7, mx - 0.9, hy - 14, tx - 0.6, ty, tx + 0.8, ty - 0.2, mx + 2.9, hy - 13.4, hx + 3, hy - 6, hx + 5.2, hy - 1.4, hx + 4.7, hy + 2, hx + 4.7, hy + 7.6, hx + 3.4, hy + 8.4, hx + 2, hy + 6.2], DT.cloak[1]);
  lcPoly(c, [hx - 5.2, hy + 6, hx - 5.5, hy - 0.5, hx - 4.4, hy - 7, mx - 0.9, hy - 14, tx - 0.6, ty, mx + 0.5, hy - 12, hx - 2.2, hy - 5, hx - 2.8, hy + 4], DT.cloak[0]);
  lcLine(c, [tx + 0.5, ty + 0.4, mx + 2.5, hy - 13.2, hx + 2.7, hy - 6, hx + 4.8, hy - 1.6], DT.cloak[2], 0.9); lcLine(c, [mx + 0.9, hy - 11.5, hx - 0.6, hy - 5.4, hx - 1.4, hy + 2], DT.cloak[2], 0.6);
  lcPoly(c, [hx + 0.4, hy - 2.6, hx + 3.6, hy - 3.2, hx + 4.8, hy - 1, hx + 4.2, hy + 2.6, hx + 2.8, hy + 5.4, hx + 0.6, hy + 3], "#020103");
  lcDot(c, hx + 3, hy - 0.6, 1.7, DT.eye + "38"); lcLine(c, [hx + 1.9, hy - 0.9, hx + 3.9, hy - 0.4], DT.eye, 1.25);
  lcLine(c, [hx - 5, hy + 4.6, hx - 1.6, hy + 6.2, hx + 2, hy + 5.6], DT.cloak[2], 0.9);
  if (DT.on) DT.on(c, A, 1);
}

// Dante seen from the front: only ever on screen for the middle of a turn
function dtFront(c, q) {
  const { H, S } = q, f = Math.abs(q.flow), up = Math.max(0, q.lift), hx = S[0], hy = S[1] - 7.5, hem = Math.min(-1.2, H[1] + 15.2) - up * 5, wob = (i, a) => Math.sin(q.ph * 6.283 + i * 0.9) * a;
  for (const s of [-1, 1]) for (const [x, w] of [[11 + f * 3, 3], [7, 3]]) dtTail(c, H[0] + s * 4, H[1] - 1, 2.6, H[0] + s * (x + up * 4), hem - 1 - f, w, s, [DT.cloak[0], DT.cloak[0], DT.cloak[1]], 1);
  dtLeg(c, H[0] - 2, H[1], q.rx, q.ry, 0, 0); dtLeg(c, H[0] + 2, H[1], q.ax, q.ay, 0, 1);
  for (const [i, x] of [[0, -7.4 - f], [3, 7.4 + f], [1, -3], [2, 3]]) dtTail(c, H[0] + x * 0.6, H[1] - 1, 2.5, H[0] + x * (1.1 + up * 0.3), hem + (i % 2 ? 0.8 : -0.6), 2.6, x * 0.1, DT.robe, i % 3 ? 0 : 1);
  lcPoly(c, [S[0] - 5.6, S[1] + 1, S[0] + 5.6, S[1] + 1, H[0] + 5, H[1] - 2, H[0] - 5, H[1] - 2], DT.robe[1]);
  lcLine(c, [S[0] - 4, S[1] + 4, H[0] + 4, H[1] - 4.4], DT.red[1], 1.3); lcLine(c, [S[0] + 4, S[1] + 4, H[0] - 4, H[1] - 4.4], DT.red[0], 1.1);
  q.hx -= 2; q.H = [H[0] - 2, H[1]]; dtSash(c, q, wob); q.hx += 2; q.H = H;
  lcPoly(c, [S[0] - 10, S[1] + 2, S[0] - 5, S[1] - 3.6, S[0] + 5, S[1] - 3.6, S[0] + 10, S[1] + 2, S[0] + 9, S[1] + 5.6, S[0] + 6, S[1] + 4.4, S[0] + 4, S[1] + 7, S[0], S[1] + 5, S[0] - 4, S[1] + 7, S[0] - 6, S[1] + 4.4, S[0] - 9, S[1] + 5.6], DT.cloak[1]);
  lcLine(c, [S[0] - 9.8, S[1] + 2.4, S[0] - 9, S[1] + 5.6, S[0] - 6, S[1] + 4.4, S[0] - 4, S[1] + 7, S[0], S[1] + 5, S[0] + 4, S[1] + 7, S[0] + 6, S[1] + 4.4, S[0] + 9, S[1] + 5.6, S[0] + 9.8, S[1] + 2.4], DT.red[1], 1.2);
  const L = q.armF[0] < S[0] ? [q.armF, q.armB] : [q.armB, q.armF]; dtArm(c, S[0] - 5.4, S[1] + 2.6, L[0][0], L[0][1], q.armF !== L[0]); dtArm(c, S[0] + 5.4, S[1] + 2.6, L[1][0], L[1][1], q.armF !== L[1]);
  lcPoly(c, [S[0] - 8, S[1] + 1.4, S[0] - 4.6, S[1] - 4, S[0] + 4.6, S[1] - 4, S[0] + 8, S[1] + 1.4, S[0] + 3, S[1] + 2.6, S[0], S[1] + 4.2, S[0] - 3, S[1] + 2.6], DT.cloak[1]); lcLine(c, [S[0] - 5, S[1] - 1.4, S[0], S[1] + 1.4, S[0] + 5, S[1] - 1.4], DT.cloak[2], 0.9); lcLine(c, [S[0] - 7.6, S[1] + 1.4, S[0] - 3, S[1] + 2.6, S[0], S[1] + 4, S[0] + 3, S[1] + 2.6, S[0] + 7.6, S[1] + 1.4], DT.cloak[0], 0.9);
  const A = { S, H, head: [hx, hy], hm: [H[0] - 8.6 - f, H[0] + 8.6 + f, hem], wob: () => 0, flow: 0, front: 1 };
  if (DT.on) DT.on(c, A, 0);
  if (DT.bare) { dtBare(c, A); return; }
  const t = hx - 0.6 + (q.hood || 0) * 4;
  lcPoly(c, [hx - 5.6, hy + 6.4, hx - 6.4, hy - 1, hx - 4.8, hy - 7, hx - 2.2, hy - 14, t - 0.7, hy - 22, t + 0.9, hy - 22, hx + 2.2, hy - 14, hx + 4.8, hy - 7, hx + 6.4, hy - 1, hx + 5.6, hy + 6.4, hx, hy + 8], DT.cloak[1]);
  lcPoly(c, [hx - 5.6, hy + 6.4, hx - 6.4, hy - 1, hx - 4.8, hy - 7, hx - 2.2, hy - 14, t - 0.7, hy - 22, hx - 1, hy - 10, hx - 3.6, hy - 1], DT.cloak[0]); lcLine(c, [t + 0.6, hy - 21, hx + 2, hy - 14, hx + 4.6, hy - 7, hx + 6, hy - 1], DT.cloak[2], 0.9);
  lcPoly(c, [hx, hy - 5.4, hx + 3.6, hy - 2, hx + 3.6, hy + 2.4, hx, hy + 6, hx - 3.6, hy + 2.4, hx - 3.6, hy - 2], "#020103"); lcDot(c, hx + 1.4, hy - 0.4, 1.7, DT.eye + "38"); lcLine(c, [hx + 0.5, hy - 0.6, hx + 2.4, hy - 0.2], DT.eye, 1.25);   // the one eye
  if (DT.on) DT.on(c, A, 1);
}

// A pose -> its picture, kept while it is in use (hand, shoulders and the knot of the ribbon attached). What is asked for is rounded a little, so that one moment is painted once.
const DTW = 128, DTH = 128, DTAX = 64, DTAY = 104, DT_LRU = [], DT_KEYS = Object.entries({ hx: 2, hy: 3, lean: 30, ax: 2, ay: 2, rx: 2, ry: 2, at: 5, rt: 5, flow: 8, lift: 6, hood: 12, ph: 16 });
function dtPic(par, front, still) {
  const q = {}; let key = "dt|" + (front ? "f" : "") + (still ? "s" : "");
  for (const [k, m] of DT_KEYS) { const v = Math.round((k === "ph" ? (par.ph % 1 + 1) % 1 : par[k]) * m) % (k === "ph" ? m : 1e9); q[k] = v / m; key += "," + v; }
  for (const k of ["fh", "bh"]) q[k] = par[k].map(v => { const r = Math.round(v * 2); key += "," + r; return r / 2; });
  let s = SC[key]; if (s && s.hand) return s;
  const t0 = performance.now();
  DT_LRU.push(key); if (DT_LRU.length > 560) delete SC[DT_LRU.shift()];
  dtBones(q); q.tie = [q.H[0] - 1, q.H[1] - 1.6];
  s = mkSprite(key, DTW, DTH, DTAX, DTAY, c => front ? dtFront(c, q) : dtDraw(c, q, still), LC_LOOK);
  s.hand = q.hand; s.neck = q.S; s.tie = q.tie; s.lean = q.lean; s.top = q.head[1] - 20; s.eye = [q.head[0] + 3, q.head[1] - 0.6]; DL.ms += (performance.now() - t0 - DL.ms) * 0.1; DL.at = tm;
  return s;
}
const dtSprite = (state, fr, v, two, still) => dtPic(dtParams(state, fr, v, two, still), state === "front", still);   // state, frame and style -> picture
function dtBlit(g, s, x, y, f, sc, rim) {
  g.save();
  g.translate(g === X ? wSnap(x) : x | 0, g === X ? wSnap(y) : y | 0);
  g.scale(f * (sc || DT_SC), sc || DT_SC);
  if (DT.al < 1) g.globalAlpha *= DT.al;
  if (rim) blitRim(g, s, -DTAX, -DTAY, rim, 0.8);
  blit(g, s, -DTAX, -DTAY);
  g.restore();
}

// ----- as he moves in the game -----
// Nothing here changes the play: it reads what the engine is doing and paints that moment. One pose flows into the next from wherever he is, the cloth
// follows late, and a foot that is down stays where it is. A blow, a parry or a roll shows from its first step; only the way there is drawn.
const DL = { tm: -9, q: null, from: null, t0: 0, n: 1, st: "", v: "", side: 1, fl: 0.12, fv: 0, up: 0, uv: 0, ft: null, x: 0, y: 0, ms: 1, at: 0, pic: null, ps: "" };
const DT_FLOW = { atk: 2, dash: 2, parry: 2, guard: 3, hurt: 2, jump: 3, plunge: 3, land: 2, charge: 5, skid: 4, walk: 6, run: 6, idle: 11 };   // over how many steps he flows into it
const DT_COIL = { hy: -11.5, lean: 0.35, ax: 5.5, ay: 0, rx: -5.5, ry: 0 };   // the crouch a jump springs from: seen for two steps while he is already on his way
const dtFlip = q => ({ ...q, hx: -q.hx, lean: -q.lean, ax: -q.rx, ay: q.ry, rx: -q.ax, ry: q.ay, at: 0, rt: 0, fh: [-q.fh[0], q.fh[1]], bh: [-q.bh[0], q.bh[1]], wa: -q.wa, flow: -q.flow, hood: -q.hood });
function dtFeet(q, side, dx) {   // the feet of a man who stands: they hold the ground, and step when he has gone too far from them
  const to = x => p.x + side * x * DT_SC, P = [["ax", "ay", "at"], ["rx", "ry", "rt"]];
  if (!DL.ft || Math.abs(dx) > 9) { DL.ft = P.map(([x]) => ({ w: to(q[x]), t: -1 })); return; }
  P.forEach(([x, y, tip], i) => {
    const F = DL.ft[i], O = DL.ft[1 - i], want = to(q[x]), gap = Math.abs(want - F.w);
    if (F.t < 0 && gap > 2 && (O.t < 0 || gap > 7)) { F.t = tm; F.a = F.w; }
    if (F.t >= 0) { const u = Math.min(1, (tm - F.t + 1) / (gap > 7 ? 3 : 5)); F.w = F.a + (want - F.a) * dtEase(u); q[y] = Math.min(q[y], -2.4 * Math.sin(u * Math.PI)); if (u >= 1) F.t = -1; }
    q[x] = dtClamp((F.w - p.x) * side / DT_SC, q.hx - 15, q.hx + 15);
  });
}
function dtLive(st, fr, v, two, side, air) {
  if (DL.tm === tm && DL.q && DL.st === st && DL.side === side) return DL.q;
  const dt = Math.max(0, tm - DL.tm), dx = p.x - DL.x, dy = p.y - DL.y, far = dt > 12 || Math.abs(dx) > 60; DL.tm = tm; DL.x = p.x; DL.y = p.y;
  if ((st === "walk" || st === "run") && dt && dt < 5 && Math.abs(p.vx) > 1) { const g = Math.abs(dx) / dt / Math.abs(p.vx); if (g > 0.5 && g < 1.3) DT_GRIP = Math.round((DT_GRIP + (g - DT_GRIP) * 0.25) * 200) / 200; }
  let to = dtParams(st, fr, v, two);
  if (st === "atk") to.wa = dtWAng(p.w, v, (fr + 0.5) / 8); else if (st === "plunge") to.wa = dtWAng(p.w, v, 0.45);
  if (air && (st === "atk" || st === "parry" || st === "guard" || st === "charge")) { const J = DT_JUMP[p.vy < 0 ? 1 : 3]; for (const k of ["ax", "ay", "rx", "ry", "at", "rt"]) to[k] = J[k]; to.hy = J.hy; }   // a blow in the air does not stand on it
  if (far || !DL.q) { DL.from = null; DL.ft = null; DL.fl = to.flow; DL.up = to.lift; DL.fv = DL.uv = 0; }
  else if (DL.side !== side || DL.st !== st || DL.v !== v || (st === "atk" && fr < DL.fr)) { DL.from = DL.side !== side ? dtFlip(DL.q) : DL.q; DL.t0 = tm; DL.n = (DT_FLOW[st] || 5) + (DL.side !== side ? 2 : 0); if (DL.side !== side) { DL.fl *= -1; DL.fv *= -1; } }
  const fresh = DL.st !== st; if (fresh) DL.sx = tm; DL.st = st; DL.v = v; DL.fr = fr; DL.side = side;
  if (st === "jump" && p.vy < 0 && tm - DL.sx < 3) to = dtMix(to, { ...to, ...DT_COIL }, [0.85, 0.55, 0.2][Math.max(0, tm - DL.sx)]);
  let q = to;
  if (DL.from) { const u = (tm - DL.t0 + 1) / DL.n; if (u < 1) q = dtMix(DL.from, to, dtEase(u)); else DL.from = null; }
  if (q === to) q = { ...to };
  if (air || st === "walk" || st === "run" || st === "dash" || st === "hurt") DL.ft = null; else dtFeet(q, side, dx);
  const gait = st === "walk" || st === "run" || st === "dash", wf = to.flow + (gait ? 0 : dtClamp(p.vx * side * 0.09, -0.6, 0.8)), wl = to.lift + (air ? dtClamp(p.vy * 0.03, -0.25, 0.3) : 0);
  for (let i = 0; i < Math.min(4, dt); i++) { DL.fv = (DL.fv + (wf - DL.fl) * 0.13) * 0.8; DL.fl += DL.fv; DL.uv = (DL.uv + (wl - DL.up) * 0.13) * 0.78; DL.up += DL.uv; }   // the cloth follows late, and overshoots a little
  q.flow = dtClamp(DL.fl, -1.2, 2); q.lift = dtClamp(DL.up, -0.6, 1.4);
  return DL.q = q;
}
// The picture for this frame. Where painting is slow (an old phone) a new one is made every second step only, but at once when he begins something else.
function dtShown(q, front) {
  const k = DL.st + DL.v + DL.side + (front ? 1 : 0);
  if (DL.ms > 6 && DL.pic && DL.ps === k && tm - DL.at < 2 && tm >= DL.at && DL.pic.dt === DT.id) return DL.pic;
  const s = dtPic(q, front); s.dt = DT.id; DL.pic = s; DL.ps = k; return s;
}
const dtReach = w => { const s = ws(w); return Math.max(14, (56 - s.by) * 0.62 * weaponScale(w) * DANTE_SCALE); };   // from his hand to the tip, in the picture of the game
function dtCarry(w, drop) { return -(Math.PI / 2 + Math.asin(dtClamp((drop - 2.2) / dtReach(w), 0.05, 0.9))); }   // the angle that keeps the tip of this weapon just above the ground
