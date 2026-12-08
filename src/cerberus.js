// ===== Cerberus: the three-headed hound of Gluttony (trials 5 and 10) =====
// Phase I (trial 5): a lean, near-black hound in an iron chain collar with a spiked whip tail.
// Phase II (trial 10): the same three heads on a rotted body: ribs, toothed mouths along the flank, and three writhing tendril-tails that end in maws.
// Bespoke sprite, AI, effects, entrances and the two rotting deaths. Small hooks live in engine.js / render.js.
// Sprite (authored facing right, feet on y = 0, body centre on x = 0, drawn on his own 200x140-unit canvas):
//   bob/cr lower the whole body, fh/bh raise (-) or drop (+) the front / back, lean shifts it forward,
//   fo = foot offsets [front near, front far, back near, back far], na = neck angles [far, low, near] (0 = forward, - = up),
//   ha = head angles, jo = jaw openings, nx = neck stretch, ta/tc/tw = Phase I tail base angle / curl / wave,
//   rot = Phase I corpse decay (0 .. 1, drifts toward the Phase II look), dec = Phase II flesh eaten down to the bone.

const CB_C = {
  vd: "#09050a", sh: "#140d16", dk: "#1f1622", md: "#2e2230", lt: "#453448", hi: "#5e4a62",
  eye: "#eadcc4", fang: "#f2eadc", mouth: "#3a0a14", gum: "#7a2232",
  ch: "#5e5056", chHi: "#8e7e86", chDk: "#2e2428",
  fl: "#7e6a74", flLt: "#9c8890", flHi: "#b8a6ac", flDk: "#56424e", bone: "#d8ccc0", boneDk: "#9a8c84", maw: "#2a0610",
  acid: "#a6b03a", acidLt: "#d8e070", acidDk: "#4c5a12"
};
const CB_K = 1.25;                               // draw scale: about 2.5x Dante's height, four times his length
const CB_UW = 200, CB_UH = 140, CB_AX = 100, CB_AY = 128;   // canvas units and the anchor (body centre, feet)
const CB_KIDMAX = 4;                             // imps alive at once
const CB_PSN = 240;                              // 4 seconds of poison
const CB_POOL = 600;                             // acid pools last 10 seconds
const CB_HEAL = 0.2;                             // a full feed restores 20% of max health
let cerDead = [], cerPend = null;                // corpses on the floor; the pending Phase II arrival (trial 10)

// Same snap-to-pixel + 1px outline pass as crisp(), for a w x h canvas.
function cbCrisp(c, w, h) {
  const d = c.getImageData(0, 0, w, h), a = d.data, T = w * h, o = new Uint8Array(T);
  for (let i = 0; i < T; i++) { o[i] = a[i * 4 + 3] > 110 ? 1 : 0; a[i * 4 + 3] = o[i] ? 255 : 0; }
  for (let i = 0; i < T; i++) if (o[i]) {
    const u = i >= w && !o[i - w], l = (i % w) > 0 && !o[i - 1], dn = i < T - w && !o[i + w], r = (i % w) < w - 1 && !o[i + 1];
    const q = u || l ? 1.4 : dn || r ? 0.62 : 1;
    if (q !== 1) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.min(255, a[i * 4 + k] * q);
  }
  for (let i = 0; i < T; i++) if (!o[i]) {
    const x = i % w, y = (i / w) | 0;
    if ((x > 0 && o[i - 1]) || (x < w - 1 && o[i + 1]) || (y > 0 && o[i - w]) || (y < h - 1 && o[i + w])) { a[i * 4] = 8; a[i * 4 + 1] = 3; a[i * 4 + 2] = 6; a[i * 4 + 3] = 255; }
  }
  c.putImageData(d, 0, 0);
}

function cbSpr(k, fn) {
  let s = SC[k];
  if (!s) {
    const w = CB_UW * 2, h = CB_UH * 2, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.lineCap = "round"; c.lineJoin = "round";
    c.scale(2, 2); c.translate(CB_AX, CB_AY);
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    cbCrisp(c, w, h);
    const fc = document.createElement("canvas");
    fc.width = w; fc.height = h;
    const fx = fc.getContext("2d");
    fx.drawImage(cv, 0, 0);
    fx.globalCompositeOperation = "source-atop"; fx.fillStyle = "rgba(255,240,220,0.85)"; fx.fillRect(0, 0, w, h);
    s = SC[k] = { cv, fl: fc, big: 1 };
  }
  return s;
}

// Draw a Cerberus sprite: the anchor (body centre, feet) lands on (x, y).
function dsCer(s, x, y, f, k = CB_K, flash = 0) {
  X.save();
  X.translate(x | 0, y | 0);
  X.scale(f * k, k);
  X.drawImage(flash ? s.fl : s.cv, -CB_AX, -CB_AY, CB_UW, CB_UH);
  X.restore();
}

const cbMix = (a, b, t) => {
  const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, "0")).join("");
};

// ===== Poses =====
const CB_P = (() => {
  const F = o => ({ bob: 0, cr: 0, fh: 0, bh: 0, lean: 0, fo: [[0, 0], [0, 0], [0, 0], [0, 0]], na: [-1.05, -0.25, -0.6], ha: [-0.12, 0.28, 0.08], jo: [0.12, 0.22, 0.16], nx: 0,
    ta: -2.55, tc: 1, tw: 0, rot: 0, dec: 0, j: 0, ...o });
  const idle = [], walk = [], run = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283, s = Math.sin(a);
    // breathing, the three heads move on their own and snap now and then
    idle.push(F({ bob: s * 0.6, na: [-1.05 + Math.sin(a) * 0.07, -0.25 + Math.sin(a + 2.1) * 0.07, -0.6 + Math.sin(a + 4.2) * 0.07],
      ha: [-0.12 + Math.sin(a + 1) * 0.06, 0.28 + Math.sin(a + 3) * 0.06, 0.08 + Math.sin(a + 5) * 0.06],
      jo: [0.12 + Math.max(0, Math.sin(a * 2)) * 0.28, 0.2 + Math.max(0, Math.sin(a * 2 + 2)) * 0.3, 0.14 + Math.max(0, Math.sin(a * 2 + 4)) * 0.32], tw: a, j: k }));
    // heavy prowl: a lateral-sequence walk, body bobbing on each footfall
    const g = (ph, st, lf) => [Math.sin(ph) * st, -Math.max(0, Math.cos(ph)) * lf];
    walk.push(F({ bob: -Math.abs(Math.sin(a * 2)) * 0.9, lean: 1, fo: [g(a + 1.57, 7, 5), g(a + 4.71, 7, 5), g(a, 7, 5), g(a + 3.14, 7, 5)],
      na: [-1.0 + s * 0.05, -0.22 - s * 0.05, -0.56 + s * 0.04], ha: [-0.1, 0.3 + s * 0.05, 0.1], jo: [0.12, 0.25, 0.18], tw: a * 2, j: k + 6 }));
    // bounding run: front pair and back pair reach and gather together, the body pitching
    run.push(F({ lean: 3, fh: -Math.sin(a) * 3.5, bh: Math.sin(a) * 3, fo: [g(a, 14, 8), g(a + 0.45, 14, 8), g(a + 3.14, 13, 7), g(a + 3.6, 13, 7)],
      na: [-0.85, -0.12, -0.42], ha: [0, 0.2, 0.1], jo: [0.35, 0.45, 0.4], ta: -2.85, tw: a * 2, j: k + 12 }));
  }
  const crouch = F({ cr: 7, lean: -6, nx: -5, na: [-0.9, -0.05, -0.45], ha: [0.1, 0.3, 0.2], jo: [0.25, 0.3, 0.3], fo: [[-3, 0], [-3, 0], [4, 0], [4, 0]] });
  const roar = j => F({ fh: -6 - j, cr: 1, na: [-1.35, -0.75, -1.05], ha: [-0.75, -0.5, -0.65], jo: [1.0 + j * 0.08, 0.95, 1.05 - j * 0.06], ta: -2.2, tw: j * 2, fo: [[3, -2 - j], [0, 0], [0, 0], [0, 0]], j: 30 + j });
  const down = (o = {}) => F({ bob: 26, lean: -2, na: [0.15, 0.55, 0.35], ha: [0.55, 0.75, 0.6], jo: [0.35, 0.5, 0.25], nx: 1, ta: -3.05, tc: 0.2, fo: [[16, 0], [12, 0], [12, 0], [8, 0]], ...o });
  return {
    idle, walk, run,
    turn: [F({ lean: -4, cr: 2, nx: -4, na: [-1.2, -0.5, -0.85], ha: [-0.3, 0, -0.2] }), F({ lean: -2, cr: 1, nx: -2 })],
    hurt: [F({ lean: -4, fh: -3, na: [-1.25, -0.5, -0.8], ha: [-0.4, 0, -0.25], jo: [0.6, 0.7, 0.6] }), F({ lean: -5, cr: 2, na: [-1.2, -0.42, -0.75], ha: [-0.3, 0.1, -0.15], jo: [0.4, 0.5, 0.45] })],
    // staggered: the heads droop, jaws hang
    stag: [F({ cr: 5, lean: -2, na: [-0.45, 0.45, 0.1], ha: [0.6, 0.85, 0.7], jo: [0.45, 0.55, 0.5], ta: -2.9, tc: 0.5 })],
    roar: [roar(0), roar(1)],
    // Phase I, attack 1: crouch, lunge with all three jaws open, bite shut, recover
    bite: [crouch, F({ cr: 8, lean: -7, nx: -6, na: [-0.85, 0, -0.42], ha: [0.12, 0.3, 0.2], jo: [0.4, 0.5, 0.45], fo: [[-4, 0], [-4, 0], [5, 0], [5, 0]] }),
      F({ lean: 8, fh: -2, nx: 6, na: [-0.55, 0.1, -0.22], ha: [0, 0.12, 0.04], jo: [1.0, 1.05, 1.0], fo: [[10, 0], [8, -3], [-8, 0], [-6, 0]], ta: -2.9 }),
      F({ lean: 8, nx: 6, na: [-0.55, 0.12, -0.2], ha: [0.05, 0.16, 0.08], jo: [0, 0, 0], fo: [[10, 0], [8, 0], [-8, 0], [-6, 0]], ta: -2.9 }),
      F({ lean: 2, na: [-0.95, -0.2, -0.55], jo: [0.2, 0.25, 0.2] })],
    // Phase I, attack 2: crouch, leap (legs tucked), fall (legs reaching), land, recover
    leap: [F({ cr: 9, fh: 2, nx: -4, na: [-0.8, 0.05, -0.4], ha: [0.25, 0.4, 0.3], fo: [[-2, 0], [-2, 0], [3, 0], [3, 0]] }),
      F({ fh: -4, bh: 2, fo: [[-6, -14], [-4, -12], [8, -12], [6, -11]], na: [-1.1, -0.4, -0.75], ha: [-0.3, 0.05, -0.15], jo: [0.6, 0.7, 0.6], ta: -2.3, tc: 1.6 }),
      F({ fh: 2, fo: [[7, -3], [5, -3], [-4, -4], [-6, -4]], na: [-0.6, 0.2, -0.2], ha: [0.35, 0.5, 0.4], jo: [0.9, 0.9, 0.9], ta: -2.2 }),
      F({ cr: 9, fo: [[9, 0], [6, 0], [-7, 0], [-9, 0]], na: [-0.5, 0.35, 0], ha: [0.5, 0.6, 0.5], jo: [0.6, 0.6, 0.6], ta: -2.9, tc: 0.6 }),
      F({ cr: 3, lean: 1 })],
    // Phase I, attack 3: rear the heads back, then all three spit
    spit: [F({ fh: -7, nx: -5, na: [-1.3, -0.6, -0.95], ha: [-0.65, -0.35, -0.5], jo: [0.35, 0.4, 0.35], fo: [[2, 0], [0, 0], [-2, 0], [-2, 0]] }),
      F({ fh: -2, lean: 2, nx: 4, na: [-0.8, 0, -0.4], ha: [0.05, 0.2, 0.12], jo: [1.1, 1.1, 1.1] }),
      F({ fh: -1, lean: 2, nx: 3, na: [-0.82, 0.02, -0.42], ha: [0.1, 0.22, 0.14], jo: [0.8, 0.85, 0.8] }),
      F({ lean: 1, jo: [0.25, 0.3, 0.25] })],
    // Howl (Phase I): rear up on the hind legs, all three heads to the sky
    howl: [F({ fh: -12, bh: 3, cr: 1, fo: [[6, -9], [4, -7], [0, 0], [0, 0]], na: [-1.4, -0.8, -1.1], ha: [-0.8, -0.55, -0.7], jo: [0.4, 0.4, 0.4] }),
      F({ fh: -15, bh: 3, fo: [[7, -12], [5, -10], [0, 0], [0, 0]], na: [-1.6, -1.05, -1.35], ha: [-1.2, -0.95, -1.1], jo: [1.05, 1.0, 1.05], ta: -2.0 }),
      F({ fh: -15, bh: 3, fo: [[7, -12], [5, -10], [0, 0], [0, 0]], na: [-1.62, -1.02, -1.38], ha: [-1.25, -0.9, -1.12], jo: [1.15, 1.05, 1.1], ta: -2.05, tw: 1 }),
      F({ fh: -4, lean: 1, na: [-1.1, -0.35, -0.7] })],
    // Phase II, attack 1: braced while a tendril coils and strikes, then the heads wait open for the dragged Dante and bite
    tail: [F({ cr: 4, lean: -3, na: [-1.1, -0.3, -0.65], ha: [-0.2, 0.2, 0] }), F({ cr: 2, lean: 1 }),
      F({ cr: 3, lean: -3, nx: 2, na: [-0.75, 0.1, -0.35], ha: [0.1, 0.25, 0.15], jo: [0.95, 1.0, 0.95] }),
      F({ lean: 5, nx: 6, na: [-0.65, 0.12, -0.28], ha: [0.1, 0.2, 0.12], jo: [0, 0, 0] }), F({ lean: 1 })],
    // Phase II, attack 2: the heads lower and heave, then vomit acid onto the floor
    vomit: [F({ cr: 3, na: [-0.65, 0.3, -0.1], ha: [0.55, 0.75, 0.65], jo: [0.2, 0.25, 0.2] }), F({ cr: 5, bob: 1, na: [-0.6, 0.35, -0.05], ha: [0.65, 0.85, 0.75], jo: [0.4, 0.5, 0.45] }),
      F({ cr: 2, lean: 2, nx: 3, na: [-0.5, 0.3, 0], ha: [0.55, 0.65, 0.6], jo: [1.1, 1.15, 1.1] }), F({ lean: 1 })],
    // Phase II, attack 3: rear back, lunge with the middle jaws gaping, then chew on whatever was caught
    devour: [F({ fh: -8, lean: -4, nx: -4, na: [-1.2, -0.45, -0.9], ha: [-0.45, -0.1, -0.6], jo: [0.5, 0.5, 1.25] }),
      F({ lean: 10, fh: 1, nx: 8, na: [-0.85, 0.1, -0.2], ha: [-0.1, 0.25, 0.1], jo: [0.8, 0.8, 1.35], fo: [[11, 0], [9, -3], [-8, 0], [-6, 0]] }),
      F({ lean: 3, nx: 3, na: [-0.9, -0.05, -0.32], ha: [-0.1, 0.2, 0.05], jo: [0.4, 0.4, 0.3] }),
      F({ lean: 3, nx: 3, bob: 0.8, na: [-0.92, -0.08, -0.3], ha: [-0.12, 0.18, 0.1], jo: [0.5, 0.45, 0.05] }),
      F({ lean: 1 })],
    // Phase II healing: the heads drop to the flesh floor and tear at it
    feed: [F({ cr: 4, na: [-0.1, 0.65, 0.3], ha: [0.8, 1.0, 0.9], jo: [0.4, 0.5, 0.45] }),
      F({ cr: 5, na: [-0.05, 0.7, 0.35], ha: [0.9, 1.05, 0.95], jo: [0.05, 0.6, 0.1] }), F({ cr: 5, bob: 0.6, na: [0, 0.68, 0.4], ha: [0.95, 1.0, 1.0], jo: [0.55, 0.05, 0.5] })],
    // collapse: knees give, the body drops, the heads hit the floor
    fall: [F({ cr: 8, lean: -2, na: [-0.6, 0.3, -0.1], ha: [0.3, 0.6, 0.4], jo: [0.6, 0.6, 0.6], fo: [[6, 0], [4, 0], [4, 0], [2, 0]] }), down({ bob: 16, na: [-0.2, 0.45, 0.15] }), down()],
    rot: [0.25, 0.5, 0.75, 1].map(r => down({ rot: r, bob: 26 + r * 3 })),
    dec: [down({ dec: 1, bob: 29 })]
  };
})();

// Two-bone IK: root r, target t, bones a and b; bend = +1 / -1 picks the side the joint goes to.
function cbIk(r, t, a, b, bend) {
  const dx = t[0] - r[0], dy = t[1] - r[1], d = Math.max(Math.abs(a - b) + 0.5, Math.min(a + b - 0.01, Math.hypot(dx, dy)));
  const ang = Math.atan2(dy, dx), A = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  return [[r[0] + Math.cos(ang + bend * A) * a, r[1] + Math.sin(ang + bend * A) * a], [r[0] + Math.cos(ang) * d, r[1] + Math.sin(ang) * d]];
}

function cbPts(q) {
  const sY = -44 + q.bob + q.cr + q.fh, hY = -42 + q.bob + q.cr * 0.7 + q.bh, S = [18 + q.lean, sY], Hp = [-23 + q.lean * 0.5, hY], fo = q.fo;
  const ft = (i, bx) => [bx + fo[i][0], Math.min(0, fo[i][1])];
  const front = (root, foot) => { const [el, wr] = cbIk(root, [foot[0] - 1.5, foot[1] - 5], 17, 17, 1); return { root, j: el, w: wr, foot }; };
  const hind = (root, foot) => { const [kn, hk] = cbIk(root, [foot[0] - 5, foot[1] - 12], 16, 15, -1); return { root, j: kn, w: hk, foot }; };
  const legs = [front([S[0] + 1, sY + 5], ft(0, 23)), front([S[0] - 3, sY + 4], ft(1, 16)), hind([Hp[0] + 2, hY + 3], ft(2, -19)), hind([Hp[0] - 3, hY + 2], ft(3, -26))];
  const NB = [S[0] + 7, sY - 6], bo = [[-5, -8], [4, 5], [1, -1]], nl = [21, 17, 20];
  const heads = [0, 1, 2].map(i => {
    const b = [NB[0] + bo[i][0], NB[1] + bo[i][1]], L = nl[i] + q.nx, a = q.na[i];
    return { b, h: [b[0] + Math.cos(a) * L, Math.min(-9, b[1] + Math.sin(a) * L)], ha: q.ha[i], jo: q.jo[i] };
  });
  return { S, Hp, sY, hY, legs, NB, heads, T0: [Hp[0] - 8, hY - 5] };
}

// A point of a head (in head-local units) in pose space.
const CB_HS = 1.3;   // head size
function cbHeadPt(hd, px, py) { px *= hd.s || CB_HS; py *= hd.s || CB_HS; const c = Math.cos(hd.ha), s = Math.sin(hd.ha); return [hd.h[0] + px * c - py * s, hd.h[1] + px * s + py * c]; }

// World position of a pose-space point.
function cbWorld(e, pt) { return [e.x + e.f * CB_K * pt[0], e.y + CB_K * pt[1]]; }

function cbPoseOf(e) {
  const tab = CB_P[e.stagger > 0 ? "stag" : e.am || "idle"] || CB_P.idle, fi = e.stagger > 0 ? 0 : e.af | 0;
  return tab[((fi % tab.length) + tab.length) % tab.length];
}

// Mouth tip of head i, in world coordinates.
function cerMouth(e, i) { const P = cbPts(cbPoseOf(e)); return cbWorld(e, cbHeadPt(P.heads[i], 18, 0.5)); }

// ===== Sprite =====
function cbHead(c, hd, pal, bone) {
  const T = (x, y) => cbHeadPt(hd, x, y), P = (...pts) => pts.flatMap(([x, y]) => T(x, y));
  const hinge = [3, 2.2], jc = Math.cos(hd.jo * 0.62), js = Math.sin(hd.jo * 0.62), J = (x, y) => T(hinge[0] + x * jc - y * js, hinge[1] + x * js + y * jc);
  const skin = bone ? CB_C.bone : pal.md, skinLt = bone ? CB_C.flHi : pal.lt, skinDk = bone ? CB_C.boneDk : pal.dk;
  // far ear and scruff
  pg(c, skinDk, ...P([-3, -4], [-4.8, -11.5], [0.6, -5]));
  pg(c, pal.sh, ...P([-6, -2], [-9, -4.5], [-5, 1], [-9, 3.5], [-4, 4]));
  // lower jaw and mouth
  pg(c, CB_C.mouth, ...T(3, 2), ...T(18, 0.8), ...J(15, 0.6), ...J(0, 1.2));
  pg(c, skinDk, ...J(0, 0), ...J(14.5, -0.4), ...J(15, 1.4), ...J(12, 3), ...J(0, 3.2));
  pg(c, CB_C.gum, ...J(1, 0), ...J(14, -0.4), ...J(13.5, 0.4), ...J(1, 0.8));
  for (const [x, l] of [[13.6, 2.6], [10, 1.6], [7, 1.4], [4.5, 1.2]]) pg(c, CB_C.fang, ...J(x - 0.6, 0), ...J(x + 0.6, 0), ...J(x, -l));
  // skull
  pg(c, skin, ...P([-3.5, -4.5], [3, -6.8], [8.5, -5.8], [17, -2.8], [19.6, -1.6], [19.2, 0.8], [12, 1.3], [3, 2.9], [-3.5, 3.2]));
  pg(c, skinLt, ...P([0, -5.6], [3, -6.8], [8.5, -5.8], [17, -2.8], [16, -1.8], [8, -4.3], [1, -4.2]));
  pg(c, skinDk, ...P([-3.5, 0.5], [3, 1.4], [12, 1.3], [3, 2.9], [-3.5, 3.2]));
  for (const [x, l] of [[16.4, 3.2], [12.5, 2], [9.5, 1.8], [6.5, 1.4]]) pg(c, CB_C.fang, ...P([x - 0.7, 0.9], [x + 0.7, 0.9], [x, 0.9 + l]));
  // snarl wrinkles, brow, nose, eye
  const ln2 = (a, b, w, col) => { const u = T(a[0], a[1]), v = T(b[0], b[1]); ln(c, u[0], u[1], v[0], v[1], w, col); };
  ln2([11, -3.4], [13, -2.2], 0.6, pal.sh); ln2([12.6, -3], [14.4, -1.8], 0.5, pal.sh);
  ln2([5, -5.4], [10.5, -3.6], 0.9, bone ? CB_C.boneDk : pal.vd);
  const ns = T(19.3, -1); rc(c, pal.vd, ns[0] - 0.8, ns[1] - 0.6, 1.6, 1.2);
  const ey = T(8.6, -3.4);
  if (bone) rc(c, CB_C.maw, ey[0] - 1.1, ey[1] - 0.8, 2.2, 1.8);
  else { rc(c, CB_C.eye, ey[0] - 0.9, ey[1] - 0.5, 1.9, 1.1); rc(c, "#ffffff", ey[0] + 0.3, ey[1] - 0.5, 0.6, 0.5); }
  // near ear
  pg(c, skin, ...P([-1, -5.4], [0.6, -13.5], [4.6, -6]));
  pg(c, skinDk, ...P([0.4, -6], [1, -11], [2.6, -6.2]));
}

function mkCer(ph, pose, fr) {
  const tab = CB_P[pose] || CB_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi];
  return cbSpr("CB" + ph + pose + fi, c => {
    const two = ph === 2, rot = two ? 0 : q.rot, dec = two ? q.dec : 0, P = cbPts(q), S = P.S, Hp = P.Hp, sY = P.sY, hY = P.hY;
    const jit = two ? (k => Math.sin(q.j * 7.3 + k * 2.9) * 0.6) : () => 0;   // Phase II twitches
    const pal = { vd: CB_C.vd, sh: CB_C.sh, dk: CB_C.dk, md: CB_C.md, lt: CB_C.lt, hi: CB_C.hi };
    // the body's skin: near-black (Phase I), pale rotted flesh (Phase II), or somewhere between (a rotting Phase I corpse)
    const body = two ? { sh: CB_C.flDk, dk: CB_C.flDk, md: CB_C.fl, lt: CB_C.flLt, hi: CB_C.flHi }
      : { sh: cbMix(CB_C.sh, "#2c2028", rot), dk: cbMix(CB_C.dk, CB_C.flDk, rot * 0.8), md: cbMix(CB_C.md, CB_C.fl, rot * 0.75), lt: cbMix(CB_C.lt, CB_C.flLt, rot * 0.7), hi: cbMix(CB_C.hi, CB_C.flHi, rot * 0.6) };
    if (dec) { body.md = CB_C.maw; body.lt = "#4a1822"; body.hi = "#5e2430"; body.dk = "#1e0408"; }

    // Phase I whip tail (Phase II tendrils are drawn live, see cerFx)
    if (!two) {
      let x = P.T0[0], y = P.T0[1], a = q.ta;
      const N = 15, pts = [[x, y]];
      for (let k = 1; k <= N; k++) { const t = k / N; a += (0.17 * q.tc) + Math.sin(q.tw + t * 4) * 0.06; x += Math.cos(a) * 3.4; y += Math.sin(a) * 3.4; pts.push([x, y]); }
      for (let k = 0; k < N; k++) { const w = 3.6 - k * 0.19; ln(c, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], w + 1, body.sh); }
      for (let k = 0; k < N; k++) { const w = 3.6 - k * 0.19; ln(c, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], w, body.md); }
      for (let k = 3; k < N; k += 3) { const [px, py] = pts[k], [qx, qy] = pts[k + 1], nx = -(qy - py), ny = qx - px; pg(c, body.lt, px, py, qx, qy, (px + qx) / 2 + nx * 0.9, (py + qy) / 2 + ny * 0.9); }
      const [tx, ty] = pts[N], [sx2, sy2] = pts[N - 1], ux = tx - sx2, uy = ty - sy2;
      pg(c, body.hi, tx - uy * 0.9, ty + ux * 0.9, tx + ux * 1.6, ty + uy * 1.6, tx + uy * 0.9, ty - ux * 0.9);   // the barbed tip
    }

    // legs: far pair darker, behind the body
    const leg = (L, front, far) => {
      const col = far ? body.dk : body.md, hi = far ? body.md : body.lt, w0 = front ? 6.5 : 8;
      ln(c, L.root[0], L.root[1], L.j[0], L.j[1], w0 + 1, body.sh); ln(c, L.j[0], L.j[1], L.w[0], L.w[1], 3.6, body.sh); ln(c, L.w[0], L.w[1], L.foot[0], L.foot[1] - 1, 3, body.sh);
      ln(c, L.root[0], L.root[1], L.j[0], L.j[1], w0, col); ln(c, L.j[0], L.j[1], L.w[0], L.w[1], two ? 2.2 : 2.8, col); ln(c, L.w[0], L.w[1], L.foot[0], L.foot[1] - 1, two ? 2 : 2.4, col);
      if (!far) ln(c, L.root[0] + 1, L.root[1], L.j[0] + 0.8, L.j[1] - 0.6, 1.2, hi);
      if (two || rot > 0.5) { rc(c, CB_C.boneDk, L.j[0] - 1, L.j[1] - 1, 2, 2); rc(c, CB_C.bone, L.j[0] - 0.6, L.j[1] - 0.8, 1.2, 1); }
      const fx = L.foot[0], fy = L.foot[1];
      pg(c, col, fx - 2.4, fy - 0.4, fx - 1.6, fy - 2.8, fx + 2.6, fy - 2.4, fx + 3.4, fy - 0.2);
      for (const k of [0, 1.2, 2.4]) ln(c, fx + k, fy - 0.6, fx + k + 1.3, fy + 0.2, 0.6, CB_C.fang);   // claws
    };
    leg(P.legs[3], 0, 1); leg(P.legs[1], 1, 1);

    // the far head and its neck sit behind the body
    const neck = (hd, w, col, colLt) => {
      ln(c, P.NB[0], P.NB[1], hd.h[0], hd.h[1], w + 1.2, CB_C.sh);
      ln(c, P.NB[0], P.NB[1], hd.h[0], hd.h[1], w, col);
      const mx = (P.NB[0] + hd.h[0]) / 2, my = (P.NB[1] + hd.h[1]) / 2, a = Math.atan2(hd.h[1] - P.NB[1], hd.h[0] - P.NB[0]), nx = Math.sin(a), ny = -Math.cos(a);
      ln(c, P.NB[0] + nx * 2, P.NB[1] + ny * 2, hd.h[0] + nx * 1.5, hd.h[1] + ny * 1.5, 1.2, colLt);
      for (let k = 0; k < 3; k++) { const t = 0.25 + k * 0.25, bx = P.NB[0] + (hd.h[0] - P.NB[0]) * t + nx * w * 0.45, by = P.NB[1] + (hd.h[1] - P.NB[1]) * t + ny * w * 0.45; pg(c, col, bx - 1.4, by, bx + 1.4, by, bx - 1 + nx * 3, by + ny * 3); }   // bristling fur
      return [mx, my];
    };
    const heads = P.heads.map((h, i) => ({ ...h, h: [h.h[0] + jit(i), h.h[1] + jit(i + 3)] }));
    neck(heads[0], 8, CB_C.dk, CB_C.md); cbHead(c, heads[0], { ...pal, md: CB_C.dk, lt: CB_C.md, dk: CB_C.sh }, dec > 0);

    // torso: deep chest, wasp waist, heavy haunch
    const rumpTop = [Hp[0] - 9, hY - 5], back = [(Hp[0] + S[0]) / 2, (hY + sY) / 2 - 7], withers = [S[0] - 3, sY - 11], neckTop = [S[0] + 9, sY - 13];
    const chest = [S[0] + 12, sY + 3], brisket = [S[0] + 6, sY + 17], belly = [S[0] - 8, sY + 15], tuck = [Hp[0] + 12, hY + 7], flank = [Hp[0] + 3, hY + 11], butt = [Hp[0] - 11, hY + 4];
    pg(c, body.md, ...rumpTop, ...back, ...withers, ...neckTop, ...chest, ...brisket, ...belly, ...tuck, ...flank, ...butt);
    pg(c, body.lt, ...rumpTop, ...back, ...withers, ...neckTop, neckTop[0] - 1, neckTop[1] + 4, withers[0], withers[1] + 4, back[0], back[1] + 4, rumpTop[0] + 1, rumpTop[1] + 4);
    pg(c, body.sh, ...brisket, ...belly, ...tuck, tuck[0] - 1, tuck[1] - 3, belly[0], belly[1] - 4, brisket[0] - 1, brisket[1] - 4);
    // shoulder and haunch muscles
    c.fillStyle = body.lt; c.beginPath(); c.ellipse(S[0] - 1, sY + 3, 7, 10, 0.3, 0, 7); c.fill();
    c.fillStyle = body.md; c.beginPath(); c.ellipse(S[0] - 0.5, sY + 4, 6, 9, 0.3, 0, 7); c.fill();
    c.fillStyle = body.lt; c.beginPath(); c.ellipse(Hp[0] - 1, hY + 1, 10, 9.5, -0.2, 0, 7); c.fill();
    c.fillStyle = body.md; c.beginPath(); c.ellipse(Hp[0], hY + 2, 9, 8.5, -0.2, 0, 7); c.fill();
    ln(c, Hp[0] - 6, hY + 4, Hp[0] + 3, hY + 8, 0.8, body.sh);

    // the rot: ribs show through, the spine pushes out, mouths open along the flank
    const ribs = two || rot > 0.3, mouths = two || rot > 0.62;
    if (dec) {
      for (let k = 0; k < 7; k++) { const x = S[0] - 2 - k * 4.6, y0 = back[1] + 2 + Math.abs(k - 3) * 0.3; ln(c, x, y0, x - 2, sY + 11 - k * 0.3, 1.6, CB_C.bone); }
      ln(c, rumpTop[0], rumpTop[1] + 1, withers[0], withers[1] + 1, 2.2, CB_C.bone);
    } else if (ribs) {
      const k0 = two ? 1 : Math.min(1, (rot - 0.3) / 0.3);
      for (let k = 0; k < 6; k++) {
        const x = S[0] - 4 - k * 4.8, top = back[1] + 3, bot = Math.min(belly[1], tuck[1]) - 2 + k * 0.4;
        ln(c, x, top, x - 2, bot, 1.1, body.sh);
        if (k0 > 0.5) ln(c, x + 0.9, top + 0.5, x - 1.1, bot - 1, 0.6, two ? CB_C.flHi : body.hi);
      }
      for (let k = 0; k < 7; k++) { const t = k / 6, x = rumpTop[0] + (withers[0] - rumpTop[0]) * t, y = rumpTop[1] + (withers[1] - rumpTop[1]) * t - Math.sin(t * 3.14) * 3; rc(c, CB_C.bone, x - 0.8, y - 1.6, 1.6, 1.4); }
    }
    if (mouths && !dec) {
      const maw = (x, y, rx, ry, open) => {
        c.fillStyle = body.dk; c.beginPath(); c.ellipse(x, y, rx + 1, ry + 1, 0, 0, 7); c.fill();
        c.fillStyle = CB_C.maw; c.beginPath(); c.ellipse(x, y, rx, ry * open, 0, 0, 7); c.fill();
        for (let k = -1; k <= 1; k++) { pg(c, CB_C.fang, x + k * rx * 0.55 - 0.5, y - ry * open, x + k * rx * 0.55 + 0.5, y - ry * open, x + k * rx * 0.55, y - ry * open + 1.6); pg(c, CB_C.fang, x + k * rx * 0.55 - 0.5, y + ry * open, x + k * rx * 0.55 + 0.5, y + ry * open, x + k * rx * 0.55, y + ry * open - 1.6); }
      };
      const op = two ? 0.75 + 0.25 * Math.sin(q.j * 1.7) : Math.min(1, (rot - 0.62) / 0.3);
      maw(Hp[0] + 9, hY + 3, 3.4, 4.6, op); maw(S[0] - 9, sY + 7, 2.8, 3.6, op * 0.9); maw(Hp[0] - 3, hY - 1, 2.2, 2.8, op * 0.8);
      if (two) for (const [x, y, l] of [[S[0] - 3, sY + 13, 4], [Hp[0] + 11, hY + 9, 3], [S[0] + 8, sY + 12, 5]]) ln(c, x, y, x + 0.3, y + l, 0.8, CB_C.acidDk);   // drips from the belly
    }

    // the near legs
    leg(P.legs[2], 0, 0);
    // iron chain collar with hanging rings (Phase I only)
    const collar = () => {
      c.lineWidth = 0.9;
      for (let k = 0; k <= 9; k++) {
        const t = k / 9, x = P.NB[0] - 4 + 11 * t + Math.sin(t * 3.14) * 4, y = P.NB[1] - 9 + 22 * t;
        c.strokeStyle = k & 1 ? CB_C.ch : CB_C.chHi; c.beginPath();
        if (k & 1) c.ellipse(x, y, 1.1, 2, 0.5, 0, 7); else c.ellipse(x, y, 2.1, 1.2, 0.5, 0, 7);
        c.stroke();
      }
      for (const [x, y, l] of [[P.NB[0] + 4, P.NB[1] + 8, 3], [P.NB[0] + 7, P.NB[1] + 11, 4], [P.NB[0] + 1, P.NB[1] + 5, 2.5]]) {
        ln(c, x, y, x, y + l, 0.7, CB_C.chDk);
        c.strokeStyle = CB_C.chHi; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y + l + 2, 1.9, 0, 7); c.stroke();
      }
    };
    neck(heads[1], 9, dec ? body.md : CB_C.md, CB_C.lt); cbHead(c, heads[1], pal, dec > 0);
    leg(P.legs[0], 1, 0);
    if (!two && rot < 1) collar();
    neck(heads[2], 9.5, dec ? body.md : CB_C.md, CB_C.lt); cbHead(c, heads[2], { ...pal, md: CB_C.lt, lt: CB_C.hi }, dec > 0);
    if (two && !dec) for (const i of [1, 2]) { const m = cbHeadPt(heads[i], 15, 3.2); ln(c, m[0], m[1], m[0] + 0.2, m[1] + 3.5, 0.7, CB_C.acidDk); }   // drool
  });
}

// The bone pile Phase II leaves behind: three skulls, a rib cage, the spine and scattered legs.
function mkCerBones() {
  return cbSpr("CBbones", c => {
    const B = CB_C.bone, D = CB_C.boneDk;
    ln(c, -44, -4, 18, -5, 2.4, D); ln(c, -44, -4.6, 18, -5.6, 1.4, B);
    for (let k = 0; k < 9; k++) rc(c, B, -42 + k * 7, -7.5, 2.2, 3.4);
    for (let k = 0; k < 7; k++) {
      const x = -24 + k * 5.4, h = 15 - Math.abs(k - 3) * 1.4;
      c.strokeStyle = D; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, -5); c.quadraticCurveTo(x + 2, -5 - h, x + 7, -5 - h * 0.45); c.stroke();
      c.strokeStyle = B; c.lineWidth = 1; c.beginPath(); c.moveTo(x, -5.4); c.quadraticCurveTo(x + 2, -5.4 - h, x + 7, -5.4 - h * 0.45); c.stroke();
    }
    pg(c, D, -52, -3, -46, -12, -38, -10, -36, -2); pg(c, B, -51, -3.5, -46, -11, -39, -9.5, -37.5, -3);   // pelvis
    for (const [x0, y0, x1, y1] of [[-60, -2, -42, -1], [-34, -1.5, -18, -0.5], [-12, -1, 4, -2.5], [6, -1, 22, -0.5], [-58, -6, -48, -1]]) {
      ln(c, x0, y0, x1, y1, 2, D); ln(c, x0, y0 - 0.3, x1, y1 - 0.3, 1.1, B);
      rc(c, B, x0 - 1.4, y0 - 1.4, 2.8, 2.6); rc(c, B, x1 - 1.4, y1 - 1.4, 2.8, 2.6);
    }
    const skull = (x, y, a, s) => cbHead(c, { h: [x, y], ha: a, jo: s, s: 1.2 }, { vd: CB_C.maw, sh: D, dk: D, md: B, lt: CB_C.flHi, hi: B }, 1);
    skull(22, -7, -0.05, 0.5); skull(44, -6, 0.15, 0.15); skull(34, -15, -0.55, 0.8);
  });
}

// ===== AI =====
// Table-driven like Minos. Phase I moves:
//   bite   Attack 1: crouch and lunge; a bite deals damage and 4 s of poison. Dodge or parry (a parry staggers him).
//   leap   Attack 2: he leaps, tracks Dante, and slams down where the marker locks. Dodge only.
//   spit   Attack 3: all three heads spit acid in a spread. Dodge only: it cannot be parried or reflected.
//   howl   He rears and howls, and aggressive imps answer (2, or 3 once enraged, at most 4 alive).
// Phase II moves:
//   tail   Attack 1: a tendril-tail strikes, bites, and drags Dante to the heads, which bite again. Dodge or parry the strike (a parry staggers him).
//   vomit  Attack 2: acid vomited across the floor; the pools burn Dante while he stands in them and vanish after 10 s.
//   devour Attack 3: he lunges to swallow Dante whole. Dodge only. Caught, Dante must mash attack or die.
//   feed   He eats the flesh floor and heals 20% of his max health. Any hit interrupts it (at most twice per fight).
const cerClamp = x => Math.max(60, Math.min(LW - 60, x));
const cerDm = (e, m) => e.dm * m;

function cerInit(e, ph) {
  Object.assign(e, { cer: ph, form: ph, w: 110, h: 88, mv: 0, cmb: [], cn: 0, rec: 40, am: "idle", af: 0, apT: 0, lc: -1, chain: 0, whiff: 0,
    hCd: 420, fCd: 300, dCd: 240, feasts: 0, feed: 0, fd: 0, tn: 0, cfx: null, tl: null, ltx: 0, ent: ph, et: 0, ghost: 1 });
  if (ph === 1) {   // Phase I leaps in from off-screen ahead of Dante
    e.f = -1; e.ex0 = LW + 70; e.etx = Math.min(LW - 80, p.x + 200); e.x = e.ex0; e.y = G - 130;
  } else {          // Phase II bursts in from behind Dante
    let side = -(p.f || 1), x0 = p.x + side * 290;
    if (x0 < 20 || x0 > LW - 20) { side = -side; x0 = p.x + side * 290; }
    e.ex0 = Math.max(-40, Math.min(LW + 40, x0)); e.etx = cerClamp(p.x + side * 150); e.f = -side; e.x = e.ex0; e.y = G;
  }
}

// Phase I entrance: he leaps in, lands near Dante, then all three heads roar. Phase II: he bounds in from behind and roars.
// No damage either way; the fight starts after the roar.
function cerEntrance(e) {
  const t = ++e.et, AIR = e.cer === 1 ? 46 : 42, LAND = AIR + 12, END = LAND + 76;
  if (t <= AIR) {
    const u = t / AIR;
    e.x = e.ex0 + (e.etx - e.ex0) * u;
    if (e.cer === 1) { e.y = G - 130 * (1 - u) * (1 - u) - Math.sin(u * 3.14) * 40; e.am = "leap"; e.af = u < 0.55 ? 1 : 2; }
    else { e.y = G - Math.abs(Math.sin(u * 9.4)) * 10; e.am = "run"; e.af = (t / 4 | 0) % 6; if (t % 7 === 0) burst(e.x - e.f * 30, G - 3, 4, "#42131a"); }
    if (t === AIR) {
      e.y = G; SFX.land(); sh = Math.max(sh, e.cer === 1 ? 16 : 10); hitstop = Math.max(hitstop, 3);
      burst(e.x - 30, G - 4, 14, "#5a4a3a"); burst(e.x + 30, G - 4, 14, "#5a4a3a"); burst(e.x, G - 6, 8, CB_C.acid);
    }
    return;
  }
  e.y = G;
  if (t <= LAND) { e.am = e.cer === 1 ? "leap" : "bite"; e.af = e.cer === 1 ? 3 : 0; return; }
  if (t === LAND + 1) {
    SFX.roar(); sh = Math.max(sh, 12);
    say(e.cer === 1 ? "Cerberus lands before you — three throats roar!" : "Cerberus bursts from the mire behind you!");
    e.cfx = { kind: "roar", t: 60, tot: 60 };
  }
  e.am = "roar"; e.af = (t / 5 | 0) % 2;
  if (t % 10 === 0) sh = Math.max(sh, 5);
  if (t >= END) { e.ent = 0; e.ghost = 0; e.rec = 30; e.am = "idle"; }
}

// A parried attack breaks whatever he was doing and staggers him.
function cerInterrupt(e, d) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 60; e.tl = null;
  if (p.grab && p.grab.e === e) p.grab = null;
  staggerBoss(e, d);
  say("Parried! Cerberus staggers!");
}

// One strike in front of him. np = cannot be parried. Returns 1 if Dante was hurt, -1 if it was parried.
function cerStrike(e, near, far, mult, np, kb) {
  const fwd = (p.x - e.x) * e.f;
  if (p.hp <= 0 || fwd < near || fwd > far || Math.abs(p.y - e.y) > 46) return 0;
  const parried = !np && p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(cerDm(e, mult), e.f, np ? { np: 1, kb, inv: 14 } : { kb });
  if (parried) { cerInterrupt(e, cerDm(e, mult)); return -1; }
  return p.hp < hp0 ? 1 : 0;
}

// Phase I, attack 1: the bite. A hit poisons Dante for 4 seconds.
function cerBite(e) {
  const m = cerMouth(e, 1);
  SFX.hit(1, 0); burst(m[0], m[1], 6, CB_C.fang);
  if (cerStrike(e, -24, 98, 1.0, 0, 1.1) === 1) cerPoison(e);
}

function cerPoison(e) {
  if (!(p.psn > 0)) say("Cerberus’s bite poisons you!");
  p.psn = CB_PSN; p.psnD = Math.max(1, Math.round(cerDm(e, 0.09)));
  burst(p.x, p.y - 22, 10, CB_C.acid);
}

// Ticked from stepP: poison bites every half second.
function cerStatusTick() {
  if (!(p.psn > 0)) return;
  p.psn--;
  if (p.psn % 30 === 0 && p.hp > 0) {
    const d = p.psnD || 2;
    if (p.hp - d <= 0) { p.inv = 0; p.parry = 0; hurt(d, 0, { np: 1, kb: 0, inv: 0 }); }
    else { p.hp -= d; fx.push({ x: p.x + (R() - 0.5) * 8, y: p.y - 40, vx: 0, vy: -0.7, l: 26, c: CB_C.acidLt, t: "-" + d }); }
    burst(p.x, p.y - 18, 3, CB_C.acid);
  }
}

// Phase I, attack 2: the leap. A marker tracks Dante, locks as he starts to fall, and he lands on it.
function cerLaunch(e) {
  e.vy = -9; e.y = G - 1; e.ltx = cerClamp(p.x);
  SFX.jump(); sh = Math.max(sh, 6); burst(e.x, G - 4, 12, "#5a4a3a");
}

function cerAir(e) {
  if (e.vy < 1.5) e.ltx = cerClamp(e.ltx + Math.max(-4, Math.min(4, p.x - e.ltx)));   // tracking, then locked
  e.x = cerClamp(e.x + Math.max(-5.5, Math.min(5.5, e.ltx - e.x)));
  e.vy += 0.42; e.y += e.vy;
  e.am = "leap"; e.af = e.vy < 0 ? 1 : 2;
  if (e.y >= G) { e.y = G; e.vy = 0; e.mi = 3; e.mt = 0; cerLand(e); }
}

function cerLand(e) {
  SFX.land(); sh = Math.max(sh, 15); hitstop = Math.max(hitstop, 3);
  burst(e.x - 26, G - 4, 12, "#5a4a3a"); burst(e.x + 26, G - 4, 12, "#5a4a3a");
  e.cfx = { kind: "slam", x: e.x, t: 22, tot: 22 };
  if (Math.abs(p.x - e.x) < 84 && p.y > G - 34 && p.hp > 0) hurt(cerDm(e, 1.3), Math.sign(p.x - e.x) || e.f, { np: 1, kb: 1.6, inv: 20 });
}

// Phase I, attack 3: each head spits a glob of acid; enraged, a second glob each.
function cerSpit(e) {
  SFX.cast("venom");
  const n = e.rg ? 2 : 1;
  for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) {
    const m = cerMouth(e, i), tx = p.x + (i - 1) * 42 + k * e.f * 34, T = 32 + i * 4 + k * 6, g = 0.22;
    pj.push({ x: m[0], y: m[1], vx: (tx - m[0]) / T, vy: (G - 10 - m[1]) / T - 0.5 * g * T, cg: g, dm: cerDm(e, 0.55), l: 200, rw: 8, np: 1, pk: "cacid" });
    burst(m[0], m[1], 4, CB_C.acid);
  }
}

function cerAcidLand(o) { burst(o.x, G - 3, 7, CB_C.acid); burst(o.x, G - 4, 3, CB_C.acidLt); }

// Howl: imps answer from portals around him.
function cerKids() { return en.filter(o => o.minion === "cerberus" && !o.dead).length + portals.filter(pt => pt.mn === "cerberus").length; }

function cerHowl(e) {
  const c = Math.max(0, Math.min(e.rg ? 3 : 2, CB_KIDMAX - cerKids()));
  SFX.roar(); sh = Math.max(sh, 10);
  e.cfx = { kind: "howl", t: 60, tot: 60 };
  for (let k = 0; k < c; k++) {
    const side = k % 2 ? 1 : -1;
    portals.push({ x: cerClamp(e.x + side * (110 + (k >> 1) * 60)), t: 40, ty: "imp", vi: 2, mn: "cerberus" });
  }
  say(c ? "Cerberus howls — the imps of the mire answer!" : "Cerberus howls!");
}

// Called by the portal code when one of his imps arrives: they come in fast and angry.
function cerImp(e) { e.sp *= 1.3; e.cd = 8; e.hot = 1; e.dm *= 1.1; }

// Phase II, attack 1: the tendril strike. On a hit the tendril bites and drags Dante to the heads.
function cerTail(e) {
  const fwd = (p.x - e.x) * e.f;
  e.tl = { x: e.x + e.f * Math.max(60, Math.min(200, fwd)), y: G - 18 };
  SFX.cast("venom");
  if (p.hp <= 0 || p.grab || fwd < 30 || fwd > 205 || Math.abs(p.y - e.y) > 50) { e.whiff = 1; e.mi = 4; e.mt = 0; return; }
  const r = cerStrike(e, 30, 205, 0.55, 0, 0);
  if (r === 1 && p.hp > 0) {
    p.grab = { e, cer: 1, drag: 1, t: 0, prog: 0, max: 99, gain: 0, decay: 0, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
    sh = Math.max(sh, 8); hitstop = Math.max(hitstop, 3); burst(p.x, p.y - 20, 10, CB_C.fl);
    say("A tendril bites and drags you in!");
  } else if (r === 0) { e.whiff = 1; e.mi = 4; e.mt = 0; }
}

// The dragged Dante reaches the heads: they bite and throw him clear.
function cerChomp(e) {
  if (!(p.grab && p.grab.e === e && p.grab.drag)) return;
  p.grab = null; p.inv = 0; p.parry = 0;
  SFX.hit(1, 1); sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 4);
  hurt(cerDm(e, 1.0), e.f, { np: 1, kb: 1.5 });
  burst(p.x, p.y - 22, 14, "#a11");
}

// Phase II, attack 2: acid poured across the floor in front of him, one pool at a time.
function cerVomitTick(e) {
  if (e.mt % 8 !== 0) return;
  const k = e.mt / 8 | 0, x = cerClamp(e.x + e.f * (64 + k * 24));
  if (k > 4) return;
  hazards.push({ type: "cacid", x, w: 30 + (k & 1) * 6, t: 0, life: CB_POOL });
  burst(x, G - 4, 6, CB_C.acid); SFX.land();
}

// Hazard hook: an acid pool burns Dante every half second while he stands in it, then dries up.
function cerPool(hz) {
  hz.life--;
  if (hz.life > 20 && Math.abs(p.x - hz.x) < hz.w * 0.5 && p.y >= G - 4 && hz.t % 30 === 0 && p.hp > 0) {
    const lead = en.find(o => o.cer), d = lead ? cerDm(lead, 0.2) : 4 + ci;
    hurt(d, 0, { np: 1, kb: 0, inv: 18 });
    burst(p.x, G - 6, 4, CB_C.acid);
  }
}

// Phase II, attack 3: the lunge ends with Dante in the middle jaws. Only a dodge avoids it (roll, jump or distance); a parry does not help.
function cerDevour(e) {
  const fwd = (p.x - e.x) * e.f;
  if (fwd > -16 && fwd < 112 && Math.abs(p.y - e.y) < 40 && p.inv <= 0 && p.hp > 0 && !p.grab) {
    p.grab = { e, cer: 1, dev: 1, t: 0, prog: 0, max: 200, gain: 11 * (DIFFS[diff].grabEase || 1), decay: 0.5, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
    SFX.hurt(); SFX.roar(); sh = Math.max(sh, 10); hitstop = Math.max(hitstop, 4);
    burst(p.x, p.y - 22, 14, "#a11");
    say("Cerberus swallows you! Mash " + (SET.keys.atk || "KeyJ").replace(/^Key|^Digit/, "") + " to escape!");
    e.dCd = e.rg ? 420 : 540;
  } else { e.whiff = 1; e.mi = 4; e.mt = 0; e.dCd = 240; }
}

// Called every frame while Dante is held (dragged by a tendril, or in the jaws).
function stepCerGrab(g, e) {
  if (g.drag) {
    if (e.mv !== "tail") { p.grab = null; return 0; }
    p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
    const m = cerMouth(e, 1), tx = m[0] + e.f * 6, d = tx - p.x;
    p.x += Math.sign(d) * Math.min(Math.abs(d), 5.2); p.y = G; p.f = -e.f;
    e.tl = { x: p.x, y: p.y - 18 };
    if (Math.abs(tx - p.x) < 2 && e.mi === 2) { e.mi = 3; e.mt = 0; cerChomp(e); return 0; }
    return 1;
  }
  // devoured: held in the middle jaws, mash attack to get out
  if (e.mv !== "devour") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  const m = cerMouth(e, 2);
  p.x = Math.max(8, Math.min(LW - 8, m[0] - e.f * 4)); p.y = Math.min(G, m[1] + 20); p.f = -e.f;
  if (g.t % 20 === 0) { sh = Math.max(sh, 3); burst(p.x, p.y - 14, 3, "#a11"); }
  if (g.pop > 0) g.pop--;
  if (prAct("atk")) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, CB_C.acidLt); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.prog >= 100) {
    p.grab = null; p.inv = 70; p.vx = e.f * 4.5; p.vy = -4.5; p.hs = 8; p.y = Math.min(G, p.y);
    e.mv = 0; e.cmb = []; e.cn = 0; e.rec = 80; e.wu = 0; // not a parry: he recoils but is not staggered
    say("You tear your way out of the jaws!");
    SFX.parry(); sh = Math.max(sh, 8); hitstop = Math.max(hitstop, 5);
    burst(p.x, p.y - 20, 18, CB_C.acid);
    return 0;
  }
  if (g.t >= g.max) { cerEat(e); return 0; }
  return 1;
}

// He failed to escape: Cerberus swallows him.
function cerEat(e) {
  p.grab = null; p.inv = 0;
  burst(p.x, p.y - 24, 30, "#a11");
  say("Devoured. The hound of Gluttony is fed.");
  SFX.hurt(); SFX.roar();
  hitless = 0; streak = 0;
  p.hp = 0; STATS.deaths++; saveMeta(); deadT = 0; st = "dead";
}

// Healing: the heads tear at the flesh floor. Any hit stops it (hit() clears e.feed); otherwise he heals 20% at the end.
function cerFeedStart(e) {
  e.feed = 999; e.fd = 1; e.feasts = (e.feasts || 0) + 1;
  say("Cerberus is feeding — strike to interrupt!");
  SFX.telegraph();
}

function cerFeedTick(e, i) {
  if (!e.fd) return;
  if (!(e.feed > 0)) {   // interrupted
    e.fd = 0; e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 50; e.fCd = 480;
    burst(e.x + e.f * 50, G - 10, 10, "#a83a48");
    return;
  }
  if (i === 1) {
    e.af = (e.mt / 9 | 0) % 2 + 1;
    if (e.mt % 9 === 0) { burst(e.x + e.f * (40 + R() * 30), G - 4, 4, "#a83a48"); if (e.mt % 18 === 0) SFX.hit(0, 0); }
  }
}

function cerFeedDone(e) {
  e.feed = 0; e.fd = 0; e.fCd = 600;
  e.hp = Math.min(e.mh, e.hp + Math.round(e.mh * CB_HEAL));
  say("Cerberus devours the flesh and regenerates!");
  SFX.heal(); burst(e.x, G - 8, 20, "#a83a48"); burst(e.x, e.y - 50, 12, "#7de07d");
  fx.push({ x: e.x, y: e.y - e.h - 10, vx: 0, vy: -0.7, l: 50, c: "#7de07d", t: "+" + Math.round(e.mh * CB_HEAL) });
}

// p: pose; fr: frame durations; hit: first strike frame (earlier frames show the "!" marker unless warn lists the frames that do);
// mv: forward px/frame; hold: frame held while Dante is held; air: frame that lasts until he lands; tick: per-frame callback; gap: preferred start distance.
const CER_M = {
  // Phase I
  bite: { p: "bite", fr: [28, 8, 9, 10, 24], hit: 2, gap: 128, mv: [0, 0, 6.2, 0.6, 0], ev: { 3: e => cerBite(e) } },
  leap: { p: "leap", fr: [32, 1, 1, 12, 26], hit: 3, warn: [0, 1, 2], air: 1, lock: 1, ev: { 1: e => cerLaunch(e) } },
  spit: { p: "spit", fr: [32, 6, 14, 24], hit: 1, gap: 250, ev: { 1: e => cerSpit(e) } },
  howl: { p: "howl", fr: [28, 18, 52, 22], hit: 0, warn: [0], cy: { 2: 2 }, sq: [["howl", 0], ["howl", 1], ["howl", 1], ["howl", 3]],
    ev: { 0: e => SFX.telegraph(), 1: e => cerHowl(e) }, tick: (e, i) => { if (i === 2 && e.mt % 12 === 0) sh = Math.max(sh, 4); } },
  // Phase II
  tail: { p: "tail", fr: [30, 8, 1, 12, 26], hit: 1, hold: 2, lock: 1, gap: 190, ev: { 0: e => { e.tl = null; }, 1: e => cerTail(e), 4: e => { e.tl = null; } } },
  vomit: { p: "vomit", fr: [24, 14, 44, 24], hit: 2, gap: 120, tick: (e, i) => { if (i === 2) cerVomitTick(e); if (i === 1 && e.mt % 6 === 0) sh = Math.max(sh, 2); } },
  devour: { p: "devour", fr: [40, 8, 1, 30, 26], hit: 1, hold: 2, lock: 1, gap: 150, mv: [0, 7, 0, 0, 0], sq: [["devour", 0], ["devour", 1], ["devour", 2], ["devour", 3], ["devour", 4]],
    ev: { 2: e => cerDevour(e) }, tick: (e, i) => { if (i === 2) e.af = 2 + ((e.mt / 8 | 0) & 1); } },
  feed: { p: "feed", fr: [26, 120, 20], hit: 0, warn: [0, 1], ev: { 0: e => cerFeedStart(e), 2: e => cerFeedDone(e) }, tick: (e, i) => cerFeedTick(e, i) }
};

const CER_C1 = [["bite"], ["leap"], ["spit"], ["bite", "bite"], ["spit", "bite"], ["leap", "bite"]];
const CER_CR1 = [["bite", "leap"], ["spit", "spit"], ["bite", "spit", "bite"]]; // added once enraged (< 40% health)
const CER_C2 = [["tail"], ["vomit"], ["devour"], ["tail", "devour"], ["vomit", "tail"]];
const CER_CR2 = [["tail", "tail"], ["vomit", "devour"], ["devour", "tail"]];
const CER_FAR = new Set(["spit", "leap", "tail"]);

function cerPick(e, ad) {
  if (e.cer === 1 && e.hCd <= 0 && cerKids() < CB_KIDMAX) { e.hCd = e.rg ? 720 : 960; return ["howl"]; }
  if (e.cer === 2 && e.fCd <= 0 && (e.feasts || 0) < 2 && e.hp < e.mh * 0.82) return ["feed"];
  const all = e.cer === 1 ? (e.rg ? [...CER_C1, ...CER_CR1] : CER_C1) : (e.rg ? [...CER_C2, ...CER_CR2] : CER_C2);
  let pool = all.map((c, i) => i).filter(i => i !== e.lc && !(e.dCd > 0 && all[i].includes("devour")));
  if (!pool.length) pool = [0];
  if (ad > 230) { const far = pool.filter(i => CER_FAR.has(all[i][0])); if (far.length) pool = far; }
  e.lc = pool[(R() * pool.length) | 0];
  return [...all[e.lc]];
}

function cerBegin(e, name) {
  const M = CER_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.whiff = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit && name !== "feed") SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function cerEnd(e) {
  e.mv = 0; e.wu = 0; e.tl = null;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round(60 * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 30 : 0); }
}

function cerMove(e, dx, ch) {
  const M = CER_M[e.mv], i = e.mi, hit = M.hit || 0;
  const dur = M.hold === i ? ((p.grab && p.grab.e === e) ? 1e9 : 0) : M.air === i ? 1e9 : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.75 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq ? M.sq[i] : [M.p, i];
  e.am = sq[0]; e.af = sq[1];
  if (M.cy && M.cy[i]) e.af = sq[1] + (e.mt / 6 | 0) % M.cy[i];
  e.wu = (M.warn ? M.warn.includes(i) : i < hit) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = cerClamp(e.x + e.f * v * ch);
  if (M.air === i) { cerAir(e); if (e.mi !== i) return; }
  if (M.tick) M.tick(e, i);
  if (!e.mv || e.mi !== i) return;   // the tick ended or advanced the move
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) cerEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

function stepCer(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rg ? 0.85 : 1;
  if (e.cfx && e.cfx.t > 0) e.cfx.t--;
  if (e.ent) { cerEntrance(e); return; }
  if (e.feed > 0 && e.mv === "feed") e.feed = Math.max(1, e.feed - 1);
  if (e.mv) { cerMove(e, dx, ch); return; }

  if (e.hCd > 0) e.hCd--;
  if (e.fCd > 0) e.fCd--;
  if (e.dCd > 0) e.dCd--;
  e.wu = 0;
  const want = Math.sign(dx) || 1;
  if (e.tn > 0) { e.tn--; e.am = "turn"; e.af = e.tn > 5 ? 0 : 1; if (e.tn === 6) e.f = want; return; }
  if (want !== e.f && ad > 20) { e.tn = 12; e.am = "turn"; e.af = 0; return; }
  const walkSp = e.sp * 1.15 * ch, runSp = e.sp * 2.4 * ch;
  if (e.rec > 0) {
    e.rec--;
    if (ad > 150) { e.x = cerClamp(e.x + e.f * walkSp * 0.7); e.am = "walk"; e.af = (e.bt / 8 | 0) % 6; }
    else { e.am = "idle"; e.af = (e.bt / (e.cer === 2 ? 7 : 11) | 0) % 6; }
    return;
  }
  if (!e.cmb.length) { e.cmb = cerPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = CER_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 160) {
    const run = ad > 270;
    e.x = cerClamp(e.x + e.f * (run ? runSp : walkSp)); e.am = run ? "run" : "walk"; e.af = (e.bt / (run ? 4 : 7) | 0) % 6;
    if (run && e.bt % 8 === 0) { burst(e.x - e.f * 30, G - 3, 2, "#3a2a22"); if (e.bt % 16 === 0) sh = Math.max(sh, 2); }
    return;
  }
  e.apT = 0; e.cmb.shift();
  cerBegin(e, nm);
  cerMove(e, dx, ch);
}

// A staggered Cerberus drops what he was doing (called from cancelBossMove).
function cerCancel(e) {
  if (e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 30; }
  e.tl = null; e.fd = 0; e.feed = 0;
  if (e.y < G) { e.y = G; e.vy = 0; }
  if (p.grab && p.grab.e === e) p.grab = null;
}

// ===== Trial 10: the mire first, then the hound =====
// Gluttony 10 opens as a normal trial: a long arena of the circle's damned. When Dante crosses the middle of the arena, Cerberus arrives from behind.
function cerStage(hp) {
  LW = 1120;
  cerPend = { x: LW / 2, hp };
  const c = 7;
  for (let k = 0; k < c; k++) {
    const r = R(), ty = r < 0.5 ? "imp" : r < 0.8 ? "brute" : "wraith";
    sp(ty, 230 + k * (cerPend.x - 300) / c + R() * 30, -1, 0);
  }
  say("The flesh-mire reeks of the hound. Press on…");
}

// Ticked every step: the Phase II arrival, and the corpses.
function cerTick() {
  if (cerPend && st === "play" && p.x >= cerPend.x && p.hp > 0) {
    const hp = cerPend.hp; cerPend = null;
    const e = spawnBoss(5, p.x, hp);
    say(BQ[5][0]);
    return e;
  }
  stepCerDead();
  return null;
}

// ===== Deaths =====
// Phase I collapses and slowly rots toward the Phase II look; Phase II rots all the way down to bones. Both stay on the floor.
const CB_ROT0 = 60, CB_ROT1 = 330, CB_DEC0 = 40, CB_DEC1 = 300;

function cerDeath(e) {
  for (const o of en) if (o.minion === "cerberus" && !o.dead) { o.dead = 1; burst(o.x, o.y - 20, 10, CB_C.acid); }
  portals = portals.filter(pt => pt.mn !== "cerberus");
  pj = pj.filter(o => o.pk !== "cacid");
  if (p.grab && p.grab.e === e) p.grab = null;
  cerDead.push({ ph: e.cer, x: e.x, f: e.f, t: 0, done: 0, chunks: [] });
  e.y = G;
  SFX.roar(); sh = Math.max(sh, 12);
}

function stepCerDead() {
  for (const z of cerDead) {
    z.t++;
    const end = z.ph === 1 ? CB_ROT1 : CB_DEC1;
    if (z.t === 14) { SFX.land(); sh = Math.max(sh, 8); burst(z.x, G - 4, 16, "#5a4a3a"); }
    if (z.t > 20 && z.t < end) {
      if (z.ph === 1 && z.t % 14 === 0) burst(z.x + (R() - 0.5) * 80, G - 6 - R() * 20, 2, z.t % 28 ? CB_C.acid : "#3a2a30");
      if (z.ph === 2 && z.t > CB_DEC0 && z.t % 6 === 0) {   // flesh sloughs off in chunks
        z.chunks.push({ x: z.x + z.f * (R() - 0.5) * 100, y: G - 14 - R() * 26, vx: (R() - 0.5) * 1.2, vy: -R() * 1.5, s: 1.5 + R() * 2.5, c: R() < 0.5 ? CB_C.fl : CB_C.flDk });
        if (z.t % 18 === 0) burst(z.x + (R() - 0.5) * 80, G - 4, 3, CB_C.acidDk);
      }
    }
    for (const h of z.chunks) { if (h.y < G - 1) { h.vy += 0.18; h.x += h.vx; h.y = Math.min(G - 1, h.y + h.vy); } else h.vx = 0; }
    if (z.chunks.length > 60) z.chunks.shift();
    if (z.t >= end) z.done = 1;
  }
}

// Which baked sprites a corpse shows right now, and how strongly: [[sprite, alpha], ...]
function cerDeadSprites(z) {
  const t = z.t;
  if (t < 8) return [[mkCer(z.ph, "fall", 0), 1]];
  if (t < 16) return [[mkCer(z.ph, "fall", 1), 1]];
  if (z.ph === 1) {
    if (t < CB_ROT0) return [[mkCer(1, "fall", 2), 1]];
    const u = Math.min(1, (t - CB_ROT0) / (CB_ROT1 - CB_ROT0)) * 4, k = Math.min(3, u | 0), fr = u - k;
    const from = k === 0 ? mkCer(1, "fall", 2) : mkCer(1, "rot", k - 1), to = mkCer(1, "rot", k);
    return u >= 4 ? [[mkCer(1, "rot", 3), 1]] : [[from, 1], [to, fr]];
  }
  if (t < CB_DEC0) return [[mkCer(2, "fall", 2), 1]];
  const u = Math.min(1, (t - CB_DEC0) / (CB_DEC1 - CB_DEC0));
  if (u < 0.5) return [[mkCer(2, "fall", 2), 1], [mkCer(2, "dec", 0), u * 2]];
  return [[mkCer(2, "dec", 0), 1 - (u - 0.5) * 2], [mkCerBones(), Math.min(1, (u - 0.3) * 1.6)]];
}

function drawCerDead() {
  for (const z of cerDead) {
    if (Math.abs(z.x - cam - W / 2) > W / 2 + 140) continue;
    X.save();
    for (const [s, a] of cerDeadSprites(z)) { if (a <= 0.01) continue; X.globalAlpha = Math.min(1, a); dsCer(s, z.x, G, z.f); }
    X.globalAlpha = 1;
    for (const h of z.chunks) { X.fillStyle = h.c; X.fillRect(h.x - h.s / 2, h.y - h.s / 2, h.s, h.s * 0.8); }
    if (z.ph === 1 && z.t > CB_ROT0) {   // flies over the carcass
      X.fillStyle = "#0c0608";
      for (let i = 0; i < 7; i++) { const a = tm / (9 + i) + i * 1.9; X.fillRect(z.x + Math.cos(a) * (24 + i * 5) - 1, G - 30 - i * 3 + Math.sin(a * 1.7) * 9, 2, 1); }
    }
    X.restore();
  }
}

// ===== Runtime effects drawn by render.js =====
// Phase II tendril-tails: always writhing; one of them strikes out and drags during the tail attack.
function cerTendrils(e) {
  const P = cbPts(cbPoseOf(e)), root = cbWorld(e, P.T0);
  const draw = (pts, w0, w1) => {
    for (const [lw, col] of [[2, CB_C.sh], [0, CB_C.flDk], [-1.6, CB_C.fl]]) {
      X.strokeStyle = col; X.lineCap = "round";
      for (let k = 0; k < pts.length - 1; k++) { X.lineWidth = Math.max(0.6, w0 + (w1 - w0) * k / (pts.length - 1) + lw); X.beginPath(); X.moveTo(pts[k][0], pts[k][1]); X.lineTo(pts[k + 1][0], pts[k + 1][1]); X.stroke(); }
    }
    const [mx, my] = pts[pts.length - 1], [ax, ay] = pts[pts.length - 2], a = Math.atan2(my - ay, mx - ax);
    X.fillStyle = CB_C.sh; X.beginPath(); X.arc(mx, my, 6.2, 0, 7); X.fill();
    X.fillStyle = CB_C.fl; X.beginPath(); X.arc(mx, my, 5.2, 0, 7); X.fill();
    X.fillStyle = CB_C.maw; X.beginPath(); X.arc(mx + Math.cos(a) * 0.8, my + Math.sin(a) * 0.8, 3.8, 0, 7); X.fill();
    X.fillStyle = CB_C.fang;
    for (let i = 0; i < 8; i++) { const b = i / 8 * 6.283 + tm / 30, ox = mx + Math.cos(b) * 3.6, oy = my + Math.sin(b) * 3.6; X.beginPath(); X.moveTo(ox + Math.cos(b + 1.6) * 0.9, oy + Math.sin(b + 1.6) * 0.9); X.lineTo(ox - Math.cos(b + 1.6) * 0.9, oy - Math.sin(b + 1.6) * 0.9); X.lineTo(mx + Math.cos(b) * 1.8, my + Math.sin(b) * 1.8); X.fill(); }
  };
  X.save();
  const base = [-2.25, -2.6, -2.95], len = [76, 86, 70];
  for (let k = 2; k >= 0; k--) {
    let pts;
    if (k === 0 && e.mv === "tail" && e.mi >= 1 && e.mi <= 3 && e.tl) {   // the striking tendril: arcs over his back to its target
      const tgt = [e.tl.x, e.tl.y], reach = e.mi === 1 ? Math.min(1, (e.mt + 1) / 5) : 1, cx = root[0] + (tgt[0] - root[0]) * 0.35, cy = Math.min(root[1], tgt[1]) - 80;
      pts = [];
      for (let i = 0; i <= 16; i++) { const t = i / 16 * reach, u = 1 - t; pts.push([u * u * root[0] + 2 * u * t * cx + t * t * tgt[0] + Math.sin(t * 9 + tm / 3) * 1.5, u * u * root[1] + 2 * u * t * cy + t * t * tgt[1]]); }
    } else {
      const coil = k === 0 && e.mv === "tail" && e.mi === 0 ? Math.min(1, e.mt / 20) : 0;
      let x = root[0], y = root[1], a = base[k] - coil * 0.8;
      pts = [[x, y]];
      const n = 14, seg = len[k] * (1 - coil * 0.35) / n, jerk = Math.sin(tm * 0.9 + k * 4) > 0.82 ? 0.25 : 0;
      for (let i = 1; i <= n; i++) { const t = i / n; a += (0.12 + coil * 0.25) * (k === 1 ? -1 : 1) + Math.sin(tm / 14 + k * 2.1 + t * 5) * (0.2 + jerk); const fa = e.f > 0 ? a : Math.PI - a; x += Math.cos(fa) * seg; y += Math.sin(fa) * seg; pts.push([x, y]); }
    }
    draw(pts, 4.6, 2.6);
  }
  X.restore();
}

function cerFx(e) {
  X.save();
  if (e.cer === 2) cerTendrils(e);
  const m = e.cfx;
  if (m && m.t > 0) {
    const u = 1 - m.t / m.tot;
    if (m.kind === "slam") {
      X.globalAlpha = Math.min(1, m.t / 8) * 0.8; X.strokeStyle = "#c9b8a8"; X.lineWidth = 1.4;
      X.beginPath(); X.ellipse(m.x, G - 1, 10 + u * 90, 2 + u * 6, 0, 0, 7); X.stroke();
    } else {   // howl / roar: rings of sound from the heads
      const h = cerMouth(e, 0);
      X.strokeStyle = m.kind === "howl" ? CB_C.acidLt : "#e8d8c0"; X.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { const r = ((u * 3 + k / 3) % 1) * 70; X.globalAlpha = (1 - r / 70) * 0.7; X.beginPath(); X.arc(h[0], h[1], 6 + r, 0, 7); X.stroke(); }
    }
  }
  if (e.mv === "leap" && e.mi <= 2) {   // the landing marker: tracks Dante, turns white when it locks
    const lock = e.mi >= 1 && e.vy >= 1.5, pulse = 0.5 + 0.5 * Math.sin(tm / (lock ? 1.8 : 4)), x = e.mi === 0 ? p.x : e.ltx;
    X.globalAlpha = 0.25 + 0.25 * pulse; X.fillStyle = "#0a0408"; X.beginPath(); X.ellipse(x, G - 1, 70, 6, 0, 0, 7); X.fill();
    X.globalAlpha = 0.6 + 0.3 * pulse; X.strokeStyle = lock ? "#ffffff" : CB_C.acidLt; X.lineWidth = 1.2;
    X.beginPath(); X.ellipse(x, G - 1, 70, 6, 0, 0, 7); X.stroke();
  }
  if (e.mv === "vomit" && e.mi === 2) {   // the acid stream from the three mouths
    X.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) {
      const mo = cerMouth(e, i), x1 = e.x + e.f * (64 + Math.min(4, e.mt / 8) * 24);
      X.strokeStyle = i === 1 ? CB_C.acidLt : CB_C.acid; X.lineWidth = 3 - i * 0.5;
      X.beginPath(); X.moveTo(mo[0], mo[1]); X.quadraticCurveTo(mo[0] + e.f * 20, mo[1] + 4, x1 + Math.sin(tm / 2 + i) * 4, G - 2); X.stroke();
    }
  }
  X.restore();
}

// Acid glob in flight.
function drawAcid(o) {
  X.save();
  X.fillStyle = CB_C.acidDk; X.beginPath(); X.arc(o.x, o.y, 4.4, 0, 7); X.fill();
  X.fillStyle = CB_C.acid; X.beginPath(); X.arc(o.x - 0.4, o.y - 0.4, 3.4, 0, 7); X.fill();
  X.fillStyle = CB_C.acidLt; X.fillRect(o.x - 1.6, o.y - 2, 1.6, 1.4);
  X.globalAlpha = 0.5; X.fillStyle = CB_C.acid; X.fillRect(o.x - o.vx * 2 - 1, o.y - o.vy * 2 - 1, 2, 2); X.fillRect(o.x - o.vx * 4 - 0.5, o.y - o.vy * 4 - 0.5, 1.5, 1.5);
  X.restore();
}

// An acid pool on the floor: bubbles, and a fade as it dries up.
function drawCerPool(hz) {
  const fade = Math.max(0, Math.min(1, hz.life / 60)), grow = Math.min(1, hz.t / 10);
  X.save();
  X.globalAlpha = 0.9 * fade; X.fillStyle = CB_C.acidDk; X.beginPath(); X.ellipse(hz.x, G + 1, hz.w * 0.5 * grow + 1, 4, 0, 0, 7); X.fill();
  X.fillStyle = CB_C.acid; X.beginPath(); X.ellipse(hz.x, G, hz.w * 0.5 * grow, 3, 0, 0, 7); X.fill();
  X.fillStyle = CB_C.acidLt;
  for (let i = 0; i < 3; i++) { const ph = (tm / 18 + i * 0.37 + hz.x * 0.01) % 1; X.globalAlpha = (1 - ph) * fade; X.fillRect(hz.x + (i - 1) * hz.w * 0.25, G - 2 - ph * 6, 1.5, 1.5); }
  X.restore();
}

// Dante while poisoned: a green sheen and rising bubbles.
function dCerPoison() {
  if (!(p.psn > 0)) return;
  const fade = Math.min(1, p.psn / 30);
  X.save();
  X.globalAlpha = (0.2 + 0.08 * Math.sin(tm / 5)) * fade; X.fillStyle = CB_C.acid;
  X.beginPath(); X.ellipse(p.x, p.y - 18, 10, 20, 0, 0, 7); X.fill();
  X.fillStyle = CB_C.acidLt;
  for (let i = 0; i < 3; i++) { const ph = (tm / 26 + i / 3) % 1; X.globalAlpha = (1 - ph) * fade; X.fillRect(p.x + Math.sin(i * 2.4 + tm / 12) * 6, p.y - 10 - ph * 34, 1.5, 1.5); }
  X.restore();
}
