// ===== Geryon, the Fraud 5 guardian =====
// A winged, bearded giant with the lower body of a scorpion: bat wings, clawed gold bracers, a segmented red tail ending in a stinger.
// He is about twice Dante's height (GER_K). Everything about him lives here; engine.js and render.js only carry one-line hooks.
//
// Flight: he hovers (e.alt above the floor) from the moment he arrives and cannot be hit by melee while he is up there.
// He only comes down when a parry staggers him, or for the Triple Claw (he lands, swings, and takes off again).
// Stagger: 3.0 s on Normal, counted from the moment he touches the floor. Easy a little longer, Hard and Extreme a little shorter (gerStagFrames).
//
// Moves (table-driven like Minos and the Furies, see GER_M):
//   sting   Poisoned Scorpion Tail. A slow wind-up (the target is marked on the floor), then a rapid lash. High damage and 6.7 s of poison.
//           Parry (staggers him) or dodge (roll, or a jump).
//   claw    Triple Claw. He lands and swipes three times. Slow wind-up, fast swing, high damage. Parry (staggers him) or dodge.
//   slam    Ground Slam. The tail drives into the floor in front of him; a shockwave runs the whole arena and throws Dante into the air.
//           Only a jump avoids it: it cannot be parried and a roll's i-frames do not count (np + nr, like Virgil's staff slam).
//   gust    Wing Gust (special). Below 40% health he beats his wings and shoves Dante away. Needs 10 s since the last gust and
//           two other attacks in between; it is never chosen right after a stagger, so it cannot be spammed.

const GER_K = 1.3;                  // draw scale
const GER_FLY = 58;                  // hover height above the floor
const GER_PSN = 402;                 // poison: 6.7 s at 60 fps
const GER_STAG = 180;                // stagger on Normal: 3.0 s
const GER_UW = 230, GER_UH = 190, GER_AX = 115, GER_AY = 176;   // sprite canvas units and anchor (body centre, lowest point of the tail)
const GER_GUST_CD = 600;             // 10 s between gusts
const GER_C = {
  sk: "#c99a6b", skd: "#9c6c47", skl: "#e3be90", hair: "#3b2a22", hairl: "#5e4435", eye: "#ffd45a", mouth: "#4a1018",
  w: "#a52c34", wd: "#5d141c", wm: "#c7464e", wb: "#e8b0a8",
  t1: "#c8454f", t2: "#e27d86", td: "#7a1f28", st: "#3d0b12", venom: "#9be04a", venomLt: "#e2ff9a",
  gold: "#d7a64b", goldd: "#a8772c", claw: "#efe3c8", dust: "#6a5a4a"
};

let gerDead = [];

function gerSpr(k, fn) { return SC[k] || mkSprite(k, GER_UW, GER_UH, GER_AX, GER_AY, fn, CB_LOOK); }

// The anchor (body centre, lowest point of the tail) lands on (x, y).
function dsGer(s, x, y, f, k = GER_K, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  blit(X, s, -GER_AX, -GER_AY, flash);
  X.restore();
}

// ===== Poses =====
// Tail: 9 absolute segment angles (screen angle: 0 forward, PI/2 down, PI backward, -PI/2 up), built with gerArc(from, to, bias).
// hy hip height above the anchor, wf wing raise (-1 down .. 1 up), ws wing sweep forward (0..1), lean torso shift, hd head tilt, mo mouth open,
// na/fa near and far arm [upper angle, forearm angle], cl claws spread, glow venom glow on the stinger, rot whole-body rotation (death), sl slump.
const gerArc = (a, b, p = 1) => Array.from({ length: 9 }, (_, i) => a + (b - a) * Math.pow(i / 8, p));
const GER_P = (() => {
  const D = { hy: 48, wf: 0.3, ws: 0, lean: 0, hd: 0, mo: 0, na: [1.15, 0.95], fa: [2.0, 2.2], cl: 0.4, glow: 0, rot: 0, sl: 0, lie: 0, tail: gerArc(1.35, -1.0, 1.3) };
  const F = (...a) => a.map(o => Object.assign({}, D, o));
  const HOV = gerArc(1.35, -1.0, 1.3), HOV2 = gerArc(1.4, -1.2, 1.2), HOV3 = gerArc(1.3, -0.8, 1.4);
  const GND = gerArc(1.45, 3.25, 0.55);      // coiled behind him on the floor
  return {
    idle: F({ wf: 1, tail: HOV }, { wf: 0.35, tail: HOV2, hy: 49 }, { wf: -0.7, tail: HOV3, hy: 50 }, { wf: 0.1, tail: HOV2, hy: 49 }),
    fly: F({ wf: 1, lean: 5, hd: 0.1, tail: gerArc(1.6, -0.6, 1.2), na: [0.9, 0.6] }, { wf: -0.1, lean: 6, tail: gerArc(1.6, -0.6, 1.2), na: [0.9, 0.6] },
      { wf: -1, lean: 5, hd: 0.1, tail: gerArc(1.6, -0.6, 1.2), na: [0.9, 0.6] }, { wf: 0.1, lean: 6, tail: gerArc(1.6, -0.6, 1.2), na: [0.9, 0.6] }),
    // Tail strike: coil back, cock high with the venom glowing, lash down and forward, recover.
    sting: F({ wf: 0.6, lean: -4, tail: gerArc(2.3, 4.6, 1.0), na: [0.6, 0.4], hy: 52 },
      { wf: 0.9, lean: -6, tail: gerArc(3.0, 5.2, 0.9), glow: 1, na: [0.4, 0.2], hy: 56 },
      { wf: -0.3, lean: 6, hd: 0.1, tail: gerArc(0.95, 0.75, 1), glow: 1, na: [0.5, 0.4], hy: 52 },
      { wf: 0.2, lean: 3, tail: gerArc(1.1, 0.9, 1), na: [0.8, 0.7], hy: 52 }),
    // Triple claw, near arm: raise, swipe, follow through. clawb is the far arm.
    land: F({ wf: 1, hy: 52, tail: gerArc(1.5, -0.8, 1.2) }, { gr: 1, wf: 0.4, hy: 38, lean: -2, tail: GND, na: [1.0, 0.9] }, { gr: 1, wf: 0.2, hy: 36, tail: GND }),
    claw: F({ gr: 1, wf: 0.9, hy: 36, lean: -6, tail: GND, na: [-2.2, -1.6], cl: 1, hd: -0.1 }, { gr: 1, wf: 0.1, hy: 34, lean: 8, tail: GND, na: [0.2, 0.15], cl: 1, mo: 1 }, { gr: 1, wf: 0.3, hy: 35, lean: 4, tail: GND, na: [0.8, 0.5], cl: 0.8 }),
    clawb: F({ gr: 1, wf: 0.9, hy: 36, lean: -6, tail: GND, fa: [-2.3, -2.0], cl: 1, hd: -0.1 }, { gr: 1, wf: 0.1, hy: 34, lean: 8, tail: GND, fa: [0.1, 0.3], cl: 1, mo: 1 }, { gr: 1, wf: 0.3, hy: 35, lean: 4, tail: GND, fa: [0.7, 0.9], cl: 0.8 }),
    // Ground slam: tail rises overhead, cocks, plunges into the floor, stays embedded.
    slam: F({ wf: 1, hy: 52, lean: -4, tail: gerArc(2.7, 4.7, 1.0), na: [0.6, 0.4] },
      { wf: 1, hy: 56, lean: -7, tail: gerArc(4.15, 5.55, 0.9), na: [-1.2, -0.8], fa: [-2.1, -2.4], glow: 1, mo: 1 },
      { wf: -0.5, hy: 52, lean: 5, tail: gerArc(0.8, 0.55, 1), na: [0.8, 0.6], glow: 1 },
      { wf: -0.2, hy: 52, lean: 4, tail: gerArc(0.8, 0.55, 1), na: [0.9, 0.7] }),
    // Wing gust: wings gather back, thrust forward, hold.
    gust: F({ wf: 1, ws: 0, hy: 50, lean: -4, tail: HOV, na: [0.9, 0.6] },
      { wf: 0.2, ws: 1, hy: 50, lean: 4, tail: HOV2, mo: 1, na: [0.9, 0.6] },
      { wf: 0.7, ws: 0.8, hy: 50, lean: 2, tail: HOV3, mo: 1, na: [0.9, 0.6] }),
    roar: F({ wf: 1, hy: 50, lean: -4, hd: -0.25, mo: 1, tail: HOV, na: [0.2, 0.3], cl: 1 }, { wf: 0.5, hy: 50, lean: -2, hd: -0.25, mo: 1, tail: HOV2, na: [0.2, 0.3], cl: 1 }),
    // Staggered on the floor: wings sag, head down, tail slack.
    stag: F({ gr: 1, wl: 0.55, wf: -0.5, hy: 28, lean: -4, hd: 0.35, sl: 1, tail: gerArc(1.35, 3.0, 0.5), na: [1.7, 1.5], cl: 0 }, { gr: 1, wl: 0.55, wf: -0.6, hy: 27, lean: -5, hd: 0.4, sl: 1, tail: gerArc(1.35, 3.1, 0.5), na: [1.7, 1.5], cl: 0 }),
    fall: F({ wf: 1, hy: 50, lean: -3, hd: -0.3, mo: 1, tail: gerArc(1.3, 4.4, 1.1), na: [-1.9, -1.5], fa: [-2.0, -2.2], cl: 1 }),
    dead: F({ gr: 1, wl: 0.7, wf: -0.4, hy: 26, lean: 0, hd: 0.5, sl: 1, rot: 1.45, tail: gerArc(1.3, 3.0, 0.5), na: [1.8, 1.6], cl: 0 })
  };
})();

// Tail chain: returns the segment joints [x, y] (anchor-relative, up is negative) and the end angle.
const GER_LEN = [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8];
function gerTailPts(q) {
  const pts = [[q.lean * 0.5 - 1, -q.hy]];
  for (let i = 0; i < 9; i++) {
    const a = q.tail[i], p0 = pts[i];
    pts.push([p0[0] + Math.cos(a) * GER_LEN[i], p0[1] + Math.sin(a) * GER_LEN[i]]);
  }
  const a = q.tail[8], e = pts[9];
  return { pts, tip: [e[0] + Math.cos(a) * 9, e[1] + Math.sin(a) * 9], ang: a };
}
// The stinger tip of a pose frame, in sprite units (used to place the strike so it lands where the telegraph says).
function gerTip(pose, fr) { return gerTailPts(GER_P[pose][fr]).tip; }

// ===== The drawing: three layers (wings · the serpent's tail · the man), so that each can move in its own time =====
const GR = { w: "#8c1626", wm: "#b4202e", wd: "#3c0812", bone: "#e8aa8c", boned: "#a85048", sk: "#eab298", skd: "#bc7660", skl: "#f8d2b8",
  fur: "#c87840", furd: "#94502a", furl: "#e09c5c", claw: "#f4d0b4", hair: "#e6b492", haird: "#b07c60", hairl: "#f8dcc0", eye: "#ffd45a",
  t: "#8e1a28", tl: "#b4303a", td: "#4e0a14", band: "#e4a488", bandd: "#b06c5c" };
const gerPg = (c, col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };

// One wing, drawn for the far side of x = 0: a thick arm up to a hooked wrist, long pale finger bones, ragged red sail between.
function gerWing(c, ax, ay, wf, ws, S) {
  const C = GR, lift = wf * (1 - ws), reach = 1 - 0.18 * ws;
  const el = [ax + 22 * S * reach, ay - (12 + lift * 14) * S], wr = [ax + 40 * S * reach, ay - (30 + lift * 30) * S + ws * 14 * S];
  const tipA = [wr[0] + 14 * S, wr[1] - 9 * S + ws * 10];
  const fing = [[86, 6 + (-lift) * 12], [82, 34 - lift * 8], [60, 52 - lift * 16], [34, 46 - lift * 18]].map(([x, y], i) => [ax + x * S * (reach + ws * 0.04 * i), ay + (y - lift * (26 - i * 7)) * S]);
  const scal = (p, q, k) => [(p[0] + q[0]) / 2 + (wr[0] - (p[0] + q[0]) / 2) * k, (p[1] + q[1]) / 2 + (wr[1] - (p[1] + q[1]) / 2) * k];
  const sail = (col, sh) => {
    const pts = [ax, ay + 2, el[0], el[1], wr[0], wr[1]];
    for (let i = 0; i < 4; i++) {
      const f = fing[i], g = fing[i + 1] || [ax + 6 * S, ay + 30 * S], m = scal(f, g, sh);
      pts.push(f[0], f[1], (f[0] * 2 + m[0]) / 3 + 2 * S, (f[1] * 2 + m[1]) / 3 - 3 * S, (f[0] + m[0]) / 2 - 1 * S, (f[1] + m[1]) / 2 + 5 * S, m[0], m[1], (m[0] + g[0]) / 2 - 2 * S, (m[1] + g[1]) / 2 + 3 * S);
    }
    pts.push(ax + 2, ay + 26 * S);
    gerPg(c, col, pts);
  };
  sail(C.w, 0.28);
  gerPg(c, C.wm, [wr[0], wr[1] + 4, fing[1][0] - 3, fing[1][1] - 6, fing[2][0] - 1, fing[2][1] - 12, fing[2][0] - 10 * S, fing[2][1] - 6]);
  gerPg(c, C.wd, [ax + 2, ay + 4, el[0], el[1] + 3, wr[0] - 2, wr[1] + 5, wr[0] + 2, wr[1] + 24 * S, el[0] + 4, el[1] + 20 * S, ax + 6, ay + 18 * S]);
  for (let i = 0; i < 3; i++) {   // the finger bones, each a tapering double line with a pale edge
    const f = fing[i], mx = (wr[0] + f[0]) / 2 + (2 - i) * 4 * S, my = (wr[1] + f[1]) / 2 - (8 - i * 2) * S;
    c.strokeStyle = C.boned; c.lineWidth = 3.4 * S; c.beginPath(); c.moveTo(wr[0], wr[1]); c.quadraticCurveTo(mx, my, f[0], f[1]); c.stroke();
    c.strokeStyle = C.bone; c.lineWidth = 1.8 * S; c.stroke();
  }
  gerPg(c, C.bone, [wr[0], wr[1] - 2, fing[0][0] - 4, fing[0][1] - 16 * S, fing[0][0] + 5 * S, fing[0][1] - 3, fing[0][0] - 2, fing[0][1] - 6, wr[0] + 10 * S, wr[1] + 6]);   // ragged leading fringe
  c.strokeStyle = C.boned; c.lineWidth = 5.4 * S; c.beginPath(); c.moveTo(ax, ay); c.lineTo(el[0], el[1]); c.lineTo(wr[0], wr[1]); c.lineTo(tipA[0], tipA[1]); c.stroke();
  c.strokeStyle = C.bone; c.lineWidth = 2.6 * S; c.beginPath(); c.moveTo(ax, ay - 1); c.lineTo(el[0], el[1] - 1); c.lineTo(wr[0], wr[1] - 1); c.lineTo(tipA[0], tipA[1]); c.stroke();
  gerPg(c, C.bone, [tipA[0] - 2, tipA[1] - 1, tipA[0] + 7 * S, tipA[1] - 1, tipA[0] + 1, tipA[1] + 8 * S]);   // the hook
  for (const t of [0.3, 0.62]) { const x = wr[0] + (tipA[0] - wr[0]) * t, y = wr[1] + (tipA[1] - wr[1]) * t; gerPg(c, C.bone, [x - 2, y, x + 1, y - 7 * S, x + 2, y]); }
}
function gerWings(c, q) {
  const bx = q.lean * 0.5, shY = -q.hy - 22 + q.sl * 4, S = 0.92 * (q.wl ?? 1);
  c.save(); c.translate(bx - 3, 0); c.scale(-1, 1); gerWing(c, 2, shY + 6, q.wf, q.ws, S * 0.96); c.restore();
  gerWing(c, bx + 3, shY + 6, q.wf, q.ws, S);
}

// Where the tail runs for a pose: 25 points from the waist to the root of the sting, then its point. The last one is exactly
// where the old nine-link chain ended, so reach and aim are unchanged.
const GER_SEGS = 24;
function gerSpine(q) {
  const T = gerTailPts(q), P = T.pts, len = GER_LEN.reduce((a, b) => a + b, 0), out = [];
  for (let k = 0; k <= GER_SEGS; k++) {
    let d = len * k / GER_SEGS, i = 0;
    while (i < 8 && d > GER_LEN[i]) d -= GER_LEN[i++];
    const t = Math.min(1, d / GER_LEN[i]);
    out.push([P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]);
  }
  return { pts: out, tip: T.tip, ang: T.ang };
}
// The tail, drawn link over link from the sting to the waist: dark red, a pale band round every third link.
function gerTailDraw(c, pts, tip, glow) {
  const C = GR, n = pts.length - 1;
  const w = i => 17 * Math.pow(1 - i / (n + 4), 0.9) + 1.4;
  for (let i = n - 1; i >= 0; i--) {
    const a = pts[i], b = pts[i + 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), W = w(i), band = i % 4 === 1;
    c.save(); c.translate(a[0], a[1]); c.rotate(an);
    c.fillStyle = C.td; c.beginPath(); c.ellipse(L / 2, 0, L / 2 + 2.6, W / 2 + 0.9, 0, 0, 7); c.fill();
    c.fillStyle = band ? C.band : C.t; c.beginPath(); c.ellipse(L / 2, 0, L / 2 + 2, W / 2, 0, 0, 7); c.fill();
    gerPg(c, band ? C.bandd : C.td, [-1, W * 0.12, L + 1, W * 0.12, L, W * 0.48, 0, W * 0.48]);
    gerPg(c, band ? C.hairl : C.tl, [0, -W * 0.36, L, -W * 0.34, L, -W * 0.12, 0, -W * 0.14]);
    if (i < 9 && i % 2 === 0) gerPg(c, C.band, [-1, -W * 0.42, 2.4, -W * 0.46, L + 3, W * 0.34, L - 1, W * 0.44]);   // the slanting stripe round the thick of him
    c.restore();
  }
  const e = pts[n], a = Math.atan2(tip[1] - e[1], tip[0] - e[0]), P = (d, s) => [e[0] + Math.cos(a) * d - Math.sin(a) * s, e[1] + Math.sin(a) * d + Math.cos(a) * s];
  gerPg(c, C.td, [...P(-3, 4), ...P(5, 3.6), ...P(12, -1), ...P(9, -7), ...P(7, -2.4), ...P(0, -3.6)]);   // the hooked sting
  gerPg(c, C.band, [...P(-1, 2.6), ...P(5, 2), ...P(10, -1.4), ...P(9, -5.4), ...P(6, -0.8), ...P(0, 0)]);
  if (glow > 0) { c.globalAlpha = 0.5 * glow; c.fillStyle = GER_C.venom; c.beginPath(); c.arc(tip[0], tip[1], 6, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = GER_C.venomLt; c.beginPath(); c.arc(tip[0], tip[1], 2.2, 0, 7); c.fill(); }
}

// A furred arm: bare shoulder, a shaggy forearm, a great paw with pale claws.
function gerArm(c, sx, sy, ang, q, back) {
  const C = GR, e = [sx + Math.cos(ang[0]) * 14, sy + Math.sin(ang[0]) * 14], h = [e[0] + Math.cos(ang[1]) * 14, e[1] + Math.sin(ang[1]) * 14];
  ln(c, sx, sy, e[0], e[1], 7, back ? C.skd : C.sk); ln(c, sx, sy - 1.4, e[0], e[1] - 1.4, 2, back ? C.sk : C.skl);
  const fur = back ? C.furd : C.fur, a = ang[1], nx = -Math.sin(a), ny = Math.cos(a);
  ln(c, e[0], e[1], h[0], h[1], 7.4, fur); ln(c, e[0], e[1] - 1.6, h[0], h[1] - 1.6, 2, back ? C.fur : C.furl);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {   // tufts sweeping back toward the elbow
    const t = i / 5, x = e[0] + (h[0] - e[0]) * t + nx * s * 3, y = e[1] + (h[1] - e[1]) * t + ny * s * 3;
    gerPg(c, s > 0 ? C.furd : fur, [x - Math.cos(a) * 1.5, y - Math.sin(a) * 1.5, x + Math.cos(a) * 3, y + Math.sin(a) * 3, x - Math.cos(a) * 4.5 + nx * s * 3.6, y - Math.sin(a) * 4.5 + ny * s * 3.6]);
  }
  c.fillStyle = fur; c.beginPath(); c.arc(h[0], h[1], 4.6, 0, 7); c.fill();
  for (let i = 0; i < 4; i++) {
    const g = a + (i - 1.5) * (0.24 + q.cl * 0.16), m = [h[0] + Math.cos(g) * 5.6, h[1] + Math.sin(g) * 5.6], L = 3.4 + q.cl * 4.4;
    ln(c, h[0], h[1], m[0], m[1], 2.6, fur); ln(c, m[0], m[1], m[0] + Math.cos(g + 0.45) * L, m[1] + Math.sin(g + 0.45) * L, 1.6, C.claw);
  }
}

// The man from the waist up: wild hair and long beard, a bare and muscled torso. q.tr trails hair, beard and arms; q.ph ripples them.
function gerMan(c, q) {
  const C = GR, bx = q.lean * 0.5, hipY = -q.hy, shY = hipY - 22 + q.sl * 4, hx = bx + 1.5 + q.lean * 0.25 + q.sl * 2, hyd = shY - 10 + q.sl * 4;
  const tr = q.tr || 0, rp = k => Math.sin((q.ph || 0) + k) * 1.4;
  c.save(); c.translate(bx, hipY); c.rotate(q.lie || 0); c.scale(1.25, 1.25); c.translate(-bx, -hipY);   // lie: the man tipped over at the waist
  gerArm(c, bx - 8, shY + 4, [q.fa[0] + tr * 0.25, q.fa[1] + tr * 0.4], q, 1);
  // hair streaming behind
  gerPg(c, C.haird, [hx - 2, hyd - 7, hx - 9, hyd - 7, hx - 8, hyd - 3, hx - 16 - tr * 7, hyd - 3 + rp(0), hx - 11, hyd + 2, hx - 19 - tr * 9, hyd + 7 + rp(1), hx - 11, shY + 1, hx - 15 - tr * 8, shY + 11 + rp(2), hx - 7, shY + 5, hx - 3, hyd + 5]);
  // torso: broad shoulders, ridged belly, narrowing into the serpent
  gerPg(c, C.sk, [bx - 11, shY + 2, bx - 6, shY - 2, bx + 6, shY - 2, bx + 11, shY + 2, bx + 8, shY + 10, bx + 5, shY + 17, bx + 6, hipY + 3, bx - 6, hipY + 3, bx - 5, shY + 17, bx - 8, shY + 10]);
  gerPg(c, C.skd, [bx - 11, shY + 2, bx - 7, shY + 3, bx - 3.4, shY + 12, bx - 3, hipY + 3, bx - 6, hipY + 3, bx - 5, shY + 17, bx - 8, shY + 10]);
  gerPg(c, C.skl, [bx - 6.5, shY + 2.6, bx - 0.4, shY + 3.6, bx - 0.6, shY + 7.8, bx - 5, shY + 7]); gerPg(c, C.skl, [bx + 1.2, shY + 3.6, bx + 8.4, shY + 2.6, bx + 6.6, shY + 7, bx + 1.4, shY + 7.8]);
  ln(c, bx - 7, shY + 8.6, bx - 0.4, shY + 9, 0.9, C.skd); ln(c, bx + 1.2, shY + 9, bx + 7.6, shY + 8.4, 0.9, C.skd); ln(c, bx + 0.4, shY + 3, bx + 0.4, hipY, 0.8, C.skd);
  for (let i = 0; i < 3; i++) { ln(c, bx - 3, shY + 11.6 + i * 3.4, bx - 0.6, shY + 12 + i * 3.4, 0.8, C.skd); ln(c, bx + 1.4, shY + 12 + i * 3.4, bx + 4, shY + 11.6 + i * 3.4, 0.8, C.skd); rc(c, C.skl, bx + 1.4, shY + 10.2 + i * 3.4, 2.2, 1); }
  gerPg(c, C.t, [bx - 6.4, hipY, bx - 2, hipY - 3, bx + 1, hipY + 1, bx + 6.4, hipY - 2, bx + 6, hipY + 5, bx - 6, hipY + 5]); ln(c, bx - 6, hipY + 3, bx + 6, hipY, 1.4, C.band);   // skin giving way to scale
  // neck, head, the mane and the beard
  ln(c, hx, hyd + 4, bx + 0.6, shY, 4.4, C.skd);
  c.fillStyle = C.sk; c.beginPath(); c.ellipse(hx + 1, hyd, 4.8, 5.8, q.hd * 0.4, 0, 7); c.fill();
  gerPg(c, C.hair, [hx - 6, hyd + 4, hx - 10 - tr * 3, hyd - 1 + rp(3), hx - 6, hyd - 2, hx - 9 - tr * 3, hyd - 8 + rp(4), hx - 3.6, hyd - 6, hx - 3, hyd - 11 + rp(5) * 0.5, hx + 0.6, hyd - 7.4, hx + 4, hyd - 10, hx + 4, hyd - 6, hx + 8, hyd - 6.4, hx + 5.4, hyd - 3, hx + 2, hyd - 4.4, hx - 1.4, hyd - 2.4, hx - 2.6, hyd + 2]);
  ln(c, hx - 5, hyd - 4, hx + 1, hyd - 6.6, 1, C.hairl); ln(c, hx - 7, hyd, hx - 4, hyd - 3, 0.9, C.hairl);
  gerPg(c, C.haird, [hx - 2.8, hyd + 2, hx + 3, hyd + 0.8, hx + 7.6, hyd + 2, hx + 8.4 - tr * 2, hyd + 10 + rp(1) * 0.6, hx + 5, hyd + 10, hx + 4.4 - tr * 4, hyd + 20 + rp(2), hx + 1.4, hyd + 13, hx - 1.6 - tr * 5, hyd + 16 + rp(3), hx - 3, hyd + 8]);
  gerPg(c, C.hairl, [hx - 1.6, hyd + 2.4, hx + 3, hyd + 1.6, hx + 6.4, hyd + 2.4, hx + 7 - tr * 2, hyd + 9 + rp(1) * 0.6, hx + 4.4, hyd + 8.6, hx + 4 - tr * 4, hyd + 17 + rp(2), hx + 1.6, hyd + 11, hx - 0.6 - tr * 5, hyd + 14 + rp(3), hx - 1.6, hyd + 8]);
  ln(c, hx + 2, hyd + 4, hx + 3 - tr * 3, hyd + 13, 0.9, C.haird); ln(c, hx + 4.6, hyd + 3.6, hx + 5.6 - tr, hyd + 8, 0.8, C.haird);
  if (q.mo) { c.fillStyle = GER_C.mouth; c.beginPath(); c.ellipse(hx + 4, hyd + 3.8, 1.8, 1.4 + q.mo, 0, 0, 7); c.fill(); }
  rc(c, GER_C.mouth, hx + 2.4, hyd - 1.6, 2.6, 1.6); rc(c, C.eye, hx + 3, hyd - 1.3, 1.5, 1); ln(c, hx + 1.4, hyd - 3, hx + 5.8, hyd - 2.2, 1.1, C.haird);
  ln(c, hx + 5.4, hyd - 1, hx + 6.4, hyd + 1.8, 1, C.skd);
  gerArm(c, bx + 8, shY + 4, [q.na[0] + tr * 0.25, q.na[1] + tr * 0.4], q, 0);
  c.restore();
}
const gerDrop = q => q.gr ? Math.max(0, Math.max(...gerTailPts(q).pts.map(v => v[1]))) : 0;   // grounded poses rest on the floor line
// the whole of him at once: portraits, cutscenes, the death
function gerBody(c, q) {
  c.save(); c.translate(0, -gerDrop(q));
  if (q.rot) { c.translate(0, -q.hy * 0.6); c.rotate(q.rot); c.translate(0, q.hy * 0.6); }
  gerWings(c, q);
  const S = gerSpine(q);
  gerTailDraw(c, S.pts, S.tip, q.glow);
  gerMan(c, q);
  c.restore();
}

function mkGer(pose, fr) {
  const tab = GER_P[pose] || GER_P.idle, n = tab.length, fi = (((fr | 0) % n) + n) % n, q = tab[fi];
  return gerSpr("GE" + pose + fi, c => gerBody(c, q));
}

// ===== In the fight: the same three layers, moved live =====
// Kept drawings of wings and man, only the latest of them.
const GER_LRU = [];
function gerLayer(key, paint) { if (!SC[key]) { GER_LRU.push(key); if (GER_LRU.length > 220) delete SC[GER_LRU.shift()]; } return gerSpr(key, paint); }
const gerEase = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
const gerMix = (a, b, u) => { const q = {}; for (const k in a) q[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * u) : typeof a[k] === "number" && typeof b[k] === "number" ? a[k] + (b[k] - a[k]) * u : u < 0.5 ? a[k] : b[k]; return q; };
const gerStepPose = sq => { const t = GER_P[sq[0]] || GER_P.idle; return t[(sq[2] ? 0 : sq[1]) % t.length]; };
// The pose of this moment. In a move each step flows out of the one before; the step before a blow runs on into the blow,
// so the claws and the sting are already there when the damage falls.
function gerPoseNow(e) {
  const M = e.mv && GER_M[e.mv];
  if (!M || !M.sq[e.mi]) { const t = GER_P[e.am] || GER_P.idle; return t[(e.am === "idle" || e.am === "fly" ? 1 : e.af | 0) % t.length]; }
  const i = e.mi, dur = Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < (M.hit || 0) ? 0.85 : 1)));
  const cur = gerStepPose(M.sq[i]), prev = i ? gerStepPose(M.sq[i - 1]) : GER_P.idle[1];
  const lunge = (e.mv === "sting" || e.mv === "slam") && i === 2;
  const struck = e.mv === "claw" && (i === 3 || i === 6 || i === 9);   // the blow is already out: it was swung at the end of the step before
  let q = struck ? cur : gerMix(prev, cur, gerEase(e.mt / (lunge ? dur - 1 : Math.min(dur, 12))));
  if (e.mv === "claw" && (i === 2 || i === 5 || i === 8) && e.mt > dur - 6) q = gerMix(q, gerStepPose(M.sq[i + 1]), gerEase((e.mt - (dur - 6)) / 5));
  return q;
}
// move the living parts along by one step: the wing beat, the lean of a turn or climb, and each link of the tail after the last
function gerAnimate(e, q) {
  const a = e.anim || (e.anim = { at: tm - 1, beat: 0, px: e.x, py: e.y, bank: 0, tr: 0, f: e.f, turn: 0, ang: null });
  if (a.at === tm) return a;
  a.at = tm;
  const vx = Math.max(-6, Math.min(6, e.x - a.px)), vy = Math.max(-6, Math.min(6, e.y - a.py)); a.px = e.x; a.py = e.y;
  const flying = !(e.stagger > 0) && !q.gr && (e.alt || 0) > 8, calm = !e.mv || e.mv === "rise";
  a.beat += 0.12 + Math.min(0.08, Math.abs(vx) * 0.02 + Math.max(0, -vy) * 0.03);   // slow and heavy, harder when climbing
  if (e.f !== a.f) { a.was = a.f; a.f = e.f; a.turn = 12; } else if (a.turn > 0) a.turn--;
  const want = flying ? Math.max(-0.32, Math.min(0.32, vx * e.f * 0.055 + vy * 0.075)) : 0;
  a.bank += (want - a.bank) * 0.09;
  a.tr += (Math.max(-1, Math.min(1, vx * e.f * 0.3)) - a.tr) * 0.1;
  const S = gerSpine(q).pts, lunge = (e.mv === "sting" || e.mv === "slam") && (e.mi === 2 || e.mi === 3);
  const wave = flying && !lunge ? (calm ? 0.34 : 0.14) : 0;
  if (!a.ang) a.ang = S.slice(1).map((p1, i) => Math.atan2(p1[1] - S[i][1], p1[0] - S[i][0]));
  for (let i = 0; i < GER_SEGS; i++) {
    const t = i / (GER_SEGS - 1), aim = Math.atan2(S[i + 1][1] - S[i][1], S[i + 1][0] - S[i][0]) + Math.sin(a.beat * 1.15 - i * 0.42) * wave * (0.25 + t)
      - (flying && !lunge ? a.tr * 0.35 * t : 0) - vy * 0.035 * t * (flying && !lunge ? 1 : 0);
    let d = aim - a.ang[i]; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
    a.ang[i] += d * (lunge ? (e.mi === 3 ? 1 : Math.max(0.35, gerEase(e.mt / 4))) : 0.42 - 0.22 * t);   // the further down, the later it follows
  }
  return a;
}
function drawGerLive(e, y, flash) {
  const q = gerPoseNow(e), a = gerAnimate(e, q), flying = !(e.stagger > 0) && !q.gr && (e.alt || 0) > 8, free = !e.mv || e.mv === "rise";
  const wf = flying && free ? Math.sin(a.beat) * 0.9 : q.wf + (flying ? Math.sin(a.beat) * 0.12 : 0), bob = flying ? Math.cos(a.beat) * 2.6 * (free ? 1 : 0.35) : 0;
  const n = (v, s) => Math.round(v / s) * s;
  const W = Object.assign({}, GER_P.idle[0], { wf: n(wf, 0.12), ws: n(q.ws, 0.2), wl: n(q.wl ?? 1, 0.15), lean: n(q.lean, 3), hy: n(q.hy, 3), sl: n(q.sl, 0.5) });
  const Q = Object.assign({}, q, { lean: n(q.lean, 2), hy: n(q.hy, 2), hd: n(q.hd, 0.1), mo: n(q.mo, 0.5), cl: n(q.cl, 0.25), sl: n(q.sl, 0.5),
    na: q.na.map(v => n(v, 0.2)), fa: q.fa.map(v => n(v, 0.2)), tr: n(a.tr, 0.34), ph: (tm / 9 | 0) % 6 * 1.047 });
  const wings = gerLayer("GW" + [W.wf.toFixed(2), W.ws.toFixed(1), W.wl.toFixed(2), W.lean, W.hy, W.sl], c => gerWings(c, W));
  const man = gerLayer("GM" + [Q.lean, Q.hy, Q.hd.toFixed(1), Q.mo, Q.cl, Q.sl, Q.na.map(v => v.toFixed(1)), Q.fa.map(v => v.toFixed(1)), Q.tr.toFixed(2), Q.ph.toFixed(1)], c => gerMan(c, Q));
  // the tail hangs from the live waist, link after link
  const root = gerSpine(q).pts[0], pts = [root];
  const step = GER_LEN.reduce((s, v) => s + v, 0) / GER_SEGS;
  for (let i = 0; i < GER_SEGS; i++) pts.push([pts[i][0] + Math.cos(a.ang[i]) * step, pts[i][1] + Math.sin(a.ang[i]) * step]);
  const end = a.ang[GER_SEGS - 1], tip = [pts[GER_SEGS][0] + Math.cos(end) * 9, pts[GER_SEGS][1] + Math.sin(end) * 9];
  const one = (f, al) => {
    X.save(); X.globalAlpha *= al; X.translate(e.x | 0, (y + bob) | 0); X.scale(f * GER_K, GER_K); X.translate(0, -gerDrop(q));
    X.translate(0, -q.hy); X.rotate(a.bank + q.rot); X.translate(0, q.hy);
    blit(X, wings, -GER_AX, -GER_AY, flash);
    gerTailDraw(X, pts, tip, q.glow);
    blit(X, man, -GER_AX, -GER_AY, flash);
    X.restore();
  };
  if (a.turn > 0) one(a.was, a.turn / 12 * 0.7);   // turning about: one way fades as the other comes, nothing is squeezed
  one(e.f, a.turn > 0 ? 1 - a.turn / 16 : 1);
}

// ===== Spawn and entrance =====
const gerClamp = x => Math.max(44, Math.min(LW - 44, x));
const gerDm = (e, m) => e.dm * m;
const gerAir = e => (e.alt || 0) > 4;          // anything off the floor is out of reach; only a landed (or fallen) Geryon can be hit

function gerInit(e) {
  Object.assign(e, {
    ger: 1, w: 40, h: 96, mv: 0, cmb: [], cn: 0, rec: 40, am: "idle", af: 0, apT: 0, lc: "", lc2: "", alt: GER_FLY, fvy: 0, asp: 1,
    ent: 1, et: 0, ghost: 1, gCd: 0, gN: 0, ld: 0, sg: 0, gs: 0, tx: 0, whiff: 0, sx: 0, wv: 0, gp: 0
  });
  e.bossName = "Geryon";
  const side = p.x < LW / 2 ? 1 : -1;                       // flies in from the far side
  e.es = side; e.ex0 = side > 0 ? LW + 90 : -90; e.etx = gerClamp(p.x + side * 170);
  e.x = e.ex0; e.f = -side; e.y = G - e.alt - 30;
  e.ey0 = G - GER_FLY - 40;
}

// He glides in, brakes in front of Dante, then roars. Untouchable and harmless until the roar ends.
function gerEntrance(e) {
  e.mv = 0; e.ghost = 1;
  e.etx = gerClamp(p.x + e.es * 170);          // stops in front of Dante, wherever he is standing now
  const t = ++e.et, dir = Math.sign(e.etx - e.x);
  if (e.eph !== 1 && Math.abs(e.etx - e.x) > 3) {
    const sp = Math.max(1.2, Math.min(7, Math.abs(e.etx - e.x) * 0.045));
    e.x += dir * sp; e.f = dir || e.f; e.am = "fly"; e.af = (e.bt / 5 | 0) % 4;
    e.alt = GER_FLY + 14 * Math.max(0, Math.min(1, (Math.abs(e.etx - e.x) - 60) / 200));
    if (e.bt % 18 === 0) SFX.wing();
    e.y = G - e.alt; return;
  }
  if (e.eph !== 1) { e.eph = 1; e.et = 0; e.alt = GER_FLY; e.f = Math.sign(p.x - e.x) || e.f; return; }
  e.f = Math.sign(p.x - e.x) || e.f;
  e.am = "roar"; e.af = e.et > 40 ? 1 : 0; e.alt = GER_FLY + Math.sin(e.et / 6) * 1.5;
  if (e.et === 1) { SFX.roar(); sh = Math.max(sh, 10); burst(e.x, G - 6, 14, GER_C.dust); say("Geryon, the Monster of Fraud, descends upon you!"); }
  if (e.et % 14 === 0) SFX.wing();
  e.y = G - e.alt;
  if (e.et >= 78) { e.ent = 0; e.ghost = 0; e.rec = 40; e.am = "idle"; e.af = 0; e.gCd = 180; }
}

// ===== Damage helpers =====
function gerPoison(e) {
  if (!(p.psn > 0)) say("Geryon’s sting poisons you!");
  p.psn = GER_PSN; p.psnD = Math.max(1, Math.round(gerDm(e, 0.06)));
  burst(p.x, p.y - 22, 10, GER_C.venom);
}

// A hit lands on Dante if `inRange`; a parry staggers Geryon (the engine's stagger is then rescaled in gerCancel).
function gerStrike(e, inRange, mult, o) {
  if (p.hp <= 0 || !inRange) return 0;
  const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(gerDm(e, mult), Math.sign(p.x - e.x) || e.f, o);
  if (parried) {
    e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 60;
    if (!(e.stagger > 0)) staggerBoss(e, gerDm(e, mult));   // hurt() already staggers a boss that is close by
    say("Parried! Geryon staggers!");
  }
  return p.hp < hp0 ? 1 : 0;
}

// ----- Attack 1: tail sting -----
function gerStingStart(e) {
  e.tx = gerClamp(p.x);
  e.f = Math.sign(p.x - e.x) || e.f;
  SFX.hiss();
}
// The strike frame: lunge so the stinger lands exactly on the marked spot, at floor level.
function gerStingDive(e) {
  const tip = gerTip("sting", 2);
  e.lx = e.tx - e.f * tip[0] * GER_K;
  e.sx = (e.lx - e.x) / Math.max(2, Math.round(GER_M.sting.fr[2] * e.asp));
  e.ay = Math.max(8, tip[1] * GER_K);
  SFX.wing();
}
function gerStingHit(e) {
  const tip = gerTip("sting", 2), wx = e.x + e.f * tip[0] * GER_K, wy = e.y + tip[1] * GER_K;
  SFX.hit(true, false); sh = Math.max(sh, 6);
  burst(wx, G - 4, 10, GER_C.venom); burst(wx, G - 4, 6, GER_C.dust);
  const near = Math.abs(p.x - wx) < 28 && wy > p.y - 54 && wy < p.y + 12;
  if (gerStrike(e, near, 1.35) && p.hp > 0) gerPoison(e);
}

// ----- Attack 2: triple claw -----
function gerClawHit(e, n) {
  SFX.hit(true, false); sh = Math.max(sh, n === 3 ? 6 : 3);
  burst(e.x + e.f * 52, G - 30, 5, GER_C.claw);
  const dx = p.x - e.x, ok = dx * e.f > -14 && Math.abs(dx) < 84 && Math.abs(p.y - e.y) < 46;
  gerStrike(e, ok, 1.2, n === 3 ? { kb: 1.5 } : undefined);
}
function gerLand(e) { SFX.land(); sh = Math.max(sh, 7); burst(e.x - 26, G - 4, 6, GER_C.dust); burst(e.x + 26, G - 4, 6, GER_C.dust); }

// ----- Attack 3: ground slam -----
// Impact point: where the tail meets the floor, in front of him.
function gerSlamX(e) { return e.x + e.f * gerTip("slam", 2)[0] * GER_K; }
function gerSlamHit(e) {
  const ix = gerSlamX(e);
  SFX.land(); SFX.roar(); sh = Math.max(sh, 16); hitstop = Math.max(hitstop, 4);
  burst(ix, G - 4, 18, GER_C.dust); burst(ix, G - 6, 10, GER_C.venom);
  e.wv = { x: ix, t: 40 };
  gerWave(e, ix);
  // direct tail contact: high damage, cannot be parried, a roll does not clear it; only being airborne does
  if (p.hp > 0 && Math.abs(p.x - ix) < 34 && p.y > G - 10) {
    if (p.roll > 0 || p.parry > 0) { p.inv = 0; p.parry = 0; }
    const hp0 = p.hp;
    hurt(gerDm(e, 1.5), Math.sign(p.x - ix) || e.f, { np: 1 });
    if (p.hp < hp0 && p.hp > 0) gerLaunch(p);
  }
}
function gerWave(e, ix) {
  for (const s of [-1, 1]) pj.push({ x: ix, y: G - 4, vx: s * 3.6, vy: 0, dm: gerDm(e, 0.9), l: 300, rw: 12, pk: "gwave", np: 1, nr: 1, launch: 1, ge: e });
}
// A hit by the shockwave throws Dante up and back.
function gerLaunch(o) {
  p.vy = -9.5; p.vx = (o.vx ? Math.sign(o.vx) : (o.f || 1)) * 3.6; p.y = Math.min(p.y, G - 2); p.hs = Math.max(p.hs, 14);
  p.atk = 0; p.roll = 0; p.plunge = 0; p.guard = 0;
  fx.push({ x: p.x, y: p.y - 56, vx: 0, vy: -0.8, l: 36, c: GER_C.dust, t: "LAUNCHED!" });
}

// ----- Special: wing gust -----
function gerGustStart(e) {
  SFX.wing(); SFX.telegraph(); e.gCd = GER_GUST_CD; e.gN = 0;
  say("Geryon spreads his wings!");
}
function gerGustTick(e, i) {
  if (i !== 1 || p.hp <= 0 || p.grab) return;
  const d = Math.sign(p.x - e.x) || e.f;
  p.x = Math.max(12, Math.min(LW - 12, p.x + d * (p.roll > 0 ? 1.6 : 2.7)));
  if (e.mt % 5 === 0) fx.push({ x: e.x + e.f * (30 + R() * 60), y: e.y - 20 - R() * 50, vx: e.f * 4, vy: 0, l: 14, c: "#e8d8d0", t: 0 });
  if (e.mt % 12 === 0) SFX.wing();
}

// ===== Moves =====
// sq: [pose, frame] per step; fr: durations (frames, at asp 1); warn: steps that show the telegraph; lock: steps where he still turns to face Dante;
// al/as: target hover height and speed per step; mv: forward speed per step ("sx" = the dive set by gerStingDive); gap: approach distance.
const GER_M = {
  sting: { sq: [["sting", 0], ["sting", 1], ["sting", 2], ["sting", 3]], fr: [32, 34, 6, 34], warn: [0, 1], lock: 1, gap: 190, hit: 2,
    al: [50, 50, "dive", GER_FLY], as: [3, 3, 9, 2], mv: [0, 0, "sx", 0],
    ev: { 0: e => gerStingStart(e), 2: e => gerStingDive(e), 3: e => gerStingHit(e) },
    tick: (e, i) => { if (i === 0 || (i === 1 && e.mt < 16)) { e.tx = gerClamp(p.x); e.f = Math.sign(p.x - e.x) || e.f; } } },
  claw: { sq: [["land", 0], ["land", 1], ["claw", 0], ["claw", 1], ["claw", 2], ["clawb", 0], ["clawb", 1], ["clawb", 2], ["claw", 0], ["claw", 1], ["claw", 2], ["land", 2], ["land", 0]],
    fr: [34, 10, 26, 5, 10, 24, 5, 10, 22, 5, 16, 40, 30], warn: [0, 2, 5, 8], lock: 2, gap: 110, hit: 3,
    al: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, GER_FLY], as: [4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3], mv: [0, 0, 0, 0.6, 0, 0, 0.6, 0, 0, 1.1, 0, 0, 0],
    ev: { 0: e => SFX.wing(), 1: e => gerLand(e), 3: e => gerClawHit(e, 1), 6: e => gerClawHit(e, 2), 9: e => gerClawHit(e, 3), 12: e => SFX.wing() },
    tick: (e, i) => { if (i === 2 || i === 5 || i === 8) { if (e.mt < 14) e.f = Math.sign(p.x - e.x) || e.f; } } },
  slam: { sq: [["slam", 0], ["slam", 1], ["slam", 2], ["slam", 3]], fr: [26, 36, 5, 42], warn: [0, 1], lock: 2, gap: 150, hit: 2,
    al: [50, 50, "dive", "dive"], as: [3, 3, 9, 1], ev: { 0: e => { SFX.wing(); SFX.telegraph(); }, 2: e => { e.ay = Math.max(8, gerTip("slam", 2)[1] * GER_K); SFX.wing(); }, 3: e => gerSlamHit(e) },
    tick: (e, i) => { if (i < 2) e.f = Math.sign(p.x - e.x) || e.f; } },
  gust: { sq: [["gust", 0], ["gust", 1], ["gust", 2]], fr: [46, 56, 30], warn: [0], lock: 1, hit: 1,
    al: [GER_FLY, GER_FLY, GER_FLY], as: [2, 2, 2], ev: { 0: e => gerGustStart(e) }, tick: (e, i) => gerGustTick(e, i) },
  rise: { sq: [["fly", 0, 4]], fr: [40], hit: 0, al: [GER_FLY], as: [3], ev: { 0: e => SFX.wing() } }
};
const GER_C_N = [["sting"], ["claw"], ["slam"], ["sting"], ["slam", "sting"], ["claw"]];
const GER_C_R = [["sting", "sting"], ["slam", "claw"], ["claw", "slam"], ["sting", "slam"], ["claw", "sting"]];   // added once enraged (< 40% health)

function gerPick(e, ad) {
  // The special: low health, ten seconds since the last gust, two other attacks in between, and Dante close enough to be worth pushing.
  if (e.rg && e.gCd <= 0 && e.gN >= 2 && ad < 210 && !p.grab) return ["gust", "sting"];
  const pool = (e.rg ? GER_C_N.concat(GER_C_R) : GER_C_N).filter(c => !(c.length === 1 && c[0] === e.lc && e.lc2 === e.lc));
  const c = pool[(R() * pool.length) | 0];
  e.lc2 = e.lc; e.lc = c[c.length - 1];
  return [...c];
}

function gerBegin(e, name) {
  const M = GER_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.whiff = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || e.f;
  if (name !== "gust" && name !== "rise") e.gN++;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function gerEnd(e) {
  e.mv = 0; e.wu = 0;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(62 * (e.rg ? 0.75 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 24 : 0); }
}

function gerMove(e, dx, ch) {
  const M = GER_M[e.mv], i = e.mi, hit = M.hit || 0;
  const dur = Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.85 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq[i];
  if (!sq) { gerEnd(e); return; }
  e.am = sq[0]; e.af = sq[2] ? (e.mt / sq[2] | 0) : sq[1];
  e.wu = (M.warn ? M.warn.includes(i) : i < hit) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v === "sx") e.x = gerClamp(e.x + e.sx * ch);
  else if (v) e.x = gerClamp(e.x + e.f * v * ch);
  let al = M.al && M.al[i];
  if (al === "dive") al = e.ay;
  if (al != null) { const sp = (M.as && M.as[i]) || 3, d = al - e.alt; e.alt += Math.max(-sp, Math.min(sp, d)); }
  if (M.tick) M.tick(e, i);
  e.y = G - e.alt;
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) gerEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

// ===== Stagger =====
// 3.0 s on Normal (counted from touchdown). Scaled by the difficulty's parry stagger, softened so Hard and Extreme are only slightly shorter.
function gerStagFrames() {
  const r = (DIFFS[diff]?.parryStagger ?? 1.5) / 1.5;
  return Math.round(GER_STAG * (1 + (r - 1) * 0.5));
}

// Every frame of a stagger (via cancelBossMove) he drops what he was doing and falls to the floor; the timer only runs once he is down.
function gerCancel(e) {
  if (e.stagger > 0 && !e.sg) { e.sg = 1; e.gs = gerStagFrames(); e.stagger = e.gs; e.gCd = Math.max(e.gCd, 150); say("Geryon crashes to the ground!"); SFX.screech && SFX.screech(1); }
  if (e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 40; }
  if (p.grab && p.grab.e === e) p.grab = null;
  if (e.alt > 0) {
    e.fvy += 0.5; e.alt = Math.max(0, e.alt - e.fvy);
    if (e.sg) e.stagger = e.gs;                       // not counting down while he is still falling
    e.am = "fall"; e.af = 0;
    if (e.alt <= 0) { e.fvy = 0; e.ld = 20; sh = Math.max(sh, 12); SFX.land(); burst(e.x, G - 4, 16, GER_C.dust); }
  } else {
    e.fvy = 0;
    if (e.ld > 0) { e.ld--; e.am = "land"; e.af = e.ld > 10 ? 1 : 2; }
    else { e.am = "stag"; e.af = (e.bt / 24 | 0) & 1; }
  }
  e.y = G - e.alt;
}

// Melee does nothing while he is in the air.
function gerBlock(e) {
  if (!gerAir(e)) return 0;
  if (e.bt - (e.bTxt || -99) > 40) { e.bTxt = e.bt; fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.6, l: 26, c: "#cfc0c0", t: "OUT OF REACH" }); }
  return 1;
}

// ===== AI =====
function stepGer(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rg ? 0.88 : 1;
  if (e.sg) { e.sg = 0; e.ld = 0; }                                // stagger is over
  if (e.ent) { gerEntrance(e); return; }
  if (e.gCd > 0) e.gCd--;
  if (e.mv) { gerMove(e, dx, ch); return; }

  e.wu = 0; e.f = Math.sign(dx) || e.f;
  // take off again after a stagger
  if (e.alt < GER_FLY - 30 && e.rec <= 0) { gerBegin(e, "rise"); gerMove(e, dx, ch); return; }
  e.alt += Math.max(-2, Math.min(2, GER_FLY - e.alt));
  const sp = e.sp * 1.5 * ch;
  if (e.rec > 0) {
    e.rec--;
    // hover and drift: keep a loose distance from Dante, never standing still
    const want = 150, d = ad - want;
    e.x = gerClamp(e.x + e.f * Math.max(-sp, Math.min(sp, d * 0.04)) + Math.sin(e.bt / 40) * 0.25);
    e.am = Math.abs(d) > 40 ? "fly" : "idle"; e.af = (e.bt / (e.am === "fly" ? 6 : 10) | 0) % 4;
    e.y = G - e.alt + Math.sin(e.bt / 14) * 2;
    return;
  }
  if (!e.cmb.length) { e.cmb = gerPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = GER_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 200) {
    e.x = gerClamp(e.x + e.f * sp * 1.6); e.am = "fly"; e.af = (e.bt / 5 | 0) % 4; e.y = G - e.alt + Math.sin(e.bt / 14) * 2;
    return;
  }
  e.apT = 0; e.cmb.shift();
  gerBegin(e, nm);
  gerMove(e, dx, ch);
}

// ===== Death: he falls out of the sky, crashes, and dies on the ground =====
function gerDeath(e) {
  if (p.grab && p.grab.e === e) p.grab = null;
  pj = pj.filter(o => o.ge !== e);
  gerDead.push({ x: e.x, alt: e.alt, f: e.f, t: 0, vy: 0, rot: 0, land: -1, parts: [] });
  SFX.roar(); hitstop = Math.max(hitstop, 6); sh = Math.max(sh, 8);
}



// ===== Effects drawn with the boss =====
function gerFx(e, y) {
  if (e.alt > 8) {                        // shadow on the floor
    X.save(); X.globalAlpha = Math.max(0.14, 0.42 - e.alt / 330); X.fillStyle = "#000";
    X.beginPath(); X.ellipse(e.x, G - 1, 30 - Math.min(10, e.alt / 10), 4, 0, 0, 7); X.fill(); X.restore();
  }
  if (e.mv === "sting" && (e.mi === 0 || e.mi === 1 || e.mi === 2)) {     // the marked spot on the floor, locked 16 frames before the lash
    const locked = e.mi === 2 || (e.mi === 1 && e.mt >= 16), pulse = 0.5 + 0.35 * Math.sin(tm / 2);
    X.save(); X.globalAlpha = locked ? 0.55 + 0.3 * pulse : 0.22; X.strokeStyle = locked ? "#ff4a4a" : GER_C.venom; X.lineWidth = 1.5;
    X.beginPath(); X.ellipse(e.tx, G - 2, locked ? 22 : 16, 4, 0, 0, 7); X.stroke();
    if (locked) { X.beginPath(); X.moveTo(e.tx - 8, G - 2); X.lineTo(e.tx + 8, G - 2); X.moveTo(e.tx, G - 5); X.lineTo(e.tx, G + 1); X.stroke(); }
    X.restore();
  }
  if (e.mv === "slam" && e.mi <= 1) {     // where the tail will land
    const ix = gerSlamX(e), pulse = 0.5 + 0.35 * Math.sin(tm / 2);
    X.save(); X.globalAlpha = (e.mi === 1 ? 0.5 : 0.22) + 0.2 * pulse; X.strokeStyle = "#ffb04a"; X.lineWidth = 1.5;
    X.beginPath(); X.ellipse(ix, G - 2, 20, 4, 0, 0, 7); X.stroke();
    X.restore();
  }
  if (e.mv === "claw" && (e.mi === 2 || e.mi === 5 || e.mi === 8)) {      // the claw reach, a faint arc
    X.save(); X.globalAlpha = 0.18 + 0.12 * Math.sin(tm / 2); X.strokeStyle = GER_C.claw; X.lineWidth = 1.2;
    X.beginPath(); X.arc(e.x, G - 34, 84, e.f > 0 ? -0.9 : Math.PI - 0.1 - 0.9 + 0.9, e.f > 0 ? 0.5 : Math.PI + 0.9); X.stroke(); X.restore();
  }
  if (e.mv === "claw" && (e.mi === 3 || e.mi === 6 || e.mi === 9)) {      // the swipe itself
    X.save(); X.strokeStyle = "#fff4d8"; X.lineWidth = 2; X.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) { X.beginPath(); X.arc(e.x + e.f * 18, G - 54 + i * 8, 60 - i * 3, e.f > 0 ? -0.7 : Math.PI - 0.7 + 0.7 - 0.5, e.f > 0 ? 0.6 : Math.PI + 0.7); X.stroke(); }
    X.restore();
  }
  if (e.mv === "gust" && e.mi === 1) {     // wind streaks
    X.save(); X.strokeStyle = "#f0e4dc"; X.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const off = ((tm * 5 + i * 37) % 150), yy = y - 20 - ((i * 23) % 70);
      X.globalAlpha = 0.5 * (1 - off / 150);
      X.beginPath(); X.moveTo(e.x + e.f * (24 + off), yy); X.lineTo(e.x + e.f * (24 + off + 22), yy); X.stroke();
    }
    X.restore();
  }
  if (e.wv && e.wv.t > 0) {                // slam dust ring
    const u = 1 - e.wv.t / 40;
    X.save(); X.globalAlpha = 0.6 * (1 - u); X.strokeStyle = "#d8c0a0"; X.lineWidth = 2;
    X.beginPath(); X.ellipse(e.wv.x, G - 2, 12 + u * 54, 3 + u * 6, 0, 0, 7); X.stroke(); X.restore();
  }
  if (e.stagger > 0 && e.alt <= 0 && !e.ld) {   // remaining stagger bar
    const bw = 40, bx = (e.x - bw / 2) | 0, by = (y - 62) | 0;
    X.fillStyle = "#000"; X.fillRect(bx - 1, by - 1, bw + 2, 4);
    X.fillStyle = "#ffd86a"; X.fillRect(bx, by, bw * Math.min(1, e.stagger / (e.gs || 1)), 2);
  }
}

// The shockwave: a low ridge of earth racing along the floor.
function drawGerWave(o) {
  const d = Math.sign(o.vx) || 1;
  X.save();
  X.globalAlpha = 0.5; X.fillStyle = "#cdb08c";
  X.beginPath(); X.moveTo(o.x - d * 30, G); X.lineTo(o.x - d * 10, G - 10); X.lineTo(o.x + d * 4, G - 20); X.lineTo(o.x + d * 10, G); X.closePath(); X.fill();
  X.globalAlpha = 0.9; X.fillStyle = "#e8d2ae";
  X.beginPath(); X.moveTo(o.x - d * 12, G); X.lineTo(o.x - d * 2, G - 12); X.lineTo(o.x + d * 6, G - 20); X.lineTo(o.x + d * 8, G); X.closePath(); X.fill();
  X.fillStyle = GER_C.venom; X.globalAlpha = 0.7; X.fillRect((o.x + d * 4) | 0, G - 21, 2, 3);
  X.restore();
}
