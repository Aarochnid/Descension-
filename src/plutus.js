// ===== Plutus: the bloated king of Greed (trial 5) =====
// A huge, pot-bellied demon king: spiked gold crown over a void face, bat wings, a pale belly framed by a dark robe, gold chains and crosses.
// Bespoke sprite, throne, AI, effects, entrance and death. Small hooks live in engine.js / render.js / data.js.
// Sprite (authored facing right, feet on y = 0, body centre on x = 0, drawn on his own 190x170-unit canvas):
//   bob/cr lower the body (cr = crouch squash, negative = stretch), lean shifts it forward, sit = 1 draws him slumped on the throne,
//   fa / ba = [upper, fore] angles of the front / back arm (0 = straight out, +pi/2 = down, -pi/2 = up), w = wing spread (-0.5 folded .. 1.3 wide),
//   hw = hem phase, hd = head drop (+) / lift (-), eye = eye glow, kick = 1 draws the kicking leg at angle la, open = hand open (1) or fist (0).

const PL_C = {
  vd: "#0b0709", sh: "#1b1219", dk: "#2c2029", md: "#47363c", lt: "#6b5446", hi: "#94775a",
  gold: "#c9a05a", goldLt: "#ecd08a", goldDk: "#7c5a2c",
  skin: "#8f7f84", skinLt: "#b6a6a6", skinDk: "#5f5058",
  wing: "#33263a", wingLt: "#52405a", wingDk: "#1b1222", eye: "#ffd980", ruby: "#a02030",
  coin: "#e6b93a", coinLt: "#fff0a0", coinDk: "#8a5f14", bone: "#d8ccc0"
};
const PL_K = 1.15;                                  // draw scale: about 3x Dante's height, wings and all
const PL_UW = 190, PL_UH = 170, PL_AX = 95, PL_AY = 150;   // canvas units and the anchor (body centre, feet)
const PL_STUN = 40;                                 // Brutal Kick: stunned for 0.67 s
const PL_KICK = 84;                                 // kick reach in px
const PL_CRASH = 66;                                // Heavy Descent: landing half-width in px
const PL_PUSH = 250;                                // Shockwave reach in px
const PL_FLY = 270;                                 // how high Heavy Descent climbs (off-screen)
const PL_SPOT = 200;                                // he spots Dante inside this distance (so the throne is on screen when he rises)
const PL_CRIT = 0.25;                               // "critical health": the Brutes are summoned below 25%
const PL_REGEN = 0.05;                              // 5% of max health per second while Brutes live
const PL_BRUTES = 3;
let pluDead = [], pluThr = null;                    // the collapsed king; the throne (stays after he stands)

function plSpr(k, fn) {
  let s = SC[k];
  if (!s) {
    const w = PL_UW * 2, h = PL_UH * 2, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.lineCap = "round"; c.lineJoin = "round";
    c.scale(2, 2); c.translate(PL_AX, PL_AY);
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    cbCrisp(c, w, h);   // same snap-to-pixel + 1px outline pass as Cerberus
    const fc = document.createElement("canvas");
    fc.width = w; fc.height = h;
    const fx = fc.getContext("2d");
    fx.drawImage(cv, 0, 0);
    fx.globalCompositeOperation = "source-atop"; fx.fillStyle = "rgba(255,240,220,0.85)"; fx.fillRect(0, 0, w, h);
    s = SC[k] = { cv, fl: fc, big: 1 };
  }
  return s;
}

function dsPlu(s, x, y, f, k = PL_K, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  X.drawImage(flash ? s.fl : s.cv, -PL_AX, -PL_AY, PL_UW, PL_UH);
  X.restore();
}

// ===== Poses =====
const PL_P = (() => {
  const F = o => ({ bob: 0, lean: 0, cr: 0, sit: 0, fa: [-0.4, -0.95], ba: [1.45, 1.6], w: 0.25, hw: 0, hd: 0, eye: 1, kick: 0, la: 1.3, open: 1, ...o });
  const idle = [], walk = [], sit = [], stand = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283, s = Math.sin(a);
    idle.push(F({ bob: s * 0.8, w: 0.2 + s * 0.12, hw: a, hd: s * 0.3, fa: [-0.4 + s * 0.06, -0.95 + s * 0.08], ba: [1.45 + s * 0.04, 1.6] }));
    walk.push(F({ bob: -Math.abs(s) * 2.4, lean: 1.5, w: 0.1 + s * 0.2, hw: a * 2, fa: [-0.1 + s * 0.1, -0.7], ba: [1.4 - s * 0.1, 1.55] }));
  }
  for (let k = 0; k < 2; k++) sit.push(F({ sit: 1, bob: k * 0.6, w: -0.4, hd: 0.45, eye: 0.15, fa: [1.05, 1.55], ba: [1.05, 1.55], open: 0, hw: k }));
  const sm = t => t * t * (3 - 2 * t);
  for (let k = 0; k < 8; k++) {   // slowly standing up from the throne: the body rises, the wings open, the head lifts
    const t = k / 7, e = sm(t);
    stand.push(F({ sit: 1 - e, bob: -Math.sin(t * 3.14) * 3, lean: -(1 - e) * 2, w: -0.4 + e * 0.65, hd: 0.45 * (1 - e) - 0.1 * Math.sin(t * 3.14), eye: 1,
      fa: [1.05 + (-0.4 - 1.05) * e, 1.55 + (-0.95 - 1.55) * e], ba: [1.05 + 0.4 * e, 1.55 + 0.05 * e], hw: k }));
  }
  return {
    idle, walk, sit, stand,
    spot: [F({ sit: 1, w: -0.3, hd: 0.25, eye: 0.7, fa: [1.05, 1.55], ba: [1.05, 1.55], open: 0 }), F({ sit: 1, w: -0.1, hd: 0, eye: 1, fa: [1.05, 1.55], ba: [1.05, 1.55], open: 0 }),
      F({ sit: 1, bob: -1, w: 0.1, hd: -0.3, eye: 1, fa: [0.8, 1.4], ba: [1.05, 1.55], open: 1 })],
    hurt: [F({ lean: -3, w: 0.7, hd: 0.5, fa: [-0.1, -0.5], ba: [1.2, 1.3] }), F({ lean: -4.5, cr: 1, w: 0.9, hd: 0.7, fa: [0.2, -0.2], ba: [1.0, 1.1] })],
    // Golden Rain: arms rise, the wings spread, then two swirling cast frames, then the arms drop
    rain: [
      F({ lean: -1, bob: -1, w: 0.6, fa: [-1.0, -1.3], ba: [1.2, 1.4] }),
      F({ lean: -2, bob: -2, w: 1.1, fa: [-1.4, -1.6], ba: [-1.1, -1.5], hd: -0.2 }),
      F({ lean: -2, bob: -2.5, w: 1.25, fa: [-1.45, -1.7], ba: [-1.15, -1.55], hd: -0.3 }),
      F({ lean: -2, bob: -1.5, w: 0.95, fa: [-1.3, -1.55], ba: [-1.0, -1.4], hd: -0.2 }),
      F({ w: 0.5, fa: [0.2, -0.3], ba: [1.2, 1.4] })
    ],
    // Heavy Descent: crouch, spring, hang with wings wide, fold and dive, crash, push up
    descent: [
      F({ cr: 8, lean: -2, w: 0.1, fa: [0.5, 0.2], ba: [0.5, 0.2], open: 0 }),
      F({ cr: -4, bob: -2, w: 1.2, fa: [-1.2, -1.5], ba: [-1.0, -1.4] }),
      F({ bob: -3, w: 1.3, fa: [-0.2, -0.3], ba: [0.3, 0.1], hd: -0.3 }),
      F({ lean: 4, cr: -6, w: -0.5, fa: [1.0, 1.4], ba: [1.0, 1.4], hd: 0.5, open: 0 }),
      F({ cr: 10, bob: 3, w: 0.6, fa: [0.3, 0.4], ba: [0.3, 0.4], hd: 0.5, open: 0 }),
      F({ cr: 5, w: 0.3, fa: [0.8, 1.0], ba: [0.8, 1.0], hd: 0.3 })
    ],
    // Brutal Kick: lean back on the support foot, snap the leg up and out, hold, set it down
    kick: [
      F({ lean: -5, kick: 1, la: 2.0, w: 0.8, fa: [-0.6, -1.2], ba: [-0.2, -0.6] }),
      F({ lean: 5, kick: 1, la: -0.35, bob: -1, w: 0.2, fa: [-1.2, -1.6], ba: [0.6, 0.9], open: 0 }),
      F({ lean: 5, kick: 1, la: -0.3, bob: -1, w: 0.2, fa: [-1.2, -1.6], ba: [0.6, 0.9], open: 0 }),
      F({ lean: 1, kick: 1, la: 0.9, w: 0.4, fa: [-0.3, -0.8], ba: [1.2, 1.4] })
    ],
    // Shockwave: a heavy crouch, a hop with both arms up, the body slammed onto the floor, a slow rise
    slam: [
      F({ cr: 9, lean: -3, w: 0.3, fa: [0.2, -0.2], ba: [0.2, -0.2], open: 0 }),
      F({ bob: -3, cr: -3, w: 1.2, fa: [-1.2, -1.5], ba: [-1.2, -1.5] }),
      F({ cr: 13, bob: 4, lean: 2, w: 0.7, hd: 0.6, fa: [0.3, 0.3], ba: [0.3, 0.3], open: 0 }),
      F({ cr: 6, bob: 1, w: 0.4, hd: 0.3, fa: [0.7, 0.9], ba: [0.7, 0.9] })
    ],
    // Death: the back gives way (hunched, arms flung up), then the pose he lies in
    buckle: [F({ cr: 5, lean: -5, w: 1.0, hd: -0.6, eye: 0.6, fa: [-0.9, -1.4], ba: [-0.6, -1.2], open: 1 }), F({ cr: 10, lean: -8, w: 1.2, hd: -1.0, eye: 0.3, fa: [-1.2, -1.7], ba: [-0.9, -1.5], open: 1 })],
    dead: [F({ w: 1.15, hd: -1.2, eye: 0, fa: [0.15, 0.0], ba: [0.45, 0.3], open: 1 })]
  };
})();

// Joint positions of a pose (pose space: feet on y = 0, body on x = 0). Used by the sprite and by the effects.
function plPts(q) {
  const dy = q.bob + q.cr + q.sit * 13, sx = q.lean * 0.6, sy = -72 + dy, L = 22;
  const arm = (s, a) => {
    const x0 = s * 24 + sx, y0 = sy + 8, ex = x0 + s * Math.cos(a[0]) * L, ey = y0 + Math.sin(a[0]) * L, wx = ex + s * Math.cos(a[1]) * L, wy = ey + Math.sin(a[1]) * L;
    return { x0, y0, ex, ey, wx, wy, hx: wx + s * Math.cos(a[1]) * 7, hy: wy + Math.sin(a[1]) * 7 };
  };
  const hipx = sx * 0.3 + 8, hipy = sy + 58;
  return { dy, sx, sy, F: arm(1, q.fa), B: arm(-1, q.ba), leg: { x0: hipx, y0: hipy, x1: hipx + Math.cos(q.la) * 56, y1: hipy + Math.sin(q.la) * 56 }, hx: sx + q.hd * 3, hy: sy - 16 + q.hd * 2 };
}
const plWorld = (e, x, y) => [e.x + e.f * PL_K * x, e.y + PL_K * y];
const plPose = e => { const t = PL_P[e.am || "idle"] || PL_P.idle; return t[((e.af | 0) % t.length + t.length) % t.length]; };

const plPoly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const plLine = (c, pts, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
function plLimb(c, x0, y0, x1, y1, w0, w1, col) {
  const a = Math.atan2(y1 - y0, x1 - x0) + 1.5708, cx = Math.cos(a), cy = Math.sin(a);
  plPoly(c, [x0 + cx * w0 / 2, y0 + cy * w0 / 2, x1 + cx * w1 / 2, y1 + cy * w1 / 2, x1 - cx * w1 / 2, y1 - cy * w1 / 2, x0 - cx * w0 / 2, y0 - cy * w0 / 2], col);
}

function plDraw(c, q) {
  const C = PL_C, P = plPts(q), sx = P.sx, sy = P.sy, sit = q.sit, hem = -1 - sit * 2;
  const u = Math.max(0, Math.min(1, (q.w + 0.5) / 1.8));

  // wings (behind everything): a bat wing with a scalloped membrane and finger bones
  for (const s of [-1, 1]) {
    const rx = sx + s * 10, ry = sy + 4, O = (a, b) => [rx + s * a, ry - b];
    const R0 = O(0, 10), wr = O(16 + 20 * u, 18 + 14 * u), tip = O(24 + 46 * u, 26 + 36 * u), f2 = O(22 + 44 * u, 6 + 18 * u), f3 = O(16 + 34 * u, -14 + 8 * u), f4 = O(10 + 18 * u, -30), R1 = O(2, -34);
    const nt = (a, b) => [(a[0] + b[0]) / 2 + (rx - (a[0] + b[0]) / 2) * 0.3, (a[1] + b[1]) / 2 + (ry - (a[1] + b[1]) / 2) * 0.3];
    const n1 = nt(tip, f2), n2 = nt(f2, f3), n3 = nt(f3, f4);
    plPoly(c, [...R0, ...wr, ...tip, ...n1, ...f2, ...n2, ...f3, ...n3, ...f4, ...R1], s < 0 ? C.wingDk : C.wing);
    const bone = s < 0 ? C.wing : C.wingLt;
    plLine(c, [...R0, ...wr, ...tip], bone, 1.8);
    plLine(c, [...wr, ...f2], bone, 1.1); plLine(c, [...wr, ...f3], bone, 1.1); plLine(c, [...wr, ...f4], bone, 1.1);
  }

  // back arm (the hanging one): a bell sleeve, a gold cuff, a pale hand
  const arm = (s, A, q2) => {
    plLimb(c, A.x0, A.y0, A.ex, A.ey, 19, 22, C.dk); plLimb(c, A.ex, A.ey, A.wx, A.wy, 22, 31, C.dk);
    plLimb(c, A.x0, A.y0, A.ex, A.ey, 8, 9, C.md); plLimb(c, A.ex, A.ey, A.wx, A.wy, 9, 13, C.md);
    const a = Math.atan2(A.hy - A.wy, A.hx - A.wx), px = Math.cos(a + 1.5708) * 15, py = Math.sin(a + 1.5708) * 15;
    plLine(c, [A.wx + px, A.wy + py, A.wx - px, A.wy - py], C.gold, 2.4);
    c.fillStyle = C.skinLt; c.beginPath(); c.arc(A.hx, A.hy, 5, 0, 7); c.fill();
    if (q2.open) {
      for (let k = -1; k <= 1; k += 0.66) plLine(c, [A.hx, A.hy, A.hx + Math.cos(a + k * 0.5) * 8, A.hy + Math.sin(a + k * 0.5) * 8], C.skin, 1.9);
    } else { c.fillStyle = C.skin; c.beginPath(); c.arc(A.hx + Math.cos(a) * 2, A.hy + Math.sin(a) * 2, 5.5, 0, 7); c.fill(); }
  };

  // the robe: a dark outer cloak, a tan inner robe with folds, ragged hem
  const hemPts = (w0, off) => { const o = []; for (let i = 0; i <= 8; i++) o.push(-w0 + i * (2 * w0 / 8), hem - ((i & 1) ? 7 : 0) + Math.sin(q.hw + i) * 1.5 + off); return o; };
  plPoly(c, [-24 + sx, sy, -32, sy + 22, -40, sy + 48, ...hemPts(47, 0), 40, sy + 48, 32, sy + 22, 24 + sx, sy], C.dk);
  const hemRev = w0 => { const a = hemPts(w0, 0), o = []; for (let i = a.length - 2; i >= 0; i -= 2) o.push(a[i], a[i + 1]); return o; };
  plPoly(c, [-17 + sx * 0.5, sy + 26, 17 + sx * 0.5, sy + 26, ...hemRev(36)], C.lt);
  plPoly(c, [-17 + sx * 0.5, sy + 26, -4, sy + 26, -10, hem - 4, -30, hem - 4], C.hi);
  plPoly(c, [8, sy + 30, 17 + sx * 0.5, sy + 26, 36, hem - 2, 24, hem - 4], C.md);
  for (const fx of [-27, -13, 4, 21]) plLine(c, [fx * 0.45, sy + 34, fx, hem - 6], C.md, 2.2);
  plLine(c, [-20 + sx, sy + 2, -8, sy + 40, -10, hem - 6], C.gold, 3);
  plLine(c, [-20 + sx, sy + 2, -8, sy + 40, -10, hem - 6], C.goldDk, 1);
  plLine(c, hemPts(47, 0), C.gold, 1.5);

  // the belly, framed by two robe flaps; belt chain and the hanging cross
  c.fillStyle = C.skin; c.beginPath(); c.ellipse(sx * 0.5 + 1, sy + 36, 24, 27, 0, 0, 7); c.fill();
  c.globalAlpha = 0.55; c.fillStyle = C.skinLt; c.beginPath(); c.ellipse(sx * 0.5 - 6, sy + 28, 12, 13, 0, 0, 7); c.fill();
  c.globalAlpha = 0.4; c.fillStyle = C.skinDk; c.beginPath(); c.ellipse(sx * 0.5 + 3, sy + 50, 21, 11, 0, 0, 7); c.fill();
  c.globalAlpha = 1;
  plPoly(c, [-26 + sx, sy + 1, -12 + sx * 0.5, sy + 8, -19, sy + 30, -27, sy + 54, -36, sy + 30], C.md);
  plPoly(c, [26 + sx, sy + 1, 12 + sx * 0.5, sy + 8, 19, sy + 30, 27, sy + 54, 36, sy + 30], C.md);
  plLine(c, [-12 + sx * 0.5, sy + 8, -19, sy + 30, -27, sy + 54], C.gold, 1.4); plLine(c, [12 + sx * 0.5, sy + 8, 19, sy + 30, 27, sy + 54], C.gold, 1.4);
  c.strokeStyle = C.gold; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-26, sy + 56); c.quadraticCurveTo(0, sy + 68, 28, sy + 56); c.stroke();
  plLine(c, [sx * 0.5, sy + 6, 1, sy + 58], C.goldDk, 1.3);
  plLine(c, [1, sy + 56, 1, sy + 69], C.gold, 2); plLine(c, [-3, sy + 61, 5, sy + 61], C.gold, 2);
  plLine(c, [-20 + sx, sy - 1, sx * 0.5, sy + 14, 20 + sx, sy - 1], C.gold, 1.7);

  // feet / kicking leg
  if (q.kick) {
    c.fillStyle = C.sh; c.beginPath(); c.ellipse(-14, hem + 1, 10, 4, 0, 0, 7); c.fill();
    const L = P.leg;
    plLimb(c, L.x0, L.y0, L.x1, L.y1, 21, 15, C.dk); plLimb(c, L.x0, L.y0, L.x1, L.y1, 8, 6, C.md);
    const a = Math.atan2(L.y1 - L.y0, L.x1 - L.x0), bx = L.x1 + Math.cos(a) * 10, by = L.y1 + Math.sin(a) * 10;
    plLimb(c, L.x1, L.y1, bx, by, 16, 17, C.sh); plLine(c, [bx - Math.sin(a) * 8, by + Math.cos(a) * 8, bx + Math.sin(a) * 8, by - Math.cos(a) * 8], C.gold, 2.6);
  } else {
    const fx2 = sit ? 22 : 16;
    for (const s of [-1, 1]) { c.fillStyle = C.sh; c.beginPath(); c.ellipse(s * fx2, hem + 1, 10, 4, 0, 0, 7); c.fill(); c.fillStyle = C.gold; c.fillRect(s * fx2 + 5, hem - 1, 3, 2); }
  }

  // both arms over the robe, then the shoulder mantle
  arm(-1, P.B, { open: q.open }); arm(1, P.F, { open: q.open });
  plPoly(c, [-30 + sx, sy + 8, -22 + sx, sy - 6, -10 + sx, sy - 12, 10 + sx, sy - 12, 22 + sx, sy - 6, 30 + sx, sy + 8, 14, sy + 14, -14, sy + 14], C.md);
  plLine(c, [-30 + sx, sy + 8, -22 + sx, sy - 6, -10 + sx, sy - 12, 10 + sx, sy - 12, 22 + sx, sy - 6, 30 + sx, sy + 8], C.gold, 1.6);
  plPoly(c, [-12 + sx, sy - 8, 12 + sx, sy - 8, 8, sy + 8, -8, sy + 8], C.sh);

  // the head: a hood, a void face, two glowing eyes, the spiked crown
  const hx = P.hx, hy = P.hy;
  c.fillStyle = C.sh; c.beginPath(); c.ellipse(hx, hy, 12, 13, 0, 0, 7); c.fill();
  c.fillStyle = C.vd; c.beginPath(); c.ellipse(hx + 1, hy + 1, 8, 9.5, 0, 0, 7); c.fill();
  c.globalAlpha = Math.max(0.1, q.eye); c.fillStyle = C.eye; c.fillRect(hx - 4.5, hy - 1, 2.6, 1.6); c.fillRect(hx + 2.5, hy - 1, 2.6, 1.6);
  c.globalAlpha = 1;
  const by0 = hy - 8;
  plPoly(c, [hx - 10, by0 - 6, hx + 10, by0 - 6, hx + 9, by0, hx - 9, by0], C.gold);
  plPoly(c, [hx - 9, by0 - 1, hx + 9, by0 - 1, hx + 9, by0 + 1.2, hx - 9, by0 + 1.2], C.goldDk);
  [[-10, 9], [-5, 13], [0, 19], [5, 13], [10, 9]].forEach(([dx, h]) => { plPoly(c, [hx + dx - 2.6, by0 - 6, hx + dx, by0 - 6 - h, hx + dx + 2.6, by0 - 6], C.gold); plPoly(c, [hx + dx - 2.6, by0 - 6, hx + dx - 0.2, by0 - 6 - h, hx + dx - 0.4, by0 - 6], C.goldLt); });
  c.fillStyle = C.ruby; c.fillRect(hx - 1, by0 - 4, 2, 2.4);
}

function mkPlu(pose, fr) {
  const tab = PL_P[pose] || PL_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi];
  return plSpr("PL" + pose + fi, c => plDraw(c, q));
}

// ===== The throne (stays in the arena after he stands up) =====
function drawPluThrone() {
  if (!pluThr) return;
  const x = pluThr.x | 0, B = "#1d1318", D = "#2b1e26", M = "#3d2b30", G1 = PL_C.gold, G2 = PL_C.goldDk, R = "#4a1620";
  X.save();
  X.fillStyle = "#0b0709"; X.fillRect(x - 54, G - 8, 108, 8);
  X.fillStyle = M; X.fillRect(x - 50, G - 8, 100, 4); X.fillStyle = G2; X.fillRect(x - 50, G - 8, 100, 1);
  X.fillStyle = D; X.fillRect(x - 42, G - 15, 84, 7); X.fillStyle = G2; X.fillRect(x - 42, G - 15, 84, 1);
  X.fillStyle = B; X.fillRect(x - 38, G - 128, 76, 114);            // the tall back
  X.fillStyle = D; X.fillRect(x - 34, G - 124, 68, 106);
  X.fillStyle = G1; X.fillRect(x - 38, G - 128, 76, 2); X.fillRect(x - 38, G - 128, 2, 114); X.fillRect(x + 36, G - 128, 2, 114);
  X.fillStyle = M; X.fillRect(x - 24, G - 108, 48, 84);             // inset panel
  X.fillStyle = G2; X.fillRect(x - 24, G - 108, 48, 1); X.fillRect(x - 24, G - 25, 48, 1); X.fillRect(x - 24, G - 108, 1, 84); X.fillRect(x + 23, G - 108, 1, 84);
  X.fillStyle = G1;                                                  // a crown of spikes on top
  for (const [dx, h] of [[-34, 12], [-20, 20], [-6, 28], [8, 20], [22, 12], [34, 8]]) { X.fillRect(x + dx - 1, G - 128 - h, 4, h); X.fillRect(x + dx, G - 128 - h - 3, 2, 3); }
  X.fillStyle = "#e6b93a"; X.fillRect(x - 2, G - 150, 4, 3);
  X.fillStyle = D; X.fillRect(x - 50, G - 46, 14, 32); X.fillRect(x + 36, G - 46, 14, 32);   // armrests
  X.fillStyle = G1; X.fillRect(x - 50, G - 46, 14, 2); X.fillRect(x + 36, G - 46, 14, 2);
  X.fillStyle = R; X.fillRect(x - 34, G - 28, 68, 14); X.fillStyle = G1; X.fillRect(x - 34, G - 28, 68, 1);
  X.fillStyle = PL_C.coin;                                           // heaps of gold at the foot of the throne
  for (const [dx, w] of [[-64, 14], [-52, 8], [54, 12], [66, 10], [48, 7]]) { X.beginPath(); X.ellipse(x + dx, G - 2, w, 4, 0, 0, 7); X.fill(); }
  X.fillStyle = PL_C.coinLt; for (const dx of [-66, -56, 52, 68]) X.fillRect(x + dx, G - 5, 2, 1);
  X.fillStyle = PL_C.coinDk; for (const dx of [-60, -48, 58]) X.fillRect(x + dx, G - 1, 3, 1);
  X.restore();
}

// ===== AI =====
const pluClamp = x => Math.max(50, Math.min(LW - 50, x));
const pluDm = (e, m) => e.dm * m;
const pluKids = () => en.filter(o => o.minion === "plutus" && !o.dead).length + portals.filter(pt => pt.mn === "plutus").length;

function pluInit(e) {
  Object.assign(e, { plu: 1, w: 92, h: 112, mv: 0, cmb: [], cn: 0, rec: 40, am: "sit", af: 0, apT: 0, lc: -1, chain: 0, whiff: 0, kCd: 0,
    sumDone: 0, sumGo: 0, regSay: 0, dmk: null, wv: null, pfx: null, ent: 1, eph: 0, et: 0, ghost: 1, f: -1 });
  e.x = Math.min(e.x, LW - 150);   // the throne sits far enough in that he and his wings are fully on screen when he rises
  pluThr = { x: e.x };
}

// Entrance: Plutus sits slumped on his throne. When Dante comes close he lifts his head, then slowly stands. No damage, and he cannot be hurt, until he is up.
function pluEntrance(e, ad) {
  e.y = G; e.mv = 0;
  const t = ++e.et;
  if (e.eph === 0) {
    e.am = "sit"; e.af = (e.bt / 45 | 0) & 1; e.f = Math.sign(p.x - e.x) || e.f;
    if (ad < PL_SPOT || e.bt > 900) {
      e.eph = 1; e.et = 0; SFX.telegraph();
      fx.push({ x: e.x, y: e.y - 128, vx: 0, vy: -0.4, l: 50, c: PL_C.goldLt, t: "!" });
      say("Plutus lifts his heavy gaze to you...");
    }
    return;
  }
  if (e.eph === 1) { e.am = "spot"; e.af = Math.min(2, t / 12 | 0); if (t >= 40) { e.eph = 2; e.et = 0; } return; }
  if (e.eph === 2) {
    const STAND = 100;
    e.am = "stand"; e.af = Math.min(7, (t / STAND * 8) | 0);
    if (t % 20 === 0) { sh = Math.max(sh, 3); SFX.land(); burst(e.x, G - 4, 4, "#5a4a3a"); }
    if (t >= STAND) { e.eph = 3; e.et = 0; }
    return;
  }
  e.am = "rain"; e.af = 1;     // risen: arms and wings wide
  if (t === 1) { SFX.roar(); sh = Math.max(sh, 12); burst(e.x, G - 20, 14, PL_C.gold); burst(e.x, G - 6, 8, "#5a4a3a"); say("Plutus rises from his throne!"); }
  if (t >= 44) { e.ent = 0; e.ghost = 0; e.rec = 34; e.am = "idle"; e.af = 0; }
}

// A parried attack breaks whatever he was doing and staggers him.
function pluInterrupt(e, d) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 60;
  staggerBoss(e, d);
  say("Parried! Plutus staggers!");
}

// Attack 3, Brutal Kick: a long, heavy kick for anyone who is too close. Parry it or dodge it; a failed defence stuns Dante for 0.67 s.
function pluKick(e) {
  const dx = p.x - e.x;
  SFX.land(); sh = Math.max(sh, 6);
  burst(e.x + e.f * 56, e.y - 30, 6, PL_C.gold);
  e.pfx = { kind: "kick", t: 14, tot: 14 };
  if (p.hp <= 0 || dx * e.f < -14 || Math.abs(dx) > PL_KICK || Math.abs(p.y - e.y) > 46) return;
  const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(pluDm(e, 1.0), Math.sign(dx) || e.f, { kb: 1.8, inv: 14 });
  if (parried) pluInterrupt(e, pluDm(e, 1.0));
  else if (p.hp < hp0 && p.hp > 0) pluStun(PL_STUN);
}

// A kick that lands stuns Dante, then briefly protects him so a second kick cannot chain the stun.
function pluStun(frames) {
  p.hs = Math.max(p.hs, frames); p.stun = frames;
  p.vx = 0; if (p.y >= G) p.vy = 0;
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0;
  p.inv = Math.max(p.inv, frames + 14);
  sh = Math.max(sh, 9); hitstop = Math.max(hitstop, 5);
  burst(p.x, p.y - 24, 14, PL_C.goldLt);
  fx.push({ x: p.x, y: p.y - 58, vx: 0, vy: -0.8, l: 50, c: PL_C.goldLt, t: "STUNNED!" });
  say("Plutus's kick stuns you!");
}

// Attack 1, Golden Rain: a rain of coins around and on Dante. Every coin is marked on the floor first. Dodge only: coins cannot be parried or reflected.
function pluRain(e) {
  const n = e.rg ? 18 : 14, gap = e.rg ? 2.4 : 3;
  SFX.roar(); sh = Math.max(sh, 5);
  const q = plPose(e), h = plWorld(e, plPts(q).F.hx, plPts(q).F.hy);
  burst(h[0], h[1], 10, PL_C.gold);
  for (let k = 0; k < n; k++) {
    let x = k % 3 === 0 ? p.x + p.vx * 10 + (R() - 0.5) * 14 : p.x + (R() - 0.5) * 340;
    x = Math.max(24, Math.min(LW - 24, x));
    pj.push({ x, y: -18 - R() * 10, vx: 0, vy: 5.2 + R() * 0.8, dm: pluDm(e, 0.4), l: 420, rw: 9, np: 1, rn: 1, dl: Math.round(26 + k * gap), pk: "pcoin", seed: (R() * 1000) | 0 });
  }
  say("Plutus rains gold - keep moving!");
}
function pluRainFx(e) {
  if (e.bt % 5) return;
  const q = plPose(e), h = plWorld(e, plPts(q).F.hx, plPts(q).F.hy);
  fx.push({ x: h[0] + (R() - 0.5) * 16, y: h[1] - R() * 10, vx: (R() - 0.5) * 1.2, vy: -0.5 - R() * 0.6, l: 26, c: R() < 0.5 ? PL_C.coinLt : PL_C.coin });
}
function pluCoinLand(o) {
  burst(o.x, G - 4, 4, PL_C.coin); burst(o.x, G - 6, 2, PL_C.coinLt);
  if (Math.abs(o.x - p.x) < 200) sh = Math.max(sh, 1);
}

// Attack 2, Heavy Descent: he flies up and out of sight, a marker tracks Dante then locks (white), and he crashes down onto it. Dodge only (roll, jump or distance).
function pluLaunch(e) {
  SFX.jump(); sh = Math.max(sh, 5);
  burst(e.x - 30, G - 4, 8, "#5a4a3a"); burst(e.x + 30, G - 4, 8, "#5a4a3a");
  e.dmk = { x: e.x, lock: 0 };
}
function pluDescTick(e, i, dur) {
  const u = Math.min(1, (e.mt + 1) / dur), m = e.dmk;
  if (i === 1) e.y = G - PL_FLY * u * u;
  else if (i === 2) { e.y = G - PL_FLY; if (m) { const s = e.rg ? 4.2 : 3.2; m.x = Math.max(40, Math.min(LW - 40, m.x + Math.max(-s, Math.min(s, p.x - m.x)))); e.x = m.x; } }
  else if (i === 3) { e.y = G - PL_FLY; if (m) e.x = m.x; }
  else if (i === 4) { e.y = G - PL_FLY * (1 - u * u); if (m) e.x = m.x; }
  else e.y = G;
  e.ghost = e.y < G - 36 ? 1 : 0;
}
function pluCrash(e) {
  e.y = G; e.vy = 0; e.ghost = 0;
  SFX.land(); sh = Math.max(sh, 15); hitstop = Math.max(hitstop, 3);
  burst(e.x - 30, G - 4, 10, "#6a5440"); burst(e.x + 30, G - 4, 10, "#6a5440"); burst(e.x, G - 6, 8, PL_C.gold);
  e.wv = { x: e.x, t: 22, tot: 22, kind: "crash" };
  e.dmk = null;
  const dx = p.x - e.x;
  if (p.hp > 0 && Math.abs(dx) < PL_CRASH && p.y > G - 40) {
    const hp0 = p.hp;
    hurt(pluDm(e, 1.9), Math.sign(dx) || 1, { np: 1, kb: 2.4, inv: 20 });
    if (p.hp < hp0) { p.hs = Math.max(p.hs, 20); p.vy = -4; say("Plutus crushes you!"); }
  }
}

// Shockwave & Brute Summon: he slams his whole body onto the floor. The shockwave throws every player in reach away. Used once per fight, when his health becomes critical (below 25%),
// and the same slam raises the Brutes. While any Brute lives he regenerates 5% of his maximum health per second.
function pluShock(e) {
  e.y = G; e.ghost = 0;
  SFX.land(); SFX.roar(); sh = Math.max(sh, 18); hitstop = Math.max(hitstop, 4);
  burst(e.x - 34, G - 4, 12, "#6a5440"); burst(e.x + 34, G - 4, 12, "#6a5440"); burst(e.x, G - 6, 10, PL_C.gold);
  e.wv = { x: e.x, t: 44, tot: 44, kind: "shock" };
  const dx = p.x - e.x;
  if (p.hp > 0 && Math.abs(dx) < PL_PUSH) {
    const d = Math.sign(dx) || -e.f;
    p.vx = d * 9; p.vy = Math.min(p.vy, -2.5); p.hs = Math.max(p.hs, 16); p.atk = 0; p.roll = 0; p.plunge = 0;
    fx.push({ x: p.x, y: p.y - 56, vx: 0, vy: -0.8, l: 40, c: PL_C.goldLt, t: "PUSHED!" });
  }
  if (e.sumGo) {
    e.sumGo = 0;
    const side = Math.sign(p.x - e.x) || -e.f;
    for (let k = 0; k < PL_BRUTES; k++) portals.push({ x: Math.max(40, Math.min(LW - 40, e.x + side * (80 + k * 55))), t: 34 + k * 8, ty: "brute", vi: -1, mn: "plutus" });
    say("Plutus slams the ground - Brutes rise to guard him!");
  }
}
function pluBrute(e) { e.hot = 1; e.cd = 20; }

// Ticked at the top of his step (even while staggered): the Brutes feed him.
function pluTick(e) {
  if (!e.sumDone || e.dead || e.ent) return;
  const n = en.filter(o => o.minion === "plutus" && !o.dead).length;
  if (n > 0) {
    if (e.hp > 0 && e.hp < e.mh) e.hp = Math.min(e.mh, e.hp + e.mh * PL_REGEN / 60);
    if (e.bt % 7 === 0) fx.push({ x: e.x + (R() - 0.5) * 60, y: e.y - 16 - R() * 86, vx: 0, vy: -0.7, l: 34, c: R() < 0.5 ? PL_C.goldLt : "#8fe28a" });
    if (!e.regSay) { e.regSay = 1; say("The Brutes feed Plutus - he regenerates! Cut them down!"); }
  } else e.regSay = 0;
}

const PLU_M = {
  rain: { fr: [34, 10, 64, 26], sq: [["rain", 0], ["rain", 1], ["rain", 2], ["rain", 4]], cy: { 2: 2 }, hit: 1, ev: { 1: e => pluRain(e) }, tick: (e, i) => { if (i === 1 || i === 2) pluRainFx(e); } },
  descent: { fr: [30, 16, 56, 16, 10, 14, 44], sq: [["descent", 0], ["descent", 1], ["descent", 2], ["descent", 2], ["descent", 3], ["descent", 4], ["descent", 5]], hit: 5, warn: [0, 3], lock: 2,
    ev: { 1: e => pluLaunch(e), 3: e => { if (e.dmk) e.dmk.lock = 1; SFX.telegraph(); }, 5: e => pluCrash(e) }, tick: pluDescTick },
  kick: { fr: [24, 6, 8, 26], sq: [["kick", 0], ["kick", 1], ["kick", 2], ["kick", 3]], hit: 1, gap: PL_KICK - 6, ev: { 1: e => pluKick(e) } },
  shock: { fr: [46, 16, 8, 56], sq: [["slam", 0], ["slam", 1], ["slam", 2], ["slam", 3]], hit: 2, warn: [0, 1], lock: 2, ev: { 2: e => pluShock(e) },
    tick: (e, i, dur) => { e.y = i === 1 ? G - 34 * Math.sin(Math.min(1, (e.mt + 1) / dur) * 3.14159) : G; } }
};
const PLU_C = [["rain"], ["descent"], ["kick"], ["rain", "descent"], ["kick", "rain"], ["descent", "kick"]];
const PLU_CR = [["descent", "descent"], ["rain", "rain"], ["kick", "descent", "rain"]];   // added once enraged (< 40% health)
const PLU_FAR = new Set(["rain", "descent"]);

function pluPick(e, ad) {
  if (!e.sumDone && e.hp < e.mh * PL_CRIT && !p.grab) { e.sumDone = 1; e.sumGo = 1; return ["shock"]; }
  if (ad < PL_KICK + 14 && e.kCd <= 0) { e.kCd = e.rg ? 80 : 130; return ["kick"]; }
  const all = e.rg ? [...PLU_C, ...PLU_CR] : PLU_C;
  let pool = all.map((c, i) => i).filter(i => i !== e.lc);
  if (ad > 170) { const far = pool.filter(i => PLU_FAR.has(all[i][0])); if (far.length) pool = far; }
  e.lc = pool[(R() * pool.length) | 0];
  return [...all[e.lc]];
}

function pluBegin(e, name) {
  const M = PLU_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.whiff = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function pluEnd(e) {
  e.mv = 0; e.wu = 0; e.ghost = 0; e.y = G; e.dmk = null;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(64 * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 30 : 0); }
}

function pluMove(e, dx, ch) {
  const M = PLU_M[e.mv], i = e.mi, hit = M.hit || 0;
  const dur = Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.75 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq[i];
  e.am = sq[0]; e.af = sq[1];
  if (M.cy && M.cy[i]) e.af = sq[1] + (e.mt / 6 | 0) % M.cy[i];
  e.wu = (M.warn ? M.warn.includes(i) : i < hit) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = pluClamp(e.x + e.f * v * ch);
  if (M.tick) M.tick(e, i, dur);
  if (!e.mv || e.mi !== i) return;
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) pluEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepPlu(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rg ? 0.86 : 1;
  if (e.wv && e.wv.t > 0) e.wv.t--;
  if (e.pfx && e.pfx.t > 0) e.pfx.t--;
  if (e.ent) { pluEntrance(e, ad); return; }
  if (e.mv) { pluMove(e, dx, ch); return; }
  if (e.kCd > 0) e.kCd--;
  e.wu = 0; e.f = Math.sign(dx) || e.f;
  const walkSp = e.sp * 0.95 * ch;
  if (e.rec > 0) {
    e.rec--;
    if (ad < PL_KICK - 10 && e.kCd <= 0 && e.rec < 34 && pluKids() === 0) { e.rec = 0; e.cmb = ["kick"]; e.kCd = e.rg ? 80 : 130; return; }   // too close: he does not wait to be hit
    if (pluKids() > 0 && ad < 190) { e.x = pluClamp(e.x - e.f * walkSp * 0.8); e.am = "walk"; e.af = (e.bt / 9 | 0) % 6; }   // behind his Brutes
    else if (ad > 130) { e.x = pluClamp(e.x + e.f * walkSp * 0.7); e.am = "walk"; e.af = (e.bt / 9 | 0) % 6; }
    else { e.am = "idle"; e.af = (e.bt / 12 | 0) % 6; }
    return;
  }
  if (!e.cmb.length) { e.cmb = pluPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = PLU_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 150) {
    e.x = pluClamp(e.x + e.f * walkSp * 1.1); e.am = "walk"; e.af = (e.bt / 7 | 0) % 6;
    if (e.bt % 18 === 0) { sh = Math.max(sh, 1.5); burst(e.x - e.f * 16, G - 3, 2, "#3a2a22"); }
    return;
  }
  e.apT = 0; e.cmb.shift();
  pluBegin(e, nm);
  pluMove(e, dx, ch);
}

// A staggered Plutus drops what he was doing (called from cancelBossMove).
function pluCancel(e) {
  if (e.mv === "shock" && e.sumGo) e.sumDone = 0;   // the summon never happened: try again later
  if (e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 30; }
  e.dmk = null;
  if (!e.ent) e.ghost = 0;
  if (e.y < G && !e.ent) { e.y = G; e.vy = 0; }
}

// ===== Death: the back gives way =====
// He buckles (the spine cracks, arms and wings fling up), then topples backward onto his back and lies there. The crown rolls off and gold spills across the floor.
const PL_BUCKLE = 50, PL_FALL = 62, PL_LAID = PL_BUCKLE + PL_FALL;

function pluDeath(e) {
  for (const o of en) if (o.minion === "plutus" && !o.dead) { o.dead = 1; burst(o.x, o.y - 20, 10, PL_C.gold); }
  portals = portals.filter(pt => pt.mn !== "plutus");
  pj = pj.filter(o => o.pk !== "pcoin");
  if (p.grab && p.grab.e === e) p.grab = null;
  let f = e.f || 1;
  if (e.x - f * 130 < 10 || e.x - f * 130 > LW - 10) f = -f;   // always fall toward the side with room
  pluDead.push({ x: e.x, f, t: 0, coins: [], crown: null, done: 0 });
  e.y = G;
  SFX.roar(); sh = Math.max(sh, 12); hitstop = Math.max(hitstop, 6);
  say("Plutus's back gives way!");
}

function stepPluDead() {
  for (const z of pluDead) {
    z.t++;
    if (z.t === PL_BUCKLE - 6) { SFX.hit(1, 1); sh = Math.max(sh, 9); burst(z.x - z.f * 14, G - 52, 10, PL_C.bone); fx.push({ x: z.x, y: G - 120, vx: 0, vy: -0.6, l: 44, c: PL_C.goldLt, t: "CRACK!" }); }
    if (z.t === PL_LAID) {
      SFX.land(); SFX.roar(); sh = Math.max(sh, 16); hitstop = Math.max(hitstop, 3);
      const bx = z.x - z.f * 60;
      burst(bx, G - 4, 16, "#6a5440"); burst(bx, G - 6, 10, PL_C.gold);
      for (let k = 0; k < 20; k++) z.coins.push({ x: bx + (R() - 0.5) * 50, y: G - 24 - R() * 20, vx: (R() - 0.5) * 6, vy: -2 - R() * 4, rest: 0, a: R() * 6.28 });
      z.crown = { x: bx - z.f * 62, y: G - 20, vx: -z.f * 2.2, vy: -3.6, a: 0, rest: 0 };
    }
    for (const c of z.coins) if (!c.rest) {
      c.x += c.vx; c.y += c.vy; c.vy += 0.3; c.vx *= 0.99;
      if (c.y >= G - 1) { c.y = G - 1; if (Math.abs(c.vy) > 1.4) { c.vy = -c.vy * 0.4; c.vx *= 0.7; } else { c.rest = 1; c.vx = c.vy = 0; } }
    }
    const cr = z.crown;
    if (cr && !cr.rest) {
      cr.x += cr.vx; cr.y += cr.vy; cr.vy += 0.3; cr.a += cr.vx * 0.12;
      if (cr.y >= G - 3) { cr.y = G - 3; if (Math.abs(cr.vy) > 1.6) { cr.vy = -cr.vy * 0.35; cr.vx *= 0.6; } else { cr.rest = 1; cr.a = 0.3 * -z.f; } }
    }
    if (z.t > PL_LAID && z.t % 24 === 0 && z.coins.length) { const c = z.coins[(R() * z.coins.length) | 0]; fx.push({ x: c.x, y: c.y - 2, vx: 0, vy: -0.4, l: 22, c: PL_C.coinLt }); }
    if (z.t > PL_LAID + 90) z.done = 1;
  }
}

function drawPluDead() {
  for (const z of pluDead) {
    const k = PL_K;
    if (z.t < PL_BUCKLE) {
      const sh2 = z.t > 8 && z.t < PL_BUCKLE - 6 ? (z.t & 2 ? 1 : -1) : 0;
      dsPlu(mkPlu("buckle", z.t < PL_BUCKLE * 0.6 ? 0 : 1), z.x + sh2, G, z.f, k);
    } else {
      const u = Math.min(1, (z.t - PL_BUCKLE) / PL_FALL), th = Math.min(1.5, u * u * 1.5) + (z.t > PL_LAID ? Math.max(0, 0.05 * Math.sin((z.t - PL_LAID) * 0.5) * (1 - (z.t - PL_LAID) / 30)) : 0);
      const px = z.x - z.f * 30;
      X.save();
      X.translate(px, G); X.rotate(-z.f * th);
      dsPlu(mkPlu(u < 0.85 ? "buckle" : "dead", u < 0.85 ? 1 : 0), z.f * 30, 0, z.f, k);
      X.restore();
    }
    for (const c of z.coins) {
      X.fillStyle = PL_C.coinDk; X.beginPath(); X.ellipse(c.x, c.y, 3.2, 2.2, 0, 0, 7); X.fill();
      X.fillStyle = PL_C.coin; X.beginPath(); X.ellipse(c.x, c.y - 0.4, 2.6, 1.7, 0, 0, 7); X.fill();
      X.fillStyle = PL_C.coinLt; X.fillRect(c.x - 1, c.y - 1.4, 1.4, 1);
    }
    const cr = z.crown;
    if (cr) {
      X.save(); X.translate(cr.x, cr.y); X.rotate(cr.a);
      X.fillStyle = PL_C.gold; X.fillRect(-7, -3, 14, 4);
      for (const dx of [-6, -3, 0, 3, 6]) { X.beginPath(); X.moveTo(dx - 1.6, -3); X.lineTo(dx, dx === 0 ? -12 : -8); X.lineTo(dx + 1.6, -3); X.fill(); }
      X.fillStyle = PL_C.goldDk; X.fillRect(-7, 0, 14, 1);
      X.restore();
    }
  }
}

// ===== Effects drawn behind and around him =====
function pluFx(e) {
  const h = Math.max(0, G - e.y), sc = Math.max(0.4, 1 - h / 420);
  X.save();
  X.globalAlpha = Math.max(0.1, 0.36 - h / 700); X.fillStyle = "#07040a";
  X.beginPath(); X.ellipse(e.x, G - 1, 52 * sc, 7 * sc, 0, 0, 7); X.fill();
  X.globalAlpha = 1;
  const m = e.dmk;
  if (m) {   // the Heavy Descent marker: gold while it tracks Dante, white once it locks
    const lock = m.lock, pulse = 0.5 + 0.5 * Math.sin(tm / (lock ? 1.8 : 5));
    X.globalAlpha = 0.16 + 0.12 * pulse; X.fillStyle = lock ? "#ffffff" : PL_C.coin;
    X.beginPath(); X.ellipse(m.x, G - 1, PL_CRASH, 9, 0, 0, 7); X.fill();
    X.globalAlpha = 0.6 + 0.4 * pulse; X.strokeStyle = lock ? "#ffffff" : PL_C.goldLt; X.lineWidth = 1.4;
    X.beginPath(); X.ellipse(m.x, G - 1, PL_CRASH, 9, 0, 0, 7); X.stroke();
    X.beginPath(); X.ellipse(m.x, G - 1, PL_CRASH * 0.55, 5, 0, 0, 7); X.stroke();
    X.globalAlpha = (lock ? 0.35 : 0.14) * (0.6 + 0.4 * pulse); X.fillStyle = lock ? "#ffffff" : PL_C.coin; X.fillRect(m.x - 6, 0, 12, G - 1);
  }
  const w = e.wv;
  if (w && w.t > 0) {   // shock rings along the floor
    const u = 1 - w.t / w.tot, big = w.kind === "shock", rx = 10 + u * (big ? PL_PUSH : 80);
    X.globalAlpha = Math.min(1, w.t / 10) * 0.85; X.strokeStyle = big ? "#fff1b0" : PL_C.goldLt; X.lineWidth = big ? 2 : 1.4;
    X.beginPath(); X.ellipse(w.x, G - 1, rx, 3 + u * (big ? 14 : 6), 0, 0, 7); X.stroke();
    if (big) { X.lineWidth = 1; X.beginPath(); X.ellipse(w.x, G - 1, rx * 0.7, 2 + u * 9, 0, 0, 7); X.stroke(); }
  }
  const k = e.pfx;
  if (k && k.t > 0) {   // the kick's swoosh
    const u = 1 - k.t / k.tot, cx = e.x + e.f * 22, cy = e.y - 32;
    X.globalAlpha = 0.85 * (1 - u); X.strokeStyle = "#fff1b0"; X.lineWidth = 3 - u * 2;
    X.beginPath();
    if (e.f > 0) X.arc(cx, cy, 58, 0.5, -0.9, true); else X.arc(cx, cy, 58, Math.PI - 0.5, Math.PI + 0.9, false);
    X.stroke();
  }
  if (e.mv === "rain" && e.mi >= 1 && e.mi <= 2) {   // a gold glow gathers over the raised hand, coins orbit it
    const q = plPose(e), P = plPts(q), hnd = plWorld(e, P.F.hx, P.F.hy - 6), pulse = 0.5 + 0.5 * Math.sin(tm / 3);
    X.globalAlpha = 0.22 + 0.12 * pulse; X.fillStyle = PL_C.coin;
    X.beginPath(); X.arc(hnd[0], hnd[1], 13 + 3 * pulse, 0, 7); X.fill();
    X.globalAlpha = 0.9;
    for (let i = 0; i < 4; i++) {
      const a = tm / 9 + i * 1.571, ox = Math.cos(a) * 14, oy = Math.sin(a) * 5;
      X.fillStyle = PL_C.coinDk; X.fillRect(hnd[0] + ox - 2, hnd[1] + oy - 2, 4, 4); X.fillStyle = PL_C.coin; X.fillRect(hnd[0] + ox - 1, hnd[1] + oy - 1, 3, 3);
    }
  }
  if (e.sumDone && !e.ent && en.some(o => o.minion === "plutus" && !o.dead)) {   // the Brutes feed him: a gold aura
    X.globalAlpha = 0.12 + 0.08 * Math.sin(tm / 6); X.fillStyle = "#ffe07a";
    X.beginPath(); X.ellipse(e.x, e.y - 58, 62, 74, 0, 0, 7); X.fill();
  }
  X.restore();
}

// A falling coin: a floor marker first, then a spinning coin with a streak and a small shadow.
function drawPluCoin(o) {
  if (o.dl > 0) {
    const q = Math.min(1, o.dl / 40), pulse = 0.5 + 0.5 * Math.sin(tm / (o.dl < 16 ? 1.8 : 4));
    X.save();
    X.globalAlpha = 0.3 + 0.3 * (1 - q) * pulse; X.fillStyle = "#1a0f08";
    X.beginPath(); X.ellipse(o.x, G - 1, 8 + 4 * q, 2.5 + q, 0, 0, 7); X.fill();
    X.globalAlpha = 0.5 + 0.4 * pulse; X.strokeStyle = o.dl < 16 ? "#fff1b0" : PL_C.coin; X.lineWidth = 1;
    X.beginPath(); X.ellipse(o.x, G - 1, 12 * (0.45 + 0.55 * q), 3.2 * (0.45 + 0.55 * q), 0, 0, 7); X.stroke();
    X.restore();
    return;
  }
  const w = Math.abs(Math.cos(o.y * 0.18 + o.seed)) * 3.4 + 1;
  X.save();
  X.globalAlpha = 0.22; X.fillStyle = PL_C.coin; X.fillRect(o.x - 0.5, o.y - 26, 1, 22);
  X.fillStyle = "#1a0f08"; X.beginPath(); X.ellipse(o.x, G - 1, 6, 1.8, 0, 0, 7); X.fill();
  X.globalAlpha = 1;
  X.fillStyle = PL_C.coinDk; X.beginPath(); X.ellipse(o.x, o.y, w + 0.9, 5.3, 0, 0, 7); X.fill();
  X.fillStyle = PL_C.coin; X.beginPath(); X.ellipse(o.x, o.y, w, 4.4, 0, 0, 7); X.fill();
  X.fillStyle = PL_C.coinLt; X.fillRect(o.x - w * 0.4, o.y - 3, 1, 2);
  X.restore();
}
