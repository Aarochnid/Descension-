// ===== Minos: the marble judge of Lust (trial 10) =====
// A faceless, cracked marble statue in a draped toga, wielding a block hammer. Bespoke sprite, AI, effects and death shatter.
// Sprite (authored facing right, body centred on x = 17 so the hammer has room in front):
//   bob/lean/cr shift the body, sw sways the robe, hw phases the hem, aa = [upper, fore] angles of the hammer arm,
//   ba = [upper, fore] angles of the free arm (punch / grab / judgement), ha = hammer handle angle, cl = free hand clench (0 claw .. 1 fist),
//   hb = 1 draws the hammer arm and hammer behind the body (cocked back over the shoulder).

const MN_C = { hi: "#a8949e", lt: "#8d7681", md: "#6f5967", dk: "#523d4b", sh: "#38262f", vd: "#1b1018", crk: "#2a1822", gl: "#e8dcf6" };
const MN_K = 2.0;       // draw scale: Minos stands about 3.5 times Dante's height
const MN_CX = 17;       // body centre in pose coordinates (feet at y = 62)
const MN_HL = 17;       // hammer handle length
const MN_AL = 12;       // arm segment length (long, lanky arms)
const MN_U = 96, MN_OX = 28, MN_OY = 24;   // his own 96x96-unit canvas (the shared 64-unit one is too small for a swung hammer); pose space is shifted by (MN_OX, MN_OY)
const MN_AX = MN_CX + MN_OX, MN_AY = 62 + MN_OY;   // sprite anchor: body centre, feet

// Same snap-to-pixel + 1px outline pass as crisp(), for a canvas of N px.
function mnCrisp(c, N) {
  const d = c.getImageData(0, 0, N, N), a = d.data, T = N * N, o = new Uint8Array(T);
  for (let i = 0; i < T; i++) { o[i] = a[i * 4 + 3] > 110 ? 1 : 0; a[i * 4 + 3] = o[i] ? 255 : 0; }
  for (let i = 0; i < T; i++) if (o[i]) {
    const u = i >= N && !o[i - N], l = (i % N) > 0 && !o[i - 1], dn = i < T - N && !o[i + N], r = (i % N) < N - 1 && !o[i + 1];
    const q = u || l ? 1.45 : dn || r ? 0.6 : 1;
    if (q !== 1) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.min(255, a[i * 4 + k] * q);
  }
  for (let i = 0; i < T; i++) if (!o[i]) {
    const x = i % N, y = (i / N) | 0;
    if ((x > 0 && o[i - 1]) || (x < N - 1 && o[i + 1]) || (y > 0 && o[i - N]) || (y < N - 1 && o[i + N])) { a[i * 4] = 10; a[i * 4 + 1] = 4; a[i * 4 + 2] = 6; a[i * 4 + 3] = 255; }
  }
  c.putImageData(d, 0, 0);
}

function mnSpr(k, fn) {
  let s = SC[k];
  if (!s) {
    const N = MN_U * 2, cv = document.createElement("canvas");
    cv.width = cv.height = N;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.scale(2, 2); c.translate(MN_OX, MN_OY);
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    mnCrisp(c, N);
    const fc = document.createElement("canvas");
    fc.width = fc.height = N;
    const fx = fc.getContext("2d");
    fx.drawImage(cv, 0, 0);
    fx.globalCompositeOperation = "source-atop"; fx.fillStyle = "rgba(255,240,220,0.85)"; fx.fillRect(0, 0, N, N);
    s = SC[k] = { cv, fl: fc, big: 1 };
  }
  return s;
}

// Draw a Minos sprite: the anchor (body centre, feet) lands on (x, y).
function dsMin(s, x, y, f, k = MN_K, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  X.drawImage(flash ? s.fl : s.cv, -MN_AX, -MN_AY, MN_U, MN_U);
  X.restore();
}

const MN_P = (() => {
  const F = o => ({ bob: 0, lean: 0, cr: 0, sw: 0, hw: 0, hp: 0, aa: [1.25, 1.1], ba: [1.5, 1.7], ha: 0.3, cl: 0, hb: 0, ...o });
  const idle = [], walk = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283, s = Math.sin(a);
    idle.push(F({ bob: s * 0.45, sw: s * 1.1, hw: a, hp: s * 0.4, aa: [1.2 + s * 0.03, 1.05], ba: [1.5 + s * 0.05, 1.7 + s * 0.06], ha: 0.2 + s * 0.02 }));
    walk.push(F({ bob: -Math.abs(s) * 1.2, lean: 1.8, sw: s * 2.4, hw: a * 2, hp: s * 0.8, aa: [1.15 + s * 0.12, 1.05], ba: [1.5 - s * 0.2, 1.6 - s * 0.2], ha: 0.2 + s * 0.06 }));
  }
  // shared hammer poses (slam / grapple smash / quake)
  const raise = F({ lean: -2, aa: [-0.4, -1.2], ba: [2.2, 2.7], ha: -2.7, hb: 1 });
  const peak = F({ lean: -4, bob: -0.5, aa: [-0.2, -1.35], ba: [2.4, 2.9], ha: -2.9, hb: 1 });
  const swing = F({ lean: 2, bob: 0.5, aa: [-0.1, 0.1], ba: [2.0, 2.5], ha: -1.0 });
  const hit = F({ lean: 0, bob: 1, cr: 2, aa: [0.8, 0.55], ba: [1.0, 0.8], ha: 0.7 });
  const rec = F({ lean: 1, aa: [1.05, 0.9], ha: 0.4 });
  return {
    idle, walk,
    hurt: [F({ lean: -3, aa: [0.5, 0.2], ba: [2.3, 2.7], ha: 0.9 }), F({ lean: -4.5, cr: 1, aa: [0.7, 0.55], ba: [2.5, 2.8], ha: 1.0 })],
    // Attack 1: raise the hammer behind the shoulder, hold, swing, impact, recover
    slam: [raise, peak, swing, hit, rec],
    // Attack 2: cock the free hand back, lunge with an open claw, lift, slam down, raise the hammer, smash, recover
    grapple: [
      F({ lean: -3, ba: [2.4, 2.8], ha: 0.5 }),
      F({ lean: 6, bob: 1, ba: [-0.05, 0.0], cl: 0, ha: 0.3 }),
      F({ lean: 1, ba: [-1.1, -1.45], cl: 1, ha: 0.4 }),
      F({ lean: 5, bob: 2, ba: [0.9, 1.3], cl: 1, ha: 0.25 }),
      raise, hit, rec
    ],
    // Attack 3: both arms heave the hammer up, slam it into the floor and leave it embedded while the ceiling comes down
    quake: [
      F({ lean: -2, aa: [-0.3, -1.3], ba: [-0.8, -1.5], ha: -2.8, hb: 1 }),
      F({ lean: -5, bob: -0.5, aa: [-0.1, -1.5], ba: [-0.6, -1.7], ha: -3.0, hb: 1 }),
      F({ lean: 0, bob: 1.5, cr: 3, aa: [0.8, 0.55], ba: [0.9, 0.6], ha: 0.7 }),
      F({ lean: 1, bob: 1, cr: 1, aa: [1.0, 0.8], ha: 0.4 })
    ],
    stuck: [F({ lean: 0, bob: 1.5, cr: 3, aa: [0.8, 0.55], ba: [0.9, 0.6], ha: 0.7 }), F({ lean: 0.8, bob: 2.2, cr: 3, aa: [0.82, 0.57], ba: [0.92, 0.62], ha: 0.71, hp: 0.6 })],
    // Attack 4: the free fist cocks back, punches straight out, holds, and recovers
    punch: [
      F({ lean: -4, ba: [2.7, 3.1], cl: 1, ha: 0.25 }),
      F({ lean: 6, bob: 0.5, ba: [0.0, -0.05], cl: 1, ha: 0.3 }),
      F({ lean: 6, bob: 0.5, ba: [0.03, 0.0], cl: 1, ha: 0.3 }),
      F({ lean: 2, ba: [1.0, 1.2], cl: 0.5, ha: 0.25 })
    ],
    // Judgement: the free hand rises, palm out, while the hammer stands planted like a gavel
    judge: [
      F({ lean: -1, ba: [-0.6, -1.1], cl: 0, aa: [1.1, 1.0], ha: 0.25 }),
      F({ lean: -1, bob: -0.6, ba: [-1.3, -1.6], cl: 0, aa: [1.1, 1.0], ha: 0.25 }),
      F({ lean: 0, ba: [0.3, 0.2], cl: 0.4, aa: [1.1, 1.0], ha: 0.25 })
    ]
  };
})();

function mnPts(q) {
  const cx = MN_CX, sx = cx + q.lean, sy = 24 + q.bob + q.cr;
  const arm = (x0, y0, a) => { const ex = x0 + Math.cos(a[0]) * MN_AL, ey = y0 + Math.sin(a[0]) * MN_AL; return [x0, y0, ex, ey, ex + Math.cos(a[1]) * MN_AL, ey + Math.sin(a[1]) * MN_AL]; };
  const A = arm(sx + 3, sy + 2, q.aa), B = arm(sx - 2, sy + 2, q.ba);
  const u = [Math.cos(q.ha), Math.sin(q.ha)];
  const hd = [A[4] + u[0] * (MN_HL + 5.2), A[5] + u[1] * (MN_HL + 5.2)];
  return { cx, sx, sy, A, B, hand: [A[4], A[5]], free: [B[4], B[5]], hd, u };
}

// World position of a point of the current pose, relative to Minos's feet.
function mnWorld(e, pt) {
  return [e.x + e.f * MN_K * (pt[0] - MN_CX), e.y + MN_K * (pt[1] - 62)];
}

function mnPose(e) {
  const tab = MN_P[e.stagger > 0 ? "hurt" : e.am || "idle"] || MN_P.idle, fi = e.stagger > 0 ? 1 : e.af | 0;
  return mnPts(tab[((fi % tab.length) + tab.length) % tab.length]);
}

function mkMin(pose, fr) {
  const tab = MN_P[pose] || MN_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi];
  return mnSpr("MN" + pose + fi, c => {
    const C = MN_C, P = mnPts(q), cx = P.cx, sx = P.sx, sy = P.sy, hy = sy + 18, hx = cx + q.lean * 0.4 + q.hp;
    const stone = (a, w, col, hi) => {
      ln(c, a[0], a[1], a[2], a[3], w + 1.4, C.sh); ln(c, a[2], a[3], a[4], a[5], w + 1, C.sh);
      ln(c, a[0], a[1], a[2], a[3], w, col); ln(c, a[2], a[3], a[4], a[5], w - 0.6, col);
      if (hi) { ln(c, a[0], a[1] - 0.8, a[2], a[3] - 0.8, 0.8, C.hi); ln(c, a[2], a[3] - 0.7, a[4], a[5] - 0.7, 0.7, C.lt); }
      ln(c, a[2] - 0.8, a[3] - 1.4, a[2] + 0.7, a[3] + 1.5, 0.6, C.crk); // a crack across the elbow
    };
    // free arm: an open claw (cl = 0) or a fist (cl = 1)
    const hand = a => {
      const x = a[4], y = a[5], ang = Math.atan2(a[5] - a[3], a[4] - a[2]);
      rc(c, C.md, x - 1.7, y - 1.7, 3.4, 3.4);
      if (q.cl > 0.7) { rc(c, C.lt, x - 2.2, y - 2.2, 4.4, 4.2); rc(c, C.dk, x - 2.2, y + 0.6, 4.4, 1.3); ln(c, x - 1.8, y - 0.6, x + 1.8, y - 0.6, 0.5, C.crk); return; }
      const sp = 0.5 * (1 - q.cl) + 0.18;
      for (const k of [-1, 0, 1]) {
        const a1 = ang + k * sp, ex = x + Math.cos(a1) * 4.6, ey = y + Math.sin(a1) * 4.6;
        ln(c, x, y, ex, ey, 1.3, C.md); ln(c, ex, ey, ex + Math.cos(a1 + 0.9) * 2, ey + Math.sin(a1 + 0.9) * 2, 1, C.dk);
      }
    };
    // the hammer: thin handle, big block head with a depth face, cracked
    const hammer = () => {
      const u = P.u, nr = [-u[1], u[0]], h = P.hand, tip = [h[0] + u[0] * MN_HL, h[1] + u[1] * MN_HL], H = [tip[0] + u[0] * 5.2, tip[1] + u[1] * 5.2];
      const cn = (a, b, dx = 0, dy = 0) => [H[0] + u[0] * a + nr[0] * b + dx, H[1] + u[1] * a + nr[1] * b + dy];
      ln(c, h[0] - u[0] * 2.4, h[1] - u[1] * 2.4, tip[0] + u[0] * 1.5, tip[1] + u[1] * 1.5, 2.2, C.sh);
      ln(c, h[0] - u[0] * 2.4, h[1] - u[1] * 2.4, tip[0] + u[0] * 1.5, tip[1] + u[1] * 1.5, 1.1, C.dk);
      const quad = (col, d) => pg(c, col, ...[[-5.2, -7.2], [5.2, -7.2], [5.2, 7.2], [-5.2, 7.2]].flatMap(([a, b]) => cn(a, b, d[0], d[1])));
      quad(C.sh, [-1.7, 1.6]); quad(C.dk, [-0.8, 0.8]); quad(C.lt, [0, 0]);
      pg(c, C.hi, ...[[-5.2, -7.2], [5.2, -7.2], [5.2, -5], [-5.2, -5]].flatMap(([a, b]) => cn(a, b)));
      const c1 = cn(-1, -3.2), c2 = cn(1.5, 0.5), c3 = cn(-2, 3.4), c4 = cn(2.5, 5);
      ln(c, c1[0], c1[1], c2[0], c2[1], 0.7, C.crk); ln(c, c2[0], c2[1], c3[0], c3[1], 0.7, C.crk); ln(c, c2[0], c2[1], c4[0], c4[1], 0.6, C.crk);
    };
    const armHammer = () => {
      stone(P.A, 4.8, C.md, 1); rc(c, C.lt, P.A[4] - 2, P.A[5] - 2, 4, 4); rc(c, C.dk, P.A[4] - 2, P.A[5] + 1, 4, 1);
      hammer();
    };
    if (q.hb) armHammer();                 // cocked back: behind the body and head
    stone(P.B, 4.3, C.dk, 0);
    hand(P.B);

    // toga skirt: ragged hem, long folds
    const ys = 62, wob = k => Math.sin(q.hw + k * 1.9) * 1.1;
    const sk = k => q.sw * Math.pow(Math.max(0, (k - hy) / (ys - hy)), 1.3);
    const L = hx - 8, Rt = hx + 9, hemL = hx - 13 + sk(ys), hemR = hx + 15 + sk(ys);
    const hem = [];
    for (let k = 0; k <= 8; k++) hem.push([hemL + (hemR - hemL) * k / 8, ys - (k % 2 ? 4.5 + wob(k) : 0.2)]);
    pg(c, C.dk, L, hy - 2, Rt, hy - 2, ...hem.slice().reverse().flat());
    pg(c, C.md, hx - 1, hy - 2, Rt, hy - 2, hemR - 1, ys, hemR - 5, ys - 4.5 - wob(7), hx + 2 + sk(ys) * 0.5, ys - 1);
    pg(c, C.lt, hx + 2, hy, hx + 5, hy, hx + 8 + sk(ys) * 0.8, ys - 3, hx + 5 + sk(ys) * 0.7, ys - 3);
    for (let k = 0; k < 4; k++) { const x0 = hx - 5 + k * 4, x1 = hemL + (hemR - hemL) * (k + 0.8) / 5; ln(c, x0, hy + 1, x1, ys - 3, 0.7, C.sh); }
    ln(c, hx + 3, hy + 3, hx + 7 + sk(ys) * 0.5, ys - 8, 0.6, C.crk);
    ln(c, hx - 2, hy + 9, hx + 1, hy + 17, 0.6, C.crk);

    // torso: broad shoulders, narrow waist, a cracked, heavy chest
    pg(c, C.md, sx - 8, sy - 0.5, sx + 8, sy - 0.5, hx + 5, hy, hx - 5, hy);
    pg(c, C.dk, sx - 8, sy - 0.5, sx - 2.5, sy - 0.5, hx - 1.5, hy, hx - 5, hy);
    pg(c, C.lt, sx + 1, sy - 0.5, sx + 8, sy - 0.5, hx + 5, hy, hx + 2, hy);
    pg(c, C.hi, sx + 3, sy - 0.5, sx + 8, sy - 0.5, sx + 7.5, sy + 3, sx + 3, sy + 2);
    // toga sash across the chest
    pg(c, C.dk, sx - 6.5, sy - 0.5, sx - 1, sy - 1, hx + 7, hy + 4, hx + 1, hy + 4.5);
    pg(c, C.md, sx - 4.5, sy, sx - 1.5, sy - 0.5, hx + 5, hy + 3, hx + 2.5, hy + 3.4);
    ln(c, sx - 3, sy + 2, hx + 3, hy + 2, 0.6, C.sh);
    ln(c, sx - 1, sy + 3, sx + 1, sy + 8, 0.6, C.crk); ln(c, sx + 1, sy + 8, sx + 4.4, sy + 10, 0.6, C.crk);
    ln(c, sx + 4, sy + 1, sx + 5.4, sy + 6, 0.6, C.crk);
    rc(c, C.sh, hx - 5.5, hy - 1.5, 11, 2.2); rc(c, C.dk, hx - 5.5, hy - 1.5, 11, 1);   // belt of cloth at the waist

    // head: a faceless wedge with a crown of three blades
    rc(c, C.dk, sx - 1.2, sy - 3.4, 3.6, 4);
    const hdx = sx + 0.8, hdy = sy - 4;
    pg(c, C.md, hdx - 3.8, hdy - 5.5, hdx + 4.6, hdy - 5.5, hdx + 2.4, hdy + 1, hdx - 1.2, hdy + 1);
    pg(c, C.lt, hdx + 0.5, hdy - 5.5, hdx + 4.6, hdy - 5.5, hdx + 2.4, hdy + 1, hdx + 0.2, hdy + 1);
    pg(c, C.vd, hdx - 0.2, hdy - 3.4, hdx + 3.6, hdy - 3.4, hdx + 2.4, hdy - 0.4);     // the empty hollow where a face should be
    pg(c, C.lt, hdx - 3.8, hdy - 5.5, hdx - 5.4, hdy - 14, hdx - 1.2, hdy - 6);
    pg(c, C.hi, hdx - 1.6, hdy - 5.5, hdx + 0.6, hdy - 15.5, hdx + 2.6, hdy - 5.5);
    pg(c, C.lt, hdx + 2, hdy - 5.5, hdx + 5.8, hdy - 13, hdx + 4.6, hdy - 5.5);
    pg(c, C.dk, hdx - 1.6, hdy - 5.5, hdx - 0.5, hdy - 15, hdx - 0.2, hdy - 5.5);
    ln(c, hdx + 0.3, hdy - 5.5, hdx + 1.3, hdy - 11, 0.5, C.crk);

    if (!q.hb) armHammer();                // normal: in front of the body
    // chips along the shoulder
    rc(c, C.hi, sx + 4.4, sy - 0.8, 2, 1);
  });
}

// ===== AI =====
// Table-driven like Midas / Cleopatra. Moves (see MIN_M):
//   slam     Attack 1: hammer slammed on Dante. Dodge or parry (a parry staggers him).
//   grapple  Attack 2: a lunging grab that can only be dodged (roll or jump), then a ground slam, then a hammer smash that CAN be parried.
//   quake    Attack 3: the hammer shakes the ground and 10 pieces of ceiling fall on Dante. A hit stuns him. Dodge only.
//   punch    Attack 4: a straight punch. Dodge or parry; a hit knocks Dante back.
//   judge    GUILTY: Dante must mash attack to resist. If he fails he can neither damage nor parry Minos for 10 seconds.
const minClamp = x => Math.max(50, Math.min(LW - 50, x));
const minDm = (e, m) => e.dm * m;
const MN_IX = MN_K * (mnPts(MN_P.slam[3]).hd[0] - MN_CX);   // how far in front of him the hammer head lands (px)
const MN_GUILT = 600;                                       // 10 seconds of Guilty
const MN_DEBRIS = 10;
let shat = [], guiltCd = 0;

function minInit(e) {
  Object.assign(e, { min: 1, w: 53, h: 114, mv: 0, cmb: [], cn: 0, rec: 70, am: "idle", af: 0, apT: 0, lc: -1, chain: 0, mhit: 0, whiff: 0, gCd: 360, mfx: null });
}

// A parried attack breaks whatever he was doing and staggers him.
function minInterrupt(e, d) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 60;
  staggerBoss(e, d);
  say("Parried! Minos staggers!");
}

// One strike. np = cannot be parried. Returns 1 if Dante was hurt.
function minStrike(e, reach, mult, np, kb, back = 18) {
  const dx = p.x - e.x;
  if (p.hp <= 0 || dx * e.f < -back || Math.abs(dx) > reach || Math.abs(p.y - e.y) > 46) return 0;
  const parried = !np && p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(minDm(e, mult), Math.sign(dx) || e.f, np ? { np: 1, kb, inv: 12 } : { kb });
  if (parried) minInterrupt(e, minDm(e, mult));
  return p.hp < hp0 ? 1 : 0;
}

function minRing(e, kind, x, tot = 20) { e.mfx = { kind, x, t: tot, tot }; }

// Attack 1 impact (also the grapple's finishing smash): the hammer lands in front of him.
function minSlam(e, mult, kb) {
  const ix = e.x + e.f * MN_IX;
  SFX.land(); sh = Math.max(sh, 9); hitstop = Math.max(hitstop, 2);
  burst(ix, G - 4, 12, "#8d7681"); burst(ix, G - 6, 6, "#c9b8c8");
  minRing(e, "slam", ix, 18);
  minStrike(e, MN_IX + 26, mult, 0, kb);
}

// Attack 4: a heavy straight punch. A hit throws Dante back and leaves him reeling for a moment.
function minPunch(e) {
  const fx = e.x + e.f * 52;
  burst(fx, e.y - 56, 6, "#c9b8c8"); SFX.land(); sh = Math.max(sh, 4);
  if (minStrike(e, 66, 0.9, 0, 2.5, 10)) { p.hs = Math.max(p.hs, 16); p.vy = -4.5; }
}

// Attack 2, first half: the lunge ends in a grab. Only a dodge avoids it (a roll's i-frames, a jump, or distance); a parry window does not help.
function minGrab(e) {
  const dx = p.x - e.x;
  if (dx * e.f > -16 && Math.abs(dx) < 96 && Math.abs(p.y - e.y) < 40 && p.inv <= 0 && p.hp > 0 && !p.grab) {
    p.grab = { e, min: 1, t: 0, prog: 0, max: 99, gain: 0, decay: 0, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
    SFX.hurt(); SFX.roar(); sh = Math.max(sh, 9); hitstop = Math.max(hitstop, 4);
    burst(p.x, p.y - 22, 12, "#c9b8c8");
    say("Minos seizes you!");
  } else { e.mi = 6; e.mt = 0; e.whiff = 1; }
}

// Where his free hand is right now (world coordinates).
function minHand(e) { return mnWorld(e, mnPose(e).free); }

// Attack 2, second half: the held Dante is slammed into the floor and left on his back. The hammer smash follows.
function minGroundSlam(e) {
  if (!(p.grab && p.grab.e === e && p.grab.min)) return;
  p.grab = null; p.y = G; p.vy = 0; p.inv = 0;
  SFX.land(); sh = Math.max(sh, 13); hitstop = Math.max(hitstop, 5);
  burst(p.x, G - 4, 16, "#8d7681");
  minRing(e, "slam", p.x, 18);
  hurt(minDm(e, 1.0), e.f, { np: 1, kb: 0.5, inv: 8 });
  p.hs = Math.max(p.hs, 18);
}

// Called every frame while Dante is held in the grapple.
function stepMinGrab(g, e) {
  if (e.mv !== "grapple") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  const h = minHand(e);
  p.x = Math.max(8, Math.min(LW - 8, h[0] + e.f * 4));
  p.y = Math.min(G, h[1] + 26);
  p.f = -e.f;
  return 1;
}

// Attack 3: the hammer cracks the floor. Ten stones fall from the ceiling, three of them aimed at Dante, the rest scattered around him.
// Every stone is marked on the floor before it drops. A hit stuns Dante; stones cannot be parried or reflected.
function minQuake(e) {
  const ix = e.x + e.f * MN_IX;
  SFX.land(); SFX.roar(); sh = Math.max(sh, 16);
  burst(ix, G - 4, 18, "#8d7681"); burst(ix, G - 6, 8, "#c9b8c8");
  minRing(e, "quake", ix, 40);
  const gap = e.rg ? 7 : 9;
  for (let k = 0; k < MN_DEBRIS; k++) {
    let x = k % 3 === 0 ? p.x + p.vx * 12 + (R() - 0.5) * 10 : p.x + (R() - 0.5) * 300;
    x = Math.max(24, Math.min(LW - 24, x));
    pj.push({ x, y: -16 - R() * 8, vx: 0, vy: 4.8 + R() * 1.2, dm: minDm(e, 0.42), l: 400, rw: 12, np: 1, rn: 1, dl: 28 + k * gap, pk: "mdebris", stun: 54, seed: (R() * 1000) | 0 });
  }
  say("The ceiling is coming down!");
}

function minDebrisLand(o) {
  burst(o.x, G - 4, 6, "#8d7681"); burst(o.x, G - 6, 3, "#c9b8c8");
  if (Math.abs(o.x - p.x) < 220) sh = Math.max(sh, 3);
}

// A falling stone hit Dante: stunned for 0.9 seconds, then briefly protected so the rest of the fall cannot chain-stun him.
function minStun(frames) {
  p.hs = Math.max(p.hs, frames); p.stun = frames;
  p.vx = 0; if (p.y >= G) p.vy = 0;
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0;
  p.inv = Math.max(p.inv, frames + 14);
  sh = Math.max(sh, 9); hitstop = Math.max(hitstop, 5);
  burst(p.x, p.y - 24, 16, "#c9b8c8");
  fx.push({ x: p.x, y: p.y - 58, vx: 0, vy: -0.8, l: 50, c: "#e8dcf6", t: "STUNNED!" });
  say("Falling stone stuns you!");
}

// GUILTY. Cast from anywhere in the arena. Dante is bound where he stands and must mash attack to resist.
function minJudge(e) {
  if (p.hp > 0 && !p.grab) {
    p.grab = { e, judge: 1, t: 0, prog: 0, max: 190, gain: 12 * (DIFFS[diff].grabEase || 1), decay: 0.5, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0; p.inv = 0;
    SFX.roar(); sh = Math.max(sh, 5);
    burst(p.x, p.y - 24, 14, "#cdb8ee");
    say("Minos judges you! Mash " + (SET.keys.atk || "KeyJ").replace(/^Key|^Digit/, "") + " to resist!");
  } else { e.mi = 2; e.mt = 0; e.whiff = 1; }
}

function stepJudge(g, e) {
  if (e.mv !== "judge") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0; p.y = G;
  p.f = Math.sign(e.x - p.x) || 1;
  if (g.pop > 0) g.pop--;
  if (prAct("atk")) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, "#cdb8ee"); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.prog >= 100) {
    p.grab = null; p.inv = 70; p.vy = -3;
    e.mv = 0; e.cmb = []; e.cn = 0; e.rec = 80; e.wu = 0; // not a parry: he recoils but is not staggered
    say("You resist the judgement!");
    SFX.parry(); sh = Math.max(sh, 7); hitstop = Math.max(hitstop, 4);
    burst(p.x, p.y - 20, 18, "#cdb8ee");
    return 0;
  }
  if (g.t >= g.max) { minGuilty(); return 0; }
  return 1;
}

// He failed to resist: Dante can neither damage nor parry Minos for 10 seconds.
function minGuilty() {
  p.grab = null; p.inv = 0; p.guilty = MN_GUILT;
  SFX.hurt(); SFX.roar(); sh = Math.max(sh, 11);
  burst(p.x, p.y - 26, 24, "#cdb8ee");
  fx.push({ x: p.x, y: p.y - 62, vx: 0, vy: -0.8, l: 60, c: "#e8dcf6", t: "GUILTY!" });
  say("GUILTY! You cannot strike or parry Minos for 10 seconds.");
}

// Shown when a guilty Dante tries to strike or parry.
function guiltyDeny(kind) {
  if (guiltCd > 0) return;
  guiltCd = 24;
  fx.push({ x: p.x, y: p.y - 54, vx: 0, vy: -0.8, l: 34, c: "#cdb8ee", t: kind === "parry" ? "GUILTY · CANNOT PARRY" : "GUILTY · NO EFFECT" });
  SFX.ui();
}

// Ticked from stepP: the Guilty and Stunned timers.
function minStatusTick() {
  if (p.guilty > 0) p.guilty--;
  if (p.stun > 0) p.stun--;
  if (guiltCd > 0) guiltCd--;
}

// p: pose; fr: frame durations; hit: first strike frame (earlier frames show the "!" marker unless warn lists the frames that do);
// mv: forward px/frame; sq: per-frame [pose, frame] override; cy: cycle N frames; gap: preferred start distance; hold: frame held while Dante is bound.
const MIN_M = {
  slam: { p: "slam", fr: [30, 9, 5, 8, 26], hit: 3, gap: 82, ev: { 3: e => minSlam(e, 1.3, 1.2) } },
  punch: { p: "punch", fr: [24, 6, 6, 20], hit: 1, gap: 70, mv: [0, 2.2, 0, 0], ev: { 1: e => minPunch(e) } },
  grapple: { p: "grapple", fr: [34, 9, 20, 6, 44, 6, 28], hit: 2, lock: 1, warn: [0, 4], gap: 104, mv: [0, 5.5, 0, 0, 0, 0, 0],
    ev: { 0: e => { burst(e.x + e.f * 40, e.y - 60, 6, "#c9b8c8"); }, 2: e => minGrab(e), 4: e => minGroundSlam(e), 5: e => minSlam(e, 1.45, 1.4) } },
  quake: { sq: [["quake", 0], ["quake", 1], ["quake", 2], ["stuck", 0], ["quake", 3]], cy: { 3: 2 }, fr: [38, 10, 6, 100, 26], hit: 2,
    tick: (e, i) => { if (i === 3 && e.mt % 16 === 8) { sh = Math.max(sh, 4); burst(e.x + e.f * MN_IX, G - 4, 2, "#8d7681"); } },
    ev: { 2: e => minQuake(e) } },
  judge: { sq: [["judge", 0], ["judge", 1], ["judge", 2]], fr: [56, 9999, 26], hit: 1, hold: 1, lock: 2,
    ev: { 0: e => { SFX.telegraph(); burst(e.x, e.y - 60, 8, "#cdb8ee"); }, 1: e => minJudge(e) } }
};

const MIN_C = [["slam"], ["punch"], ["grapple"], ["quake"], ["punch", "slam"], ["slam", "punch"], ["punch", "grapple"], ["slam", "quake"]];
const MIN_CR = [["punch", "punch", "slam"], ["quake", "punch"], ["grapple", "punch"]]; // added once enraged (< 40% health)
const MIN_FAR = new Set(["quake", "grapple"]);

function minPick(e, ad) {
  if (e.gCd <= 0 && !(p.guilty > 0) && !p.grab && p.hp > 0) { e.gCd = e.rg ? 600 : 840; return ["judge"]; }
  const all = e.rg ? [...MIN_C, ...MIN_CR] : MIN_C;
  let pool = all.map((c, i) => i).filter(i => i !== e.lc);
  if (ad > 190) { const far = pool.filter(i => MIN_FAR.has(all[i][0])); if (far.length) pool = far; }
  e.lc = pool[(R() * pool.length) | 0];
  return [...all[e.lc]];
}

function minBegin(e, name) {
  const M = MIN_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.mhit = 0; e.whiff = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit && name !== "judge") SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function minEnd(e) {
  e.mv = 0; e.wu = 0;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(60 * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 34 : 0); }
}

function minMove(e, dx, ch) {
  const M = MIN_M[e.mv], i = e.mi, hit = M.hit || 0;
  const held = M.hold === i;
  const dur = held ? ((p.grab && p.grab.e === e) ? 1e9 : 0) : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.75 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq ? M.sq[i] : [M.p, i];
  e.am = sq[0]; e.af = sq[1];
  if (M.cy && M.cy[i]) e.af = (e.mt / 5 | 0) % M.cy[i];
  e.wu = (M.warn ? M.warn.includes(i) : i < hit) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = minClamp(e.x + e.f * v * ch);
  if (M.tick) M.tick(e, i);
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) minEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepMin(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rg ? 0.86 : 1;
  if (e.mfx && e.mfx.t > 0) e.mfx.t--;
  if (e.mv) { minMove(e, dx, ch); return; }

  if (e.gCd > 0) e.gCd--;
  e.wu = 0; e.f = Math.sign(dx) || 1;
  const walkSp = e.sp * 1.2 * ch;
  if (e.rec > 0) {
    e.rec--;
    if (ad > 90) { e.x = minClamp(e.x + e.f * walkSp * 0.7); e.am = "walk"; e.af = (e.bt / 8 | 0) % 6; }
    else { e.am = "idle"; e.af = (e.bt / 12 | 0) % 6; }
    return;
  }
  if (!e.cmb.length) { e.cmb = minPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = MIN_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 140) {
    e.x = minClamp(e.x + e.f * walkSp); e.am = "walk"; e.af = (e.bt / 7 | 0) % 6;
    return;
  }
  e.apT = 0; e.cmb.shift();
  minBegin(e, nm);
  minMove(e, dx, ch);
}

// ===== Death: he cracks, glows, and shatters like a marble statue =====
// kill() calls minDeath. The world freezes (hitstop) while hairline cracks spread across the frozen statue, then it bursts into marble shards
// (cut from his own sprite) that tumble, bounce and pile up on the floor before fading.
const MN_CRACK_T = 40, MN_SHARD_T = 360;

function minDeath(e) {
  const rnd = (() => { let s = ((e.x * 13) | 0) + 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const cracks = [];
  for (let i = 0; i < 9; i++) {
    let x = e.x + (rnd() - 0.5) * 30, y = e.y - 12 - rnd() * 80, a = rnd() * 6.283;
    const pts = [[x, y]];
    for (let k = 0; k < 5; k++) { a += (rnd() - 0.5) * 1.6; x += Math.cos(a) * (6 + rnd() * 9); y += Math.sin(a) * (6 + rnd() * 9); pts.push([x, y]); }
    cracks.push(pts);
  }
  shat.push({ s: mkMin("hurt", 1), x: e.x, y: e.y, f: e.f, t: 0, burst: 0, shards: null, cracks });
  hitstop = Math.max(hitstop, MN_CRACK_T); sh = Math.max(sh, 6);
  SFX.roar();
}

function minShards(z) {
  const N = MN_U * 2;
  let d = null;
  try { d = z.s.cv.getContext("2d").getImageData(0, 0, N, N).data; } catch (err) { d = null; }
  const solid = (x, y) => !d || d[(((y | 0) * N + (x | 0)) * 4) + 3] > 0;
  let x0 = N, y0 = N, x1 = 0, y1 = 0;
  if (d) { for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if (d[(y * N + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 <= x0) { x0 = 40; x1 = 150; y0 = 30; y1 = 170; }
  const C = 4, Rw = 6, dw = (x1 - x0) / C, dh = (y1 - y0) / Rw, grid = [];
  for (let r = 0; r <= Rw; r++) { const row = []; for (let c = 0; c <= C; c++) row.push([x0 + c * dw + (c > 0 && c < C ? (R() - 0.5) * dw * 0.6 : 0), y0 + r * dh + (r > 0 && r < Rw ? (R() - 0.5) * dh * 0.6 : 0)]); grid.push(row); }
  const tris = [];
  for (let r = 0; r < Rw; r++) for (let c = 0; c < C; c++) {
    const a = grid[r][c], b = grid[r][c + 1], cc = grid[r + 1][c + 1], dd = grid[r + 1][c];
    if ((r + c) & 1) { tris.push([a, b, dd], [b, cc, dd]); } else { tris.push([a, b, cc], [a, cc, dd]); }
  }
  const out = [], mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
  for (const t of tris) {
    const parts = R() < 0.35 ? (() => { const m0 = mid(t[0], t[1]), m1 = mid(t[1], t[2]), m2 = mid(t[2], t[0]); return [[t[0], m0, m2], [m0, t[1], m1], [m2, m1, t[2]], [m0, m1, m2]]; })() : [t];
    for (const q of parts) {
      const cx = (q[0][0] + q[1][0] + q[2][0]) / 3, cy = (q[0][1] + q[1][1] + q[2][1]) / 3;
      if (!(solid(cx, cy) || solid((cx + q[0][0]) / 2, (cy + q[0][1]) / 2) || solid((cx + q[1][0]) / 2, (cy + q[1][1]) / 2) || solid((cx + q[2][0]) / 2, (cy + q[2][1]) / 2))) continue;
      const wx = z.x + z.f * MN_K * (cx / 2 - MN_AX), wy = z.y + MN_K * (cy / 2 - MN_AY);
      const up = (z.y - 55 - wy) * 0.03;
      out.push({ q, cx, cy, wx, wy, vx: (wx - z.x) * 0.05 * z.f * z.f + (R() - 0.5) * 1.4, vy: -(1.2 + R() * 2.4) + up * -1, ang: 0, va: (R() - 0.5) * 0.4, rest: 0, gy: G + 1 + R() * 5 });
    }
  }
  return out;
}

function minBurst(z) {
  z.burst = 1; z.shards = minShards(z);
  sh = Math.max(sh, 22); hitstop = Math.max(hitstop, 3);
  SFX.shatter(); SFX.land();
  for (const [dy, n] of [[10, 14], [50, 18], [90, 14]]) { burst(z.x + (R() - 0.5) * 20, z.y - dy, n, "#8d7681"); burst(z.x, z.y - dy, 6, "#d6c8d8"); }
}

function stepShat() {
  for (const z of shat) {
    z.t++;
    if (!z.burst) {
      if (z.t === 12 || z.t === 26) { SFX.hit(0, 0); burst(z.x + (R() - 0.5) * 20, z.y - 20 - R() * 60, 4, "#d6c8d8"); sh = Math.max(sh, 4); }
      if (z.t >= MN_CRACK_T) minBurst(z);
      continue;
    }
    for (const h of z.shards) {
      if (h.rest) continue;
      h.vy += 0.22; h.wx += h.vx; h.wy += h.vy; h.ang += h.va;
      if (h.wy >= h.gy) {
        h.wy = h.gy;
        if (Math.abs(h.vy) > 1.6) { h.vy = -h.vy * 0.32; h.vx *= 0.7; h.va *= 0.6; if (R() < 0.3) burst(h.wx, G - 3, 1, "#8d7681"); }
        else { h.vy = 0; h.vx *= 0.5; h.va *= 0.5; if (Math.abs(h.vx) < 0.05) { h.rest = 1; h.va = 0; } }
      }
    }
  }
  shat = shat.filter(z => z.t < MN_CRACK_T + MN_SHARD_T);
}

function drawShat() {
  for (const z of shat) {
    if (!z.burst) {
      const u = Math.min(1, z.t / MN_CRACK_T), j = (R() - 0.5) * (0.8 + u * 2.2);
      dsMin(z.s, z.x + j, z.y, z.f);
      dsMin(z.s, z.x + j, z.y, z.f, MN_K, u > 0.55 && ((z.t >> 1) & 1));
      X.save(); X.lineJoin = "miter";
      const shown = u * z.cracks[0].length * 1.1;
      for (const pts of z.cracks) {
        for (const [lw, col, al] of [[3, "#cdb8ee", 0.35], [1.1, "#ffffff", 0.95]]) {
          X.globalAlpha = al * Math.min(1, u * 1.6); X.strokeStyle = col; X.lineWidth = lw;
          X.beginPath(); X.moveTo(pts[0][0] + j, pts[0][1]);
          for (let i = 1; i < pts.length && i <= shown; i++) X.lineTo(pts[i][0] + j, pts[i][1]);
          X.stroke();
        }
      }
      X.restore();
      continue;
    }
    const age = z.t - MN_CRACK_T, fade = age > MN_SHARD_T - 70 ? Math.max(0, (MN_SHARD_T - age) / 70) : 1;
    X.save(); X.globalAlpha = fade;
    for (const h of z.shards) {
      X.save();
      X.translate(h.wx, h.wy); X.rotate(h.ang); X.scale(z.f * MN_K * 0.5, MN_K * 0.5); X.translate(-h.cx, -h.cy);
      X.beginPath(); X.moveTo(h.q[0][0], h.q[0][1]); X.lineTo(h.q[1][0], h.q[1][1]); X.lineTo(h.q[2][0], h.q[2][1]); X.closePath(); X.clip();
      X.drawImage(z.s.cv, 0, 0);
      X.restore();
    }
    X.restore();
  }
}

// A white flash across the screen at the moment he bursts.
function shatFlash() {
  let a = 0;
  for (const z of shat) if (z.burst) a = Math.max(a, 0.75 * (1 - (z.t - MN_CRACK_T) / 9));
  return a > 0.02 ? a : 0;
}

// ===== Runtime effects drawn by render.js =====
function dRock(x, y, r, ang, seed) {
  X.save(); X.translate(x, y); X.rotate(ang);
  const pts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, rr = r * (0.7 + 0.5 * Math.abs(Math.sin(seed * 3.1 + i * 2.3))); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  X.fillStyle = "#38262f"; X.beginPath(); X.moveTo(pts[0][0] + 1, pts[0][1] + 1); for (const q of pts) X.lineTo(q[0] + 1, q[1] + 1); X.fill();
  X.fillStyle = "#8d7681"; X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); for (const q of pts) X.lineTo(q[0], q[1]); X.fill();
  X.fillStyle = "#a8949e"; X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); X.lineTo(pts[1][0], pts[1][1]); X.lineTo(pts[2][0] * 0.4, pts[2][1] * 0.4); X.fill();
  X.strokeStyle = "#2a1822"; X.lineWidth = 0.8; X.beginPath(); X.moveTo(-r * 0.4, -r * 0.2); X.lineTo(r * 0.1, r * 0.1); X.lineTo(r * 0.4, r * 0.6); X.stroke();
  X.restore();
}

// A falling stone: a shadow marks where it will land, then the stone drops.
function drawDebris(o) {
  const r = 7 + (o.seed % 3);
  if (o.dl > 0) {
    const q = Math.min(1, o.dl / 40), pulse = 0.5 + 0.5 * Math.sin(tm / (o.dl < 16 ? 1.8 : 4));
    X.save();
    X.globalAlpha = 0.28 + 0.3 * (1 - q) * pulse; X.fillStyle = "#0a0408";
    X.beginPath(); X.ellipse(o.x, G - 1, 10 + 6 * q, 3 + 1.5 * q, 0, 0, 7); X.fill();
    X.globalAlpha = 0.5 + 0.4 * pulse; X.strokeStyle = o.dl < 16 ? "#ffffff" : "#cdb8ee"; X.lineWidth = 1;
    X.beginPath(); X.ellipse(o.x, G - 1, 14 * (0.45 + 0.55 * q), 4 * (0.45 + 0.55 * q), 0, 0, 7); X.stroke();
    X.restore();
    return;
  }
  X.save();
  X.globalAlpha = 0.25; X.fillStyle = "#c9b8c8"; X.fillRect(o.x - 1, o.y - 34, 2, 30);
  X.globalAlpha = 1;
  dRock(o.x, o.y, r, o.y * 0.05 + o.seed, o.seed);
  X.restore();
}

function minFx(e) {
  const m = e.mfx;
  X.save();
  if (m && m.t > 0) {
    const u = 1 - m.t / m.tot;
    X.globalAlpha = Math.min(1, m.t / 8) * 0.8;
    X.strokeStyle = m.kind === "quake" ? "#e8dcf6" : "#c9b8c8"; X.lineWidth = m.kind === "quake" ? 1.6 : 1.2;
    X.beginPath(); X.ellipse(m.x, G - 1, 8 + u * (m.kind === "quake" ? 150 : 52), 2 + u * (m.kind === "quake" ? 8 : 4), 0, 0, 7); X.stroke();
    if (m.kind === "quake") {   // cracks run out from the hammer along the floor
      X.strokeStyle = "#1a0f17"; X.lineWidth = 1.4; X.globalAlpha = Math.min(1, m.t / 14);
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
        X.beginPath(); X.moveTo(m.x, G);
        for (let i = 1; i <= 6; i++) X.lineTo(m.x + s * i * (10 + u * 14 + k * 4), G + 1 + Math.sin(i * 2.1 + k * 3) * 2.2);
        X.stroke();
      }
    }
  }
  if (e.mv === "judge") {   // the judgement circle forms under Dante, a beam links it to his raised hand
    const ramp = e.mi === 0 ? Math.min(1, e.mt / 44) : 1, charmed = p.grab && p.grab.e === e && p.grab.judge;
    const cx = p.x, r = 36 * ramp, hand = minHand(e);
    X.globalAlpha = 0.18 * ramp + (charmed ? 0.1 * Math.sin(tm / 4) : 0); X.fillStyle = "#cdb8ee";
    X.beginPath(); X.ellipse(cx, G - 1, r, r * 0.26, 0, 0, 7); X.fill();
    X.globalAlpha = 0.9 * ramp; X.strokeStyle = "#e8dcf6"; X.lineWidth = 1.2;
    X.beginPath(); X.ellipse(cx, G - 1, r, r * 0.26, 0, 0, 7); X.stroke();
    X.beginPath(); X.ellipse(cx, G - 1, r * 0.66, r * 0.17, 0, 0, 7); X.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283 + tm / 40, tx = cx + Math.cos(a) * r * 0.83, ty = G - 1 + Math.sin(a) * r * 0.22;
      X.fillStyle = i & 1 ? "#ffffff" : "#cdb8ee"; X.fillRect(tx - 1, ty - 1.5, 2, 3);
    }
    X.globalAlpha = (0.25 + 0.2 * Math.sin(tm / 5)) * ramp; X.strokeStyle = "#cdb8ee"; X.lineWidth = 2.2;
    X.beginPath(); X.moveTo(hand[0], hand[1]); X.lineTo(cx, G - 30); X.stroke();
    X.globalAlpha = 0.5 * ramp; X.lineWidth = 0.8; X.strokeStyle = "#ffffff";
    X.beginPath(); X.moveTo(hand[0], hand[1]); X.lineTo(cx, G - 30); X.stroke();
    X.globalAlpha = 0.14 * ramp; X.fillStyle = "#e8dcf6"; X.fillRect(cx - 5, 0, 10, G);   // a pale column of light falls on Dante
  }
  X.restore();
}

// A little pair of scales: Dante is being weighed.
function dScales(x, y, tilt) {
  X.save(); X.translate(x, y); X.rotate(tilt);
  X.strokeStyle = "#e8dcf6"; X.lineWidth = 1; X.beginPath(); X.moveTo(-9, 0); X.lineTo(9, 0); X.stroke();
  X.beginPath(); X.moveTo(0, 0); X.lineTo(0, 5); X.stroke();
  for (const s of [-1, 1]) { X.beginPath(); X.moveTo(s * 9, 0); X.lineTo(s * 9 - 3, 5); X.lineTo(s * 9 + 3, 5); X.closePath(); X.stroke(); }
  X.restore();
}

// Dante while guilty (pale ring and scales) or stunned (orbiting stones).
function dGuilty() {
  if (p.guilty > 0) {
    const fade = Math.min(1, p.guilty / 40), pulse = 0.5 + 0.5 * Math.sin(tm / 6);
    X.save();
    X.globalAlpha = (0.55 + 0.3 * pulse) * fade; X.strokeStyle = "#cdb8ee"; X.lineWidth = 1.2;
    X.beginPath(); X.ellipse(p.x, p.y - 1, 15, 4, 0, 0, 7); X.stroke();
    X.globalAlpha = 0.28 * fade; X.fillStyle = "#cdb8ee"; X.beginPath(); X.ellipse(p.x, p.y - 1, 15, 4, 0, 0, 7); X.fill();
    X.globalAlpha = 0.9 * fade; dScales(p.x, p.y - 56, Math.sin(tm / 14) * 0.35);
    X.restore();
  }
  if (p.stun > 0) {
    X.save();
    for (let i = 0; i < 3; i++) {
      const a = tm / 7 + i * 2.09;
      X.globalAlpha = 1; X.fillStyle = i & 1 ? "#c9b8c8" : "#8d7681";
      X.fillRect(p.x + Math.cos(a) * 9 - 1.5, p.y - 48 + Math.sin(a) * 3 - 1.5, 3, 3);
    }
    X.restore();
  }
}
