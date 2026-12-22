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

function gerSpr(k, fn) {
  let s = SC[k];
  if (!s) {
    const w = GER_UW * 2, h = GER_UH * 2, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.lineCap = "round"; c.lineJoin = "round";
    c.scale(2, 2); c.translate(GER_AX, GER_AY);
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    cbCrisp(c, w, h);
    const fc = document.createElement("canvas");
    fc.width = w; fc.height = h;
    const fx2 = fc.getContext("2d");
    fx2.drawImage(cv, 0, 0);
    fx2.globalCompositeOperation = "source-atop"; fx2.fillStyle = "rgba(255,240,220,0.85)"; fx2.fillRect(0, 0, w, h);
    s = SC[k] = { cv, fl: fc, big: 1 };
  }
  return s;
}

// The anchor (body centre, lowest point of the tail) lands on (x, y).
function dsGer(s, x, y, f, k = GER_K, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  X.drawImage(flash ? s.fl : s.cv, -GER_AX, -GER_AY, GER_UW, GER_UH);
  X.restore();
}

// ===== Poses =====
// Tail: 9 absolute segment angles (screen angle: 0 forward, PI/2 down, PI backward, -PI/2 up), built with gerArc(from, to, bias).
// hy hip height above the anchor, wf wing raise (-1 down .. 1 up), ws wing sweep forward (0..1), lean torso shift, hd head tilt, mo mouth open,
// na/fa near and far arm [upper angle, forearm angle], cl claws spread, glow venom glow on the stinger, rot whole-body rotation (death), sl slump.
const gerArc = (a, b, p = 1) => Array.from({ length: 9 }, (_, i) => a + (b - a) * Math.pow(i / 8, p));
const GER_P = (() => {
  const D = { hy: 48, wf: 0.3, ws: 0, lean: 0, hd: 0, mo: 0, na: [1.15, 0.95], fa: [2.0, 2.2], cl: 0.4, glow: 0, rot: 0, sl: 0, tail: gerArc(1.35, -1.0, 1.3) };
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

// One bat wing, drawn for the right-hand side (the left one is the same drawing mirrored). phi: bone angle (negative = up), S: size.
function gerWing(c, ax, ay, phi, S) {
  const C = GER_C, L1 = 30 * S, wx = ax + Math.cos(phi) * L1, wy = ay + Math.sin(phi) * L1;
  const lens = [52, 54, 47, 35].map(v => v * S), off = [0, 0.5, 1.0, 1.5], tips = [];
  for (let i = 0; i < 4; i++) { const a = phi + off[i]; tips.push([wx + Math.cos(a) * lens[i], wy + Math.sin(a) * lens[i]]); }
  c.fillStyle = C.wd; c.beginPath(); c.moveTo(ax, ay + 2); c.lineTo(wx, wy);
  for (let i = 0; i < 4; i++) {
    c.lineTo(tips[i][0], tips[i][1]);
    if (i < 3) { const mx = (tips[i][0] + tips[i + 1][0]) / 2, my = (tips[i][1] + tips[i + 1][1]) / 2; c.lineTo(mx + (wx - mx) * 0.28, my + (wy - my) * 0.28); }
  }
  c.lineTo(ax + 1, ay + 34); c.closePath(); c.fill();
  c.fillStyle = C.w; c.beginPath(); c.moveTo(ax + 1, ay + 4); c.lineTo(wx, wy + 1);
  c.lineTo(tips[1][0], tips[1][1]); c.lineTo(tips[2][0], tips[2][1]); c.lineTo(ax + 2, ay + 28); c.closePath(); c.fill();
  c.fillStyle = C.wm; c.beginPath(); c.moveTo(ax + 2, ay + 8); c.lineTo(wx - 2, wy + 6);
  c.lineTo((tips[1][0] + wx) / 2, (tips[1][1] + wy) / 2 + 3); c.lineTo(ax + 3, ay + 24); c.closePath(); c.fill();
  ln(c, ax, ay, wx, wy, 2.4, C.wb);
  for (const t of tips) ln(c, wx, wy, t[0], t[1], 1.4, C.wb);
  rc(c, C.claw, wx - 1, wy - 2, 2, 2);
}

function gerArm(c, sx, sy, ang, q, back) {
  const C = GER_C, e = [sx + Math.cos(ang[0]) * 13, sy + Math.sin(ang[0]) * 13], h = [e[0] + Math.cos(ang[1]) * 13, e[1] + Math.sin(ang[1]) * 13];
  ln(c, sx, sy, e[0], e[1], 5, back ? C.skd : C.sk);
  ln(c, e[0], e[1], h[0], h[1], 5.4, back ? C.goldd : C.gold);                // gold bracer forearm
  ln(c, e[0] + (h[0] - e[0]) * 0.15, e[1] + (h[1] - e[1]) * 0.15, e[0] + (h[0] - e[0]) * 0.8, e[1] + (h[1] - e[1]) * 0.8, 1.2, C.goldd);
  c.fillStyle = back ? C.skd : C.sk; c.beginPath(); c.arc(h[0], h[1], 2.8, 0, 7); c.fill();
  const n = 3, a0 = ang[1];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i - 1) * (0.28 + q.cl * 0.18), L = 6 + q.cl * 5;
    ln(c, h[0], h[1], h[0] + Math.cos(a) * L, h[1] + Math.sin(a) * L, 1.5, C.claw);
  }
  return h;
}

function gerBody(c, q) {
  const C = GER_C, hy = q.hy, bx = q.lean * 0.5, hipY = -hy, shY = hipY - 22 + q.sl * 4, hx = bx + 1.5 + q.lean * 0.25 + q.sl * 2, hyd = shY - 10 + q.sl * 4;
  c.save();
  if (q.gr) c.translate(0, -Math.max(0, Math.max(...gerTailPts(q).pts.map(v => v[1]))));   // grounded poses rest on the floor line
  if (q.rot) { c.translate(0, -hy * 0.6); c.rotate(q.rot); c.translate(0, hy * 0.6); }
  const S = 1;
  // wings behind everything
  const fwd = q.ws, ph = (-0.4 - 0.75 * q.wf) * (1 - fwd) + (-0.15) * fwd, WS = (1.0 + 0.2 * fwd) * (q.wl ?? 1);
  gerWing(c, bx + 4, shY + 5, ph, WS);
  c.save(); c.translate(bx - 1, 0); c.scale(-1, 1); gerWing(c, 5, shY + 5, ph, WS); c.restore();
  // tail: the lower body
  const T = gerTailPts(q);
  for (let i = 0; i < 9; i++) {
    const a = q.tail[i], p0 = T.pts[i], p1 = T.pts[i + 1], mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, w = 11 - i * 0.85;
    c.save(); c.translate(mx, my); c.rotate(a);
    c.fillStyle = C.td; c.beginPath(); c.ellipse(0, 0.7, GER_LEN[i] / 2 + 1.8, w / 2, 0, 0, 7); c.fill();
    c.fillStyle = i % 2 ? C.t1 : C.t2; c.beginPath(); c.ellipse(0, -0.4, GER_LEN[i] / 2 + 1.4, w / 2 - 0.9, 0, 0, 7); c.fill();
    c.fillStyle = i % 2 ? C.t2 : C.t1; c.fillRect(-GER_LEN[i] / 2 + 1, -w / 2 + 1.2, GER_LEN[i] - 2.5, 1.2);
    c.restore();
  }
  // stinger
  { const e = T.pts[9], a = T.ang, sx = e[0], sy = e[1];
    c.fillStyle = C.st; c.beginPath();
    c.moveTo(sx + Math.cos(a + 1.57) * 3.2, sy + Math.sin(a + 1.57) * 3.2);
    c.quadraticCurveTo(sx + Math.cos(a) * 8 + Math.cos(a - 0.9) * 3, sy + Math.sin(a) * 8 + Math.sin(a - 0.9) * 3, T.tip[0] + Math.cos(a - 1.1) * 2, T.tip[1] + Math.sin(a - 1.1) * 2);
    c.quadraticCurveTo(sx + Math.cos(a) * 6, sy + Math.sin(a) * 6, sx + Math.cos(a - 1.57) * 3.2, sy + Math.sin(a - 1.57) * 3.2); c.fill();
    c.fillStyle = q.glow ? C.venomLt : C.claw; c.beginPath(); c.arc(T.tip[0], T.tip[1], q.glow ? 2.4 : 1.2, 0, 7); c.fill();
    if (q.glow) { c.globalAlpha = 0.45; c.fillStyle = C.venom; c.beginPath(); c.arc(T.tip[0], T.tip[1], 5, 0, 7); c.fill(); c.globalAlpha = 1; }
  }
  // the humanoid half is drawn a little larger than the sprite grid so he reads as a giant
  c.save(); c.translate(bx, hipY); c.scale(1.25, 1.25); c.translate(-bx, -hipY);
  // far arm
  gerArm(c, bx - 6, shY + 3, q.fa, q, 1);
  // torso
  pg(c, C.sk, bx - 9, shY, bx + 9, shY, bx + 7, shY + 9, bx + 5, hipY + 2, bx - 5, hipY + 2, bx - 7, shY + 9);
  pg(c, C.skd, bx - 9, shY, bx - 4, shY, bx - 3, shY + 9, bx - 4, hipY + 2, bx - 5, hipY + 2, bx - 7, shY + 9);
  ln(c, bx + 1, shY + 3, bx + 1, hipY - 2, 0.8, C.skd);
  for (let i = 0; i < 3; i++) ln(c, bx - 3, shY + 10 + i * 3.2, bx + 5, shY + 10 + i * 3.2, 0.7, C.skd);
  ln(c, bx - 7, shY + 6, bx + 7, shY + 6, 0.9, C.skl);
  pg(c, C.t1, bx - 6, hipY - 1, bx + 6, hipY - 1, bx + 7, hipY + 4, bx - 7, hipY + 4);                // armoured waist joins the tail
  ln(c, bx - 6, hipY + 1, bx + 6, hipY + 1, 1, C.t2);
  // hair, head and beard
  const sway = Math.sin(q.hd * 7) * 0.5;
  pg(c, C.hair, hx - 3, hyd - 6, hx - 10, hyd - 2, hx - 17 + sway, shY + 8, hx - 13, shY + 18, hx - 7, shY + 12, hx - 3, hyd + 5);
  pg(c, C.hairl, hx - 4, hyd - 5, hx - 9, hyd, hx - 12, shY + 6, hx - 7, hyd + 4);
  ln(c, hx, hyd + 5, bx + 1, shY, 3.4, C.sk);
  c.fillStyle = C.sk; c.beginPath(); c.ellipse(hx + 1, hyd, 5.2, 6, q.hd * 0.4, 0, 7); c.fill();
  c.fillStyle = C.hair; c.beginPath(); c.ellipse(hx, hyd - 3.6, 5.6, 3.2, q.hd * 0.4, Math.PI, 7); c.fill();
  pg(c, C.hair, hx - 3.6, hyd + 2, hx + 5, hyd + 2.5, hx + 5.2, hyd + 9, hx + 1.4, hyd + 15, hx - 2.6, hyd + 10);
  pg(c, C.hairl, hx - 2, hyd + 3, hx + 3, hyd + 3, hx + 3, hyd + 8, hx, hyd + 12);
  if (q.mo) { c.fillStyle = C.mouth; c.beginPath(); c.ellipse(hx + 3.2, hyd + 5, 2.2, 2.4 + q.mo, 0, 0, 7); c.fill(); rc(c, C.claw, hx + 2, hyd + 3.6, 2.4, 0.9); }
  rc(c, C.eye, hx + 2.6, hyd - 1.6, 2.2, 1.3); ln(c, hx + 1.6, hyd - 2.8, hx + 5.4, hyd - 2.3, 0.9, C.hair);
  // near arm
  gerArm(c, bx + 7, shY + 3, q.na, q, 0);
  c.restore();
  c.restore();
}

function mkGer(pose, fr) {
  const tab = GER_P[pose] || GER_P.idle, n = tab.length, fi = (((fr | 0) % n) + n) % n, q = tab[fi];
  return gerSpr("GE" + pose + fi, c => gerBody(c, q));
}

// ===== Spawn and entrance =====
const gerClamp = x => Math.max(44, Math.min(LW - 44, x));
const gerDm = (e, m) => e.dm * m;
const gerAir = e => (e.alt || 0) > 4;          // anything off the floor is out of reach; only a landed (or fallen) Geryon can be hit

function gerInit(e) {
  Object.assign(e, {
    ger: 1, w: 40, h: 84, mv: 0, cmb: [], cn: 0, rec: 40, am: "idle", af: 0, apT: 0, lc: "", lc2: "", alt: GER_FLY, fvy: 0, asp: 1,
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

function stepGerDead() {
  for (const z of gerDead) {
    z.t++;
    if (z.alt > 0) {
      z.vy += 0.5; z.alt = Math.max(0, z.alt - z.vy); z.rot = Math.min(1.1, z.rot + 0.03);
      if (z.alt <= 0) { z.land = z.t; SFX.land(); sh = Math.max(sh, 18); hitstop = Math.max(hitstop, 4); for (let i = 0; i < 26; i++) z.parts.push({ x: z.x + (R() - 0.5) * 60, y: G - 2, vx: (R() - 0.5) * 3.6, vy: -1 - R() * 2.6, l: 40 + R() * 40, c: R() < 0.3 ? GER_C.t1 : GER_C.dust, s: R() < 0.3 ? 2 : 1 }); }
    } else {
      const u = z.t - z.land;
      if (u === 26) { SFX.land(); sh = Math.max(sh, 7); burst(z.x, G - 4, 8, GER_C.dust); }
      if (u < 120 && u % 14 === 0) z.parts.push({ x: z.x + (R() - 0.5) * 50, y: G - 6, vx: (R() - 0.5) * 0.4, vy: -0.4 - R() * 0.5, l: 40, c: GER_C.venom, s: 1 });
    }
    for (const q of z.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.1; q.l--; if (q.y > G - 1 && q.vy > 0) { q.y = G - 1; q.vy = 0; q.vx *= 0.5; } }
    z.parts = z.parts.filter(q => q.l > 0);
  }
}

function drawGerDead() {
  for (const z of gerDead) {
    const k = GER_K;
    if (z.alt > 0) {
      const s = mkGer("fall", 0);
      X.save(); X.translate(z.x | 0, (G - z.alt) | 0); X.rotate(-z.f * z.rot); dsGer(s, 0, 0, z.f, k); X.restore();
    } else {
      const u = z.t - z.land, tw = u < 26 ? Math.sin(u * 0.9) * 1.2 * (1 - u / 26) : 0;      // settles with a small bounce
      X.fillStyle = "rgba(60,10,16,0.35)"; X.beginPath(); X.ellipse(z.x, G - 1, 40, 4, 0, 0, 7); X.fill();
      dsGer(mkGer("dead", 0), z.x + z.f * -4, G - 1 + tw, z.f, k);
    }
    for (const q of z.parts) { X.globalAlpha = Math.max(0, Math.min(1, q.l / 25)); X.fillStyle = q.c; X.fillRect(q.x | 0, q.y | 0, q.s, q.s); }
    X.globalAlpha = 1;
  }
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
