// ===== Malacoda, the Fraud 10 guardian =====
// A red, horned, winged devil a little taller than Dante, armed with a bone hook-staff and a long arrow-tipped tail. Fast and restless:
// he never stands still and keeps flying off to a far corner of the arena to reposition.
// Everything about him lives in this file; engine.js, render.js and data.js only carry one-line hooks.
//
// Moves (table-driven like Geryon and the Furies, see MAL_M):
//   hookslam  Hook and Slam. He rushes in and hooks Dante (damage), lifts him, then slams him into the floor (more damage).
//             Parry the hook (staggers him) or dodge the rush and the hook.
//   hookstab  Hook and Stab. A hook swing (damage) drags Dante in, then the tail stabs (damage and bleeding). Parry either hit or roll.
//   guard     Parry and Fireball Barrage. A flashing "PARRY!" tell, then a guard window. If Dante's melee lands inside it, the blow is
//             turned away: the tail coils Dante, throws him across the arena, and five fireballs follow. Fireballs burn for 6.7 s and can be parried.
//             Nobody gets hurt if Dante simply waits the guard out; it ends in a short open recovery.
// Near death (15% health): he calls two more Malacodas (50% of his max health each, a bit slower and weaker). They drop in from above, share his
// moves, and keep fighting if he dies first. The fight ends when all three are down.

const MAL_K = 1.0;                    // draw scale
const MAL_UW = 190, MAL_UH = 150, MAL_AX = 95, MAL_AY = 134;
const MAL_BURN = 402;                 // 6.7 s at 60 fps
const MAL_BLD = 300;                  // 5 s of bleeding
const MAL_HOOK = 74;                  // reach of the hook and of the tail stab, in pixels from his feet
const MAL_FLYH = 62;                  // cruising height while repositioning
const MAL_C = {
  sk: "#b8282d", skd: "#7a171d", skl: "#dc4a4c", horn: "#cdb08c", hornd: "#8a6c52", eye: "#fff2c0", cloth: "#6b3a2e", clothd: "#43231c",
  staff: "#8a6a50", bone: "#e6d2b0", tail: "#a5252b", taild: "#6a1519", fire: "#ff9a3a", fireLt: "#ffe08a", fireD: "#c8321a", dust: "#6a5a4a"
};
let malDead = [];

function malSpr(k, fn) {
  let s = SC[k];
  if (!s) {
    const w = MAL_UW * 2, h = MAL_UH * 2, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.lineCap = "round"; c.lineJoin = "round";
    c.scale(2, 2); c.translate(MAL_AX, MAL_AY);
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    cbCrisp(c, w, h);
    const fc = document.createElement("canvas");
    fc.width = w; fc.height = h;
    const f2 = fc.getContext("2d");
    f2.drawImage(cv, 0, 0);
    f2.globalCompositeOperation = "source-atop"; f2.fillStyle = "rgba(255,240,220,0.85)"; f2.fillRect(0, 0, w, h);
    s = SC[k] = { cv, fl: fc, big: 1 };
  }
  return s;
}
function dsMal(s, x, y, f, k = MAL_K, flash = 0) {
  X.save(); X.translate(x | 0, y | 0); X.scale(f * k, k);
  X.drawImage(flash ? s.fl : s.cv, -MAL_AX, -MAL_AY, MAL_UW, MAL_UH);
  X.restore();
}

// ===== Poses =====
// nl/fl: near/far leg [thigh angle, shin angle]; na/fa: near/far arm [upper, forearm]; sa: hook-staff angle (the staff is held in the near hand);
// tail: 10 absolute segment angles; wo: wings open (0 folded behind, 1 spread), wf: flap; air: hovering (hy sets the height of the hips); fire: a fireball in the far hand.
const malArc = (a, b, p = 1) => Array.from({ length: 10 }, (_, i) => a + (b - a) * Math.pow(i / 9, p));
const MAL_P = (() => {
  const D = { lean: 0, hd: 0, mo: 0, wo: 0, wf: 0, air: 0, hy: 26, nl: [1.62, 1.55], fl: [1.52, 1.6], na: [1.15, 1.0], fa: [1.95, 2.1], sa: -1.35, sl: 38, tail: malArc(2.95, 4.6, 1), fire: 0, rot: 0, sk: 0, glow: 0 };
  const F = (...a) => a.map(o => Object.assign({}, D, o));
  const walk = n => Array.from({ length: n }, (_, i) => {
    const ph = i / n * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
    const leg = sg => { const a1 = 1.57 + sg * 0.62 * s, a2 = a1 + 0.55 * Math.max(0, sg * c) + 0.12; return [a1, a2]; };
    return Object.assign({}, D, { nl: leg(1), fl: leg(-1), lean: 2, na: [1.0 + 0.25 * s, 0.7], fa: [1.9 - 0.3 * s, 2.0], sa: -1.1, tail: malArc(3.0 + 0.1 * s, 4.7, 1) });
  });
  const run = n => Array.from({ length: n }, (_, i) => {
    const ph = i / n * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
    const leg = sg => { const a1 = 1.45 + sg * 0.95 * s, a2 = a1 + 0.9 * Math.max(0, sg * c) + 0.2; return [a1, a2]; };
    return Object.assign({}, D, { nl: leg(1), fl: leg(-1), lean: 7, na: [0.5, 0.2], fa: [2.5, 2.8], sa: -2.35, sl: 38, tail: malArc(3.1, 3.4, 1), hd: 0.1 });
  });
  const HOV = [1.9, 2.4], HOV2 = [1.7, 2.2];
  return {
    idle: F({}, { na: [1.1, 0.95], tail: malArc(2.95, 4.75, 1), lean: 0.5 }, { na: [1.15, 1.0], tail: malArc(3.0, 4.5, 1) }, { na: [1.12, 0.97], tail: malArc(2.9, 4.65, 1), lean: 0.5 }),
    walk: walk(6), run: run(4),
    fly: F(...[1, 0.2, -0.8, 0.2].map((wf, i) => ({ air: 1, hy: 38, wo: 1, wf, nl: HOV, fl: HOV2, lean: 3, na: [0.9, 0.6], sa: -1.0, tail: malArc(2.6, 3.9 + (i % 2) * 0.2, 1) }))),
    crouch: F({ lean: 3, nl: [0.95, 2.35], fl: [0.85, 2.25], na: [1.3, 1.0], sa: -2.2, tail: malArc(3.1, 4.3, 1) }, { lean: 4, nl: [0.9, 2.3], fl: [0.8, 2.2], na: [1.4, 1.1], sa: -2.1, wo: 0.01 }),
    // hook and slam
    hs0: F({ lean: 6, nl: [0.95, 2.3], fl: [0.8, 2.15], na: [2.5, 2.2], sa: -2.75, sl: 40, tail: malArc(3.1, 3.5, 1), glow: 1 }),
    hs1: F({ lean: 9, nl: [1.1, 1.6], fl: [2.0, 2.3], na: [0.1, -0.05], sa: 0.12, sl: 40, tail: malArc(3.2, 3.4, 1), glow: 1 }, { lean: 8, nl: [1.1, 1.6], fl: [2.0, 2.3], na: [0.2, 0.05], sa: 0.3, sl: 40, tail: malArc(3.2, 3.4, 1) }),
    hs2: F({ lean: 2, na: [-0.7, -1.1], sa: -0.85, sl: 40, nl: [1.55, 1.55], fl: [1.6, 1.6], tail: malArc(2.9, 4.3, 1) }),
    hs3: F({ lean: -3, na: [-2.2, -2.7], sa: -2.25, sl: 40, nl: [1.4, 1.7], fl: [1.7, 1.9] }),
    hs4: F({ lean: 9, nl: [1.0, 1.7], fl: [1.9, 2.2], na: [1.0, 1.05], sa: 1.25, sl: 40, tail: malArc(3.2, 3.8, 1) }),
    // hook and stab
    hk0: F({ lean: -4, nl: [1.3, 1.9], fl: [1.7, 1.9], na: [2.7, 3.0], sa: 3.05, sl: 40, tail: malArc(3.0, 4.4, 1), glow: 1 }),
    hk1: F({ lean: 9, nl: [1.1, 1.6], fl: [2.0, 2.3], na: [0.1, 0.0], sa: 0.1, sl: 40, tail: malArc(3.2, 3.4, 1), glow: 1 }, { lean: 7, nl: [1.1, 1.6], fl: [2.0, 2.3], na: [0.3, 0.1], sa: 0.35, sl: 40, tail: malArc(3.2, 3.4, 1) }),
    hk2: F({ lean: -2, na: [1.2, 2.5], sa: 2.5, sl: 40, nl: [1.5, 1.75], fl: [1.7, 1.8], tail: malArc(3.1, 4.0, 1) }),
    st0: F({ lean: -3, na: [1.2, 1.4], sa: 0.9, sl: 40, nl: [1.45, 1.8], fl: [1.7, 1.8], tail: malArc(3.4, 5.6, 1), glow: 1 }),
    st1: F({ lean: 7, nl: [1.1, 1.6], fl: [2.0, 2.3], na: [0.9, 1.2], sa: 1.0, sl: 40, tail: malArc(0.28, 0.1, 1), glow: 1 }, { lean: 5, na: [1.0, 1.2], sa: 1.0, tail: malArc(0.45, 0.35, 1), nl: [1.3, 1.7], fl: [1.9, 2.1] }),
    // guard: staff held up across the body; the glow is the tell
    gd0: F({ lean: -2, nl: [1.3, 1.85], fl: [1.75, 1.9], na: [0.5, -0.5], sa: -1.57, sl: 40, glow: 1, tail: malArc(3.0, 4.8, 1) }),
    gd1: F({ lean: -3, nl: [1.3, 1.85], fl: [1.75, 1.9], na: [0.4, -0.7], sa: -1.25, sl: 40, glow: 1, fa: [1.2, 0.2], tail: malArc(3.0, 4.9, 1) }, { lean: -3, nl: [1.3, 1.85], fl: [1.75, 1.9], na: [0.45, -0.65], sa: -1.3, sl: 40, glow: 1, fa: [1.2, 0.2], tail: malArc(3.0, 4.7, 1) }),
    coil: F({ lean: 4, na: [0.3, 0.1], sa: -1.0, sl: 40, tail: malArc(0.5, 1.3, 0.8), nl: [1.35, 1.8], fl: [1.8, 1.9] }),
    throw: F({ lean: 6, na: [0.2, 0.0], sa: -0.8, sl: 40, tail: malArc(0.0, -1.2, 1), nl: [1.1, 1.6], fl: [2.0, 2.3] }),
    cast: F({ lean: 3, na: [0.6, 0.3], sa: -1.2, sl: 40, fa: [-0.7, -1.2], fire: 1, nl: [1.4, 1.75], fl: [1.75, 1.85], mo: 1 }, { lean: 4, na: [0.6, 0.3], sa: -1.2, sl: 40, fa: [-0.1, 0.1], fire: 1, nl: [1.4, 1.75], fl: [1.75, 1.85], mo: 1 }),
    summon: F({ wo: 1, wf: 1, lean: -2, hd: -0.3, mo: 1, na: [-1.2, -1.6], sa: -1.7, sl: 40, fa: [-1.9, -2.2], air: 0, glow: 1, nl: [1.45, 1.7], fl: [1.7, 1.8] }, { wo: 1, wf: 0.4, lean: -3, hd: -0.35, mo: 1, na: [-1.2, -1.6], sa: -1.7, sl: 40, fa: [-1.9, -2.2], glow: 1, nl: [1.45, 1.7], fl: [1.7, 1.8] }),
    stag: F({ lean: 4, hd: 0.35, nl: [0.7, 2.4], fl: [0.6, 2.3], na: [1.5, 1.4], sa: 1.3, sl: 40, fa: [1.7, 1.6], tail: malArc(2.7, 3.2, 1) }, { lean: 5, hd: 0.4, nl: [0.7, 2.4], fl: [0.6, 2.3], na: [1.5, 1.4], sa: 1.35, sl: 40, fa: [1.7, 1.6], tail: malArc(2.7, 3.3, 1) }),
    dead: F({ rot: 1.5, hd: 0.4, nl: [1.5, 1.9], fl: [1.7, 2.0], na: [1.6, 1.4], sa: 1.7, sl: 40, tail: malArc(2.9, 3.4, 1) })
  };
})();

// Shared geometry: where his hand, hook tip and tail tip are for a pose (anchor-relative, up is negative).
function malGeo(q) {
  const rL = Math.max(12 * Math.sin(q.nl[0]) + 12 * Math.sin(q.nl[1]), 12 * Math.sin(q.fl[0]) + 12 * Math.sin(q.fl[1]));
  const hipY = q.air ? -q.hy : -rL, bx = q.lean * 0.4, shY = hipY - 17;
  const sh = [bx + 2, shY + 3], el = [sh[0] + Math.cos(q.na[0]) * 11, sh[1] + Math.sin(q.na[0]) * 11], hd = [el[0] + Math.cos(q.na[1]) * 11, el[1] + Math.sin(q.na[1]) * 11];
  const tip = [hd[0] + Math.cos(q.sa) * q.sl, hd[1] + Math.sin(q.sa) * q.sl];
  const hk = [tip];
  for (let i = 1; i <= 5; i++) { const a = q.sa + i * 0.55, p0 = hk[i - 1]; hk.push([p0[0] + Math.cos(a) * 3.2, p0[1] + Math.sin(a) * 3.2]); }
  const tp = [[bx - 3, hipY + 1]];
  for (let i = 0; i < 10; i++) tp.push([tp[i][0] + Math.cos(q.tail[i]) * 6.5, tp[i][1] + Math.sin(q.tail[i]) * 6.5]);
  return { hipY, bx, shY, sh, el, hand: hd, staffTip: tip, hook: hk, hookTip: hk[5], tail: tp, tailTip: tp[10] };
}

function malWing(c, ax, ay, q, S) {
  const ph = -0.4 - 0.75 * q.wf;
  if (q.wo >= 0.5) { gerWing(c, ax + 2, ay, ph, S); c.save(); c.translate(ax - 1, 0); c.scale(-1, 1); gerWing(c, 4, ay, ph, S); c.restore(); }
  else { gerWing(c, ax - 3, ay, -2.35, S * 0.6); gerWing(c, ax - 1, ay + 1, -2.0, S * 0.5); }
}

function malLeg(c, hip, a, col, colD) {
  const k = [hip[0] + Math.cos(a[0]) * 12, hip[1] + Math.sin(a[0]) * 12], f = [k[0] + Math.cos(a[1]) * 12, k[1] + Math.sin(a[1]) * 12];
  ln(c, hip[0], hip[1], k[0], k[1], 5, col);
  ln(c, k[0], k[1], f[0], f[1], 3.6, colD === 1 ? MAL_C.skd : col);
  ln(c, f[0], f[1], f[0] + 4, f[1] + 0.2, 2.2, MAL_C.skd);                  // foot
  ln(c, f[0] + 4, f[1], f[0] + 6, f[1] + 1, 1, MAL_C.bone);                 // toe claw
  return f;
}

function malArm(c, sh, a, col) {
  const e = [sh[0] + Math.cos(a[0]) * 11, sh[1] + Math.sin(a[0]) * 11], h = [e[0] + Math.cos(a[1]) * 11, e[1] + Math.sin(a[1]) * 11];
  ln(c, sh[0], sh[1], e[0], e[1], 4, col); ln(c, e[0], e[1], h[0], h[1], 3.4, col);
  c.fillStyle = col; c.beginPath(); c.arc(h[0], h[1], 2.4, 0, 7); c.fill();
  for (let i = -1; i <= 1; i++) { const an = a[1] + i * 0.4; ln(c, h[0], h[1], h[0] + Math.cos(an) * 5, h[1] + Math.sin(an) * 5, 1, MAL_C.bone); }
  return h;
}

function malBody(c, q) {
  const C = MAL_C, G0 = malGeo(q), hipY = G0.hipY, bx = G0.bx, shY = G0.shY;
  c.save();
  if (q.rot) { c.translate(0, -8); c.rotate(q.rot); c.translate(0, 8); }
  // wings, then tail, far leg, far arm
  malWing(c, bx - 1, shY + 3, q, 0.85);
  const T = G0.tail;
  for (let i = 0; i < 10; i++) {
    const w = 3.4 - i * 0.2;
    ln(c, T[i][0], T[i][1], T[i + 1][0], T[i + 1][1], w + 0.8, C.taild);
    ln(c, T[i][0], T[i][1] - 0.3, T[i + 1][0], T[i + 1][1] - 0.3, w - 0.3, i % 2 ? C.tail : C.sk);
  }
  { const e = T[10], a = q.tail[9];            // arrowhead
    pg(c, C.skd, e[0] + Math.cos(a) * 8, e[1] + Math.sin(a) * 8, e[0] + Math.cos(a + 1.9) * 4, e[1] + Math.sin(a + 1.9) * 4, e[0] + Math.cos(a) * 1.5, e[1] + Math.sin(a) * 1.5, e[0] + Math.cos(a - 1.9) * 4, e[1] + Math.sin(a - 1.9) * 4);
    if (q.glow) { c.globalAlpha = 0.5; c.fillStyle = C.fire; c.beginPath(); c.arc(e[0] + Math.cos(a) * 5, e[1] + Math.sin(a) * 5, 3.5, 0, 7); c.fill(); c.globalAlpha = 1; } }
  malLeg(c, [bx - 1, hipY + 1], q.fl, C.skd, 1);
  const fh = malArm(c, [bx - 1, shY + 3], q.fa, C.skd);
  if (q.fire) {                                  // a fireball held in the far hand
    c.globalAlpha = 0.5; c.fillStyle = C.fire; c.beginPath(); c.arc(fh[0] + 2, fh[1] - 2, 6.5, 0, 7); c.fill();
    c.globalAlpha = 1; c.fillStyle = C.fireLt; c.beginPath(); c.arc(fh[0] + 2, fh[1] - 2, 3.4, 0, 7); c.fill();
  }
  // torso and loincloth
  pg(c, C.sk, bx - 6, shY, bx + 6, shY, bx + 5, shY + 9, bx + 4, hipY, bx - 4, hipY, bx - 5, shY + 9);
  pg(c, C.skd, bx - 6, shY, bx - 2, shY, bx - 2, hipY, bx - 4, hipY, bx - 5, shY + 9);
  ln(c, bx + 0.5, shY + 3, bx + 0.5, hipY - 2, 0.7, C.skd); ln(c, bx - 4, shY + 5, bx + 5, shY + 5, 0.8, C.skl);
  for (let i = 0; i < 3; i++) ln(c, bx - 2, shY + 8 + i * 2.6, bx + 4, shY + 8 + i * 2.6, 0.6, C.skd);
  pg(c, C.cloth, bx - 6, hipY - 2, bx + 6, hipY - 2, bx + 6, hipY + 9, bx + 3, hipY + 7, bx + 1, hipY + 12, bx - 2, hipY + 8, bx - 5, hipY + 11, bx - 6, hipY + 7);
  pg(c, C.clothd, bx - 6, hipY - 2, bx - 2, hipY - 2, bx - 2, hipY + 8, bx - 5, hipY + 11, bx - 6, hipY + 7);
  ln(c, bx - 6, hipY - 1, bx + 6, hipY - 1, 1.2, C.clothd);
  // near leg
  malLeg(c, [bx + 1, hipY + 1], q.nl, C.sk, 0);
  // head: horns, ear, face
  const hx = bx + 2 + q.lean * 0.15, hyd = shY - 7 + (q.rot ? 0 : 0);
  ln(c, hx - 1, hyd + 4, bx + 1, shY + 1, 3.2, C.sk);
  c.save(); c.translate(hx, hyd); c.rotate(q.hd * 0.5);
  ln(c, -2, -4, -4.5, -9, 2.6, C.hornd); ln(c, -4.5, -9, -9, -13, 2, C.hornd);                 // far horn
  ln(c, 0, -4.4, -2.4, -10, 3, C.horn); ln(c, -2.4, -10, -6.5, -14.5, 2.2, C.horn); ln(c, -6.5, -14.5, -8.2, -15.5, 1.2, C.horn);
  c.fillStyle = C.sk; c.beginPath(); c.ellipse(0, 0, 5.2, 5.6, 0, 0, 7); c.fill();
  pg(c, C.sk, 3, 0, 8, 2, 4, 5);                                                                 // pointed nose
  pg(c, C.skd, -5, -1, -9.5, -4.5, -4, 2);                                                       // ear
  pg(c, C.skd, -4, 2, 3, 4, 1, 7.5, -2.5, 6);                                                    // jaw shadow
  if (q.mo) { c.fillStyle = "#3a0a10"; c.beginPath(); c.ellipse(2.8, 4, 2.2, 2.4, 0, 0, 7); c.fill(); rc(c, C.bone, 1.4, 2.6, 2, 0.9); }
  else ln(c, 0.5, 4.2, 4.2, 3.8, 0.9, C.skd);
  rc(c, C.eye, 1.8, -1.9, 2.8, 1.5); rc(c, "#2a0408", 3, -1.8, 1.2, 1.2); ln(c, 0.6, -2.9, 4.8, -2.3, 0.9, C.skd);
  c.restore();
  // near arm and the hook-staff
  const sh = [bx + 2, shY + 3], hand = malArm(c, sh, q.na, C.sk);
  const st = G0.staffTip, bk = [hand[0] - Math.cos(q.sa) * 7, hand[1] - Math.sin(q.sa) * 7];
  ln(c, bk[0], bk[1], st[0], st[1], 2.2, C.staff); ln(c, bk[0], bk[1], st[0], st[1], 0.8, "#b69470");
  for (let i = 0; i < 5; i++) ln(c, G0.hook[i][0], G0.hook[i][1], G0.hook[i + 1][0], G0.hook[i + 1][1], 2.4 - i * 0.3, C.bone);
  ln(c, G0.hook[5][0], G0.hook[5][1], G0.hook[5][0] + Math.cos(q.sa + 3) * 2.6, G0.hook[5][1] + Math.sin(q.sa + 3) * 2.6, 0.8, C.bone);
  { const a = q.sa - 1.2, m = G0.hook[1]; ln(c, m[0], m[1], m[0] + Math.cos(a) * 5, m[1] + Math.sin(a) * 5, 1.4, C.bone); }                // second spike
  if (q.glow) { c.globalAlpha = 0.55; c.fillStyle = C.fire; c.beginPath(); c.arc(G0.hookTip[0], G0.hookTip[1], 3.2, 0, 7); c.fill(); c.globalAlpha = 1; }
  c.restore();
}

function mkMal(pose, fr) {
  const tab = MAL_P[pose] || MAL_P.idle, n = tab.length, fi = (((fr | 0) % n) + n) % n, q = tab[fi];
  return malSpr("MA" + pose + fi, c => malBody(c, q));
}
// Pose geometry in pixels for the AI: where the hook tip ends up in front of him.
function malReach(pose, fr) { const tab = MAL_P[pose], g = malGeo(tab[fr % tab.length]); return { hook: g.hookTip, tail: g.tailTip }; }

// ===== Spawn =====
const malClamp = x => Math.max(40, Math.min(LW - 40, x));
const malDm = (e, m) => e.dm * m;
const malAir = e => (e.alt || 0) > 4;

function malInit(e) {
  const rf = e.bossTeam === "malacoda" ? 1 : 0;       // reinforcements are spawned with the team tag (see malSummon)
  Object.assign(e, { mal: 1, mv: 0, cmb: [], cn: 0, rec: 50, am: "idle", af: 0, alt: 0, fvy: 0, asp: 1, rf: rf || 0, ent: 0, gd: 0, gCd: 200, fcd: 260, dir: Math.random() < 0.5 ? 1 : -1, sw: 60, sum: 0, apT: 0, lc: "", sx: 0, ld: 0, sg: 0, bar: 0 });
  e.w = 26; e.h = 54; e.sp *= 1.45;                  // fast and agile
  if (!rf) { e.hp = e.mh = Math.round(e.mh * 0.88); e.bossName = "Malacoda"; }   // slightly less health than the other guardians
}

// ===== Damage helpers =====
function malBurn(e) {
  if (!(p.brn > 0)) say("Malacoda’s hellfire sets you burning!");
  p.brn = MAL_BURN; p.brnD = Math.max(1, Math.round(malDm(e, 0.07)));
  SFX.fire();
}
function malBleed(e) {
  if (!(p.bld > 0)) say("The barbed tail opens a bleeding wound!");
  p.bld = MAL_BLD; p.bldD = Math.max(1, Math.round(malDm(e, 0.05)));
}
function malStatusTick() {
  if (!(p.bld > 0)) return;
  p.bld--;
  if (p.bld % 6 === 0) fx.push({ x: p.x + (R() - 0.5) * 8, y: p.y - 8 - R() * 20, vx: 0, vy: 0.5, l: 14, c: "#a01018", t: 0 });
  if (p.bld % 30 === 0 && p.hp > 0) {
    const d = p.bldD || 2;
    if (p.hp - d <= 0) { p.inv = 0; p.parry = 0; hurt(d, 0, { np: 1, kb: 0, inv: 0 }); }
    else { p.hp -= d; fx.push({ x: p.x + (R() - 0.5) * 8, y: p.y - 44, vx: 0, vy: -0.7, l: 26, c: "#d02030", t: "-" + d }); }
  }
}

// One strike on Dante: hurt() with the parry/roll rules of the engine; a parried strike staggers this Malacoda (only this one).
function malStrike(e, inRange, mult, o) {
  if (p.hp <= 0 || !inRange) return 0;
  const parried = p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(malDm(e, mult), Math.sign(p.x - e.x) || e.f, Object.assign({ nost: 1 }, o));
  if (parried) {
    e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 50;
    if (p.grab && p.grab.e === e) p.grab = null;
    staggerBoss(e, malDm(e, mult)); say("Parried! Malacoda staggers!");
    return 0;
  }
  return p.hp < hp0 ? 1 : 0;
}
const malInReach = (e, r, dy = 46) => { const dx = p.x - e.x; return dx * e.f > -14 && Math.abs(dx) < r && Math.abs(p.y - e.y) < dy && p.y > G - 60; };

// ----- Attack 1: hook and slam -----
function malHookHit(e) {
  SFX.hit(true, false); burst(e.x + e.f * 60, G - 26, 6, MAL_C.bone);
  if (!malInReach(e, MAL_HOOK)) { e.whiff = 1; e.mi = 6; e.mt = 0; return; }
  const hurtIt = malStrike(e, 1, 0.7);
  if (!e.mv) return;                                  // parried
  if (!hurtIt) { e.whiff = 1; e.mi = 6; e.mt = 0; return; }      // rolled through it
  p.grab = { e, mal: 1, kind: "lift", t: 0, prog: 0, max: 1e9, gain: 0, decay: 0, taps: 0, pop: 0 };
  p.vx = 0; p.vy = 0; p.hs = 0; say("Hooked!");
}
function malSlamHit(e) {
  SFX.land(); sh = Math.max(sh, 12); hitstop = Math.max(hitstop, 4);
  if (p.grab && p.grab.e === e) p.grab = null;
  const x = p.x;
  p.y = G; p.vy = 0; p.vx = 0;
  p.inv = 0; p.parry = 0;                              // the slam cannot be parried or rolled: Dante is already in the air in his grip
  hurt(malDm(e, 1.6), e.f, { np: 1, kb: 0 });
  p.hs = Math.max(p.hs, 26);
  burst(x, G - 4, 16, MAL_C.dust); burst(x, G - 6, 8, MAL_C.fire);
  fx.push({ x, y: p.y - 56, vx: 0, vy: -0.8, l: 34, c: "#ffb060", t: "SLAMMED!" });
}
function stepMalGrab(g, e) {
  if (e.mv !== "hookslam" && e.mv !== "counter") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.parry = 0;
  if (g.kind === "lift") {
    const k = e.mi === 3 ? Math.min(1, e.mt / 18) : 1;                       // step 3 is the lift
    p.y = G - 70 * (1 - Math.pow(1 - k, 2)); p.x += (e.x + e.f * 46 - p.x) * 0.35; p.f = -e.f;
  } else {                                                                    // coil: the tail wraps Dante
    p.x += (e.x + e.f * 34 - p.x) * 0.3; p.y = G;
  }
  return 1;
}

// ----- Attack 2: hook and stab -----
function malHook2Hit(e) {
  SFX.hit(true, false); burst(e.x + e.f * 62, G - 24, 5, MAL_C.bone);
  if (!malInReach(e, MAL_HOOK)) { e.whiff = 1; e.mi = 5; e.mt = 0; return; }
  const hit = malStrike(e, 1, 0.6, { inv: 0 });
  if (!e.mv) return;
  if (!hit) { e.whiff = 1; e.mi = 5; e.mt = 0; return; }
  p.hs = Math.max(p.hs, 8); p.vx = -e.f * 6.5; p.atk = 0; e.pull = 1;               // dragged in by the hook
  fx.push({ x: p.x, y: p.y - 54, vx: 0, vy: -0.8, l: 28, c: MAL_C.bone, t: "HOOKED!" });
}
function malStabHit(e) {
  SFX.hit(true, false); sh = Math.max(sh, 6); burst(e.x + e.f * 56, G - 24, 8, MAL_C.fire);
  if (malStrike(e, malInReach(e, MAL_HOOK - 2), 1.0, { kb: 1.4 })) malBleed(e);
}

// ----- Attack 3: parry and fireball barrage -----
// While the guard is up (mv guard, step 1) a melee hit from Dante is turned aside; malBlock() is called from resolveAttack.
function malBlock(e, plunge) {
  if (malAir(e)) {
    if (e.bt - (e.bTxt || -99) > 40) { e.bTxt = e.bt; fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.6, l: 26, c: "#cfc0c0", t: "OUT OF REACH" }); }
    return 1;
  }
  if (e.mv === "guard" && e.mi === 1 && !plunge) {
    SFX.parry(); sh = Math.max(sh, 6); hitstop = Math.max(hitstop, 4);
    burst((e.x + p.x) / 2, e.y - 28, 14, "#ffffff"); burst(e.x, e.y - 28, 6, MAL_C.fire);
    fx.push({ x: e.x, y: e.y - e.h - 8, vx: 0, vy: -0.9, l: 34, c: "#ffffff", t: "PARRIED!" });
    p.atk = 0; p.combo = 0; p.comboT = 0; p.hitDone = 1; p.cd = Math.max(p.cd, 18); p.hs = Math.max(p.hs, 6);
    e.mv = "counter"; e.mi = 0; e.mt = 0; e.wu = 0; e.cmb = []; e.cn = 0; e.fired = 0; e.gd = 0; e.pfx = 0;
    p.grab = { e, mal: 1, kind: "coil", t: 0, prog: 0, max: 1e9, gain: 0, decay: 0, taps: 0, pop: 0 };
    return 1;
  }
  return 0;
}
function malThrow(e) {
  SFX.hit(true, false); sh = Math.max(sh, 8);
  if (p.grab && p.grab.e === e) p.grab = null;
  p.inv = 0; p.parry = 0;
  hurt(malDm(e, 0.5), -e.f, { np: 1, kb: 0 });
  p.vx = -e.f * 9.5; p.vy = -4.5; p.hs = Math.max(p.hs, 14); p.y = Math.min(p.y, G - 2);
  burst(p.x, p.y - 20, 8, MAL_C.fire);
  fx.push({ x: p.x, y: p.y - 54, vx: 0, vy: -0.8, l: 30, c: "#ffb060", t: "THROWN!" });
}
function malFire(e) {
  SFX.fire();
  const hx = e.x + e.f * 18, hy = e.y - 34, tx = p.x, ty = p.y - 22, d = Math.max(1, Math.hypot(tx - hx, ty - hy)), v = 4.4;
  pj.push({ x: hx, y: hy, vx: (tx - hx) / d * v, vy: (ty - hy) / d * v, dm: malDm(e, 0.32), l: 200, rw: 7, pk: "mfire", mb: 1, ge: e });
  burst(hx, hy, 4, MAL_C.fire);
}
function malDrawFire(o) {
  X.save();
  X.globalAlpha = 0.3; X.fillStyle = MAL_C.fireD; X.beginPath(); X.arc(o.x - o.vx * 2.4, o.y - o.vy * 2.4, 4.4, 0, 7); X.fill();
  X.globalAlpha = 0.5; X.fillStyle = MAL_C.fire; X.beginPath(); X.arc(o.x - o.vx * 1.1, o.y - o.vy * 1.1, 5.6, 0, 7); X.fill();
  X.globalAlpha = 0.8; X.beginPath(); X.arc(o.x, o.y, 5.6 + Math.sin(tm / 2) * 0.6, 0, 7); X.fill();
  X.globalAlpha = 1; X.fillStyle = MAL_C.fireLt; X.beginPath(); X.arc(o.x, o.y, 2.6, 0, 7); X.fill();
  X.restore();
}

// ----- Reinforcements: two more Malacodas, dropped in from above -----
function malSummon(e) {
  if (e.sum) return;
  e.sum = 1;
  const team = "malacoda"; e.bossTeam = team;
  const names = ["Malacoda II", "Malacoda III"], xs = [malClamp(e.x - 190), malClamp(e.x + 190)];
  for (let i = 0; i < 2; i++) {
    const r = spawnBoss(15, xs[i], 100, names[i], team, 0);
    r.hp = r.mh = Math.round(e.mh * 0.5);                         // half of the first Malacoda's maximum health
    r.dm *= 0.8; r.sp *= 0.85;                                    // weaker and slower than the original
    r.rf = 1; r.rec = 40; r.alt = 250 + i * 40; r.ent = 1; r.ghost = 1; r.x = xs[i]; r.y = G - r.alt; r.f = Math.sign(p.x - r.x) || 1; r.asp = 1.15;
  }
  SFX.roar(); say("Malacoda calls his kin from the pit!");
  sh = Math.max(sh, 8);
}
// Called from kill(): a blow that would finish the first Malacoda before he called for help leaves him standing at 1 health and calls them now.
function malKillGuard(e) {
  if (e.rf || e.sum) return 0;
  e.hp = 1; e.dead = 0; malSummon(e);
  return 1;
}

// ===== Moves =====
// sq: [pose, frame] per step; fr: durations; warn: steps that show the telegraph; lock: steps where he still turns to face Dante.
const MAL_M = {
  hookslam: { sq: [["hs0", 0], ["run", 0, 3], ["hs1", 0], ["hs2", 0], ["hs3", 0], ["hs4", 0], ["crouch", 1]],
    fr: [26, 24, 6, 22, 8, 5, 40], warn: [0], lock: 1, gap: 250, hit: 2,
    ev: { 1: e => { SFX.wing(); e.rush = 1; }, 2: e => malHookHit(e), 5: e => malSlamHit(e) } },
  hookstab: { sq: [["hk0", 0], ["hk1", 0], ["hk2", 0], ["st0", 0], ["st1", 0], ["crouch", 1]],
    fr: [26, 6, 12, 22, 6, 36], warn: [0, 3], lock: 1, gap: 84, hit: 1,
    ev: { 0: e => SFX.hiss(), 1: e => malHook2Hit(e), 4: e => malStabHit(e) } },
  guard: { sq: [["gd0", 0], ["gd1", 0, 6], ["crouch", 0]], fr: [14, 44, 34], warn: [0], lock: 2, gap: 120, hit: 1,
    ev: { 0: e => { e.pfx = 60; SFX.telegraph(); }, 1: e => { e.pfx = 50; } } },
  counter: { sq: [["coil", 0], ["throw", 0], ["cast", 0], ["cast", 1], ["crouch", 0]], fr: [26, 10, 18, 46, 40], warn: [2], lock: 0, hit: 2,
    ev: { 1: e => malThrow(e), 3: e => { e.fired = 0; } } },
  fly: { sq: [["crouch", 0], ["fly", 0, 5], ["crouch", 1]], fr: [10, 90, 12], hit: 0, ev: { 1: e => SFX.wing() } },
  summon: { sq: [["summon", 0, 8], ["summon", 1], ["crouch", 0]], fr: [24, 46, 18], hit: 0, ev: { 0: e => { e.ghost = 1; SFX.roar(); }, 1: e => malSummon(e), 2: e => { e.ghost = 0; } } }
};
const MAL_ATK = new Set(["hookslam", "hookstab", "guard", "counter"]);
// who is attacking right now (a third attacker would make the trio unfair)
const malBusy = e => en.filter(o => o.mal && o !== e && !o.dead && o.mv && MAL_ATK.has(o.mv)).length;

function malTick(e, nm, i) {
  const dx = p.x - e.x;
  if (nm === "hookslam" || nm === "hookstab") { if (i < 1 || (nm === "hookstab" && i === 3 && e.mt < 12)) e.f = Math.sign(dx) || e.f; }
  if (nm === "hookslam" && i === 1) {                                         // the rush
    const sp = 9.2 * e.sp / 1.13;
    e.x = malClamp(e.x + e.f * sp);
    if (Math.abs(p.x - e.x) < MAL_HOOK - 12 || e.mt > 22) e.mt = 99;           // ends the step
    if (e.mt % 3 === 0) burst(e.x - e.f * 10, G - 3, 1, MAL_C.dust);
  }
  if (nm === "hookslam" && i === 3) { e.lh = 1; }
  if (nm === "hookstab" && i === 2 && e.pull) {                               // drags Dante in
    p.x += (e.x + e.f * 36 - p.x) * 0.2; p.vx *= 0.5; p.hs = Math.max(p.hs, 2);
    if (e.mt > 10) e.pull = 0;
  }
  if (nm === "guard") { e.gd = i === 1 ? 1 : 0; if (i === 0 || i === 1) e.f = Math.sign(dx) || e.f; if (e.pfx > 0) e.pfx--; }
  if (nm === "counter") {
    if (i === 0) { e.f = Math.sign(p.x - e.x) || e.f; }
    if (i === 2) e.f = Math.sign(p.x - e.x) || e.f;
    if (i === 3 && e.mt % 9 === 0 && e.fired < 5) { e.f = Math.sign(p.x - e.x) || e.f; malFire(e); e.fired++; }
  }
  if (nm === "fly" && i === 1) {                                              // glide to the far side, arcing over the floor
    const k = Math.min(1, e.mt / 90), d = e.ftx - e.fx0;
    e.x = e.fx0 + d * (k * k * (3 - 2 * k)); e.alt = MAL_FLYH * Math.sin(Math.PI * Math.min(1, k * 1.05)) + 4 * Math.sin(e.mt / 5);
    e.alt = Math.max(0, e.alt); e.f = Math.sign(d) || e.f;
    if (e.mt % 14 === 0) SFX.wing();
  }
  if (nm === "fly" && i !== 1) e.alt = Math.max(0, i === 0 ? e.alt : 0);
}

function malBegin(e, name) {
  const M = MAL_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.whiff = 0; e.pull = 0; e.pfx = 0;
  e.f = Math.sign(p.x - e.x) || e.f;
  if (name === "fly") {                                                       // choose a far spot, not on top of the other devils
    const cand = [p.x - 260, p.x + 260, p.x - 190, p.x + 190, LW * 0.2, LW * 0.8].map(malClamp)
      .filter(x => Math.abs(x - p.x) > 150 && Math.abs(x - e.x) > 70 && !en.some(o => o !== e && o.mal && !o.dead && Math.abs(o.x - x) < 60));
    e.fx0 = e.x; e.ftx = cand.length ? cand[(R() * cand.length) | 0] : malClamp(e.x + (e.x < LW / 2 ? 260 : -260));
  }
  if (M.hit) SFX.telegraph();
  if (name === "hookslam" || name === "hookstab") { SFX.hiss(); }
  if (M.ev && M.ev[0]) M.ev[0](e);
}
function malEnd(e) {
  const nm = e.mv;
  e.mv = 0; e.wu = 0; e.gd = 0; e.rush = 0; e.pull = 0;
  if (nm === "summon") { e.rec = 30; return; }
  if (nm === "fly") { e.alt = 0; e.rec = 14; e.afterFly = 1; return; }
  e.rec = Math.round((nm === "counter" ? 20 : 34) * DIFFS[diff].attackCooldown * (e.rf ? 1.25 : 1)) + (e.whiff ? 22 : 0);
  if (R() < 0.6 && e.fcd < 200) e.flee = 1;                                    // often fly off to reposition after an attack
}

function malMove(e, dx, ch) {
  const M = MAL_M[e.mv], i = e.mi;
  const sq = M.sq[i];
  if (!sq) { malEnd(e); return; }
  const dur = Math.max(2, Math.round(M.fr[i] * e.asp));
  e.am = sq[0]; e.af = sq[2] ? (e.mt / sq[2] | 0) : sq[1];
  e.wu = (M.warn && M.warn.includes(i)) ? 2 : 0;
  malTick(e, e.mv, i);
  e.y = G - e.alt;
  const step = ++e.mt;
  if (step >= dur) {
    if (i + 1 >= M.fr.length) { malEnd(e); return; }
    e.mi = i + 1; e.mt = 0;
    if (M.ev && M.ev[e.mi]) M.ev[e.mi](e);
  }
}

// ===== Stagger =====
function malCancel(e) {
  if (e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.gd = 0; e.pfx = 0; e.rec = 40; e.rush = 0; e.pull = 0; }
  if (p.grab && p.grab.e === e) p.grab = null;
  e.alt = 0; e.fvy = 0; e.y = G;
  e.am = "stag"; e.af = (e.bt / 24 | 0) & 1;
}

// ===== AI =====
function malPick(e, ad) {
  const pool = ["hookslam", "hookslam", "hookstab", "hookstab", "hookstab"];
  if (e.gCd <= 0) pool.push("guard", "guard");
  const c = pool.filter(m => m !== e.lc);
  const m = c[(R() * c.length) | 0];
  e.lc = m;
  return m;
}

function stepMal(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.rf ? 1.15 : 1;
  if (e.gCd > 0) e.gCd--;
  if (e.fcd > 0) e.fcd--;
  // reinforcements drop in from above
  if (e.ent) {
    e.ghost = 1; e.mv = 0; e.alt = Math.max(0, e.alt - Math.min(7, 2 + (250 - e.alt) * 0.05 + 2)); e.y = G - e.alt;
    e.am = "fly"; e.af = (e.bt / 5 | 0) % 4; e.f = Math.sign(p.x - e.x) || e.f;
    if (e.bt % 12 === 0) SFX.wing();
    if (e.alt <= 0) { e.ent = 0; e.ghost = 0; e.rec = 30; e.am = "crouch"; e.af = 1; SFX.land(); sh = Math.max(sh, 8); burst(e.x, G - 4, 12, MAL_C.dust); }
    return;
  }
  if (e.mv) { malMove(e, dx, ch); return; }

  e.wu = 0; e.gd = 0; e.alt = 0; e.y = G; e.f = Math.sign(dx) || e.f;
  // near death: the first Malacoda calls for help
  if (!e.rf && !e.sum && e.hp <= e.mh * 0.15) { malBegin(e, "summon"); malMove(e, dx, ch); return; }
  // fly off to reposition: after attacks, when pinned too close for too long, or just now and then
  if (e.flee || (e.fcd <= 0 && e.rec <= 0) || (e.crowd > 90 && e.fcd < 150)) {
    e.flee = 0; e.crowd = 0; e.fcd = 210 + ((R() * 120) | 0);
    malBegin(e, "fly"); malMove(e, dx, ch); return;
  }
  e.crowd = ad < 62 ? (e.crowd || 0) + 1 : 0;
  // restless movement: strafe, back off or close in, never stand still
  const sp = e.sp * 1.5 * ch;
  if (--e.sw <= 0) { e.dir = -e.dir; e.sw = 36 + ((R() * 60) | 0); }
  let vx = 0, want = 120 + (e.dir > 0 ? 30 : -10);
  if (ad < want - 30) vx = -e.f * sp; else if (ad > want + 40) vx = e.f * sp * 1.1; else vx = e.dir * e.f * sp * 0.9;
  e.x = malClamp(e.x + vx);
  e.am = "walk"; e.af = (e.bt / 6 | 0) % 6;
  if (e.afterFly) { e.afterFly = 0; if (R() < 0.6) e.rec = 0; }
  if (e.rec > 0) { e.rec--; return; }
  const nm = malPick(e, ad), M = MAL_M[nm];
  if (malBusy(e) >= 2) { e.rec = 18; return; }
  if (M.gap && ad > M.gap && ++e.apT < 160) {
    e.x = malClamp(e.x + e.f * e.sp * 2.4 * ch); e.am = "run"; e.af = (e.bt / 4 | 0) % 4; e.lc = ""; e.rec = 0; return;
  }
  e.apT = 0;
  malBegin(e, nm); malMove(e, dx, ch);
}

// ===== Death: he staggers, drops to his knees and collapses; the body smoulders on the floor =====
function malDeath(e) {
  if (p.grab && p.grab.e === e) p.grab = null;
  pj = pj.filter(o => o.ge !== e);
  malDead.push({ x: e.x, alt: e.alt || 0, f: e.f, t: 0, vy: 0, rf: e.rf, parts: [] });
  SFX.roar(); hitstop = Math.max(hitstop, 6); sh = Math.max(sh, 8);
}
function stepMalDead() {
  for (const z of malDead) {
    z.t++;
    if (z.alt > 0) { z.vy += 0.5; z.alt = Math.max(0, z.alt - z.vy); if (z.alt <= 0) { SFX.land(); sh = Math.max(sh, 8); burst(z.x, G - 4, 10, MAL_C.dust); } }
    if (z.t === 40 || z.t === 70) { sh = Math.max(sh, 4); burst(z.x, G - 8, 8, MAL_C.fireD); }
    if (z.t > 60 && z.t % 9 === 0 && z.t < 360) z.parts.push({ x: z.x + (R() - 0.5) * 30, y: G - 6, vx: (R() - 0.5) * 0.3, vy: -0.5 - R() * 0.6, l: 40, c: R() < 0.5 ? MAL_C.fire : MAL_C.fireD, s: 1 });
    for (const q of z.parts) { q.x += q.vx; q.y += q.vy; q.l--; }
    z.parts = z.parts.filter(q => q.l > 0);
  }
}
function drawMalDead() {
  for (const z of malDead) {
    let pose = "stag", fi = 0;
    if (z.alt > 0) pose = "fly"; else if (z.t > 36) pose = "dead";
    const s = mkMal(pose, z.alt > 0 ? (z.t / 5 | 0) : fi);
    X.fillStyle = "rgba(40,6,10,0.35)"; X.beginPath(); X.ellipse(z.x, G - 1, 22, 3, 0, 0, 7); X.fill();
    dsMal(s, z.x, G - z.alt + (pose === "dead" ? 0 : 0), z.f, MAL_K);
    for (const q of z.parts) { X.globalAlpha = Math.max(0, Math.min(1, q.l / 20)); X.fillStyle = q.c; X.fillRect(q.x | 0, q.y | 0, q.s, q.s); }
    X.globalAlpha = 1;
  }
}

// ===== Effects drawn with the boss =====
function malFx(e, y) {
  if (e.alt > 6) { X.save(); X.globalAlpha = Math.max(0.12, 0.4 - e.alt / 300); X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, 16, 3, 0, 0, 7); X.fill(); X.restore(); }
  // the parry tell: a ring, a spark and a PARRY tag whenever he raises his guard
  if (e.mv === "guard") {
    const act = e.mi === 1, pul = 1 + 0.1 * Math.sin(tm / 2), a = e.mi === 0 ? 0.55 + 0.4 * ((tm >> 1) & 1) : 0.9;
    X.save(); X.translate(e.x + e.f * 6, y - 28); X.scale(pul, pul);
    X.globalAlpha = a; X.strokeStyle = act ? "#ffe9a0" : "#ff9a3a"; X.lineWidth = 2;
    X.beginPath(); X.arc(0, 0, 20, 0, 7); X.stroke();
    X.lineWidth = 1; X.beginPath(); X.arc(0, 0, 25, e.f > 0 ? -1.2 : Math.PI - 1.2, e.f > 0 ? 1.2 : Math.PI + 1.2); X.stroke();
    X.restore();
    X.save(); X.textAlign = "center"; X.font = "bold 8px Cinzel,Georgia,serif"; X.fillStyle = act ? "#ffe9a0" : "#ff9a3a"; X.globalAlpha = e.mi === 0 ? 0.6 + 0.4 * ((tm >> 1) & 1) : 1;
    X.fillText(e.mi === 0 ? "! PARRY !" : "PARRY!", e.x, y - 66); X.restore();
  }
  if (e.mv === "hookslam" && e.mi === 0) {                // the rush line
    X.save(); X.globalAlpha = 0.14 + 0.1 * Math.sin(tm / 2); X.fillStyle = "#ff6a3a";
    const x0 = e.f > 0 ? e.x : e.x - Math.abs(p.x - e.x), w = Math.abs(p.x - e.x);
    X.fillRect(x0, G - 3, w, 3); X.restore();
  }
  if ((e.mv === "hookslam" && e.mi === 0) || (e.mv === "hookstab" && e.mi === 0)) {   // hook reach
    X.save(); X.globalAlpha = 0.16 + 0.12 * Math.sin(tm / 2); X.strokeStyle = MAL_C.bone; X.lineWidth = 1.2;
    X.beginPath(); X.arc(e.x, G - 28, MAL_HOOK, e.f > 0 ? -0.9 : Math.PI - 0.5, e.f > 0 ? 0.5 : Math.PI + 0.9); X.stroke(); X.restore();
  }
  if (e.mv === "hookstab" && e.mi === 3) {                // tail stab reach
    X.save(); X.globalAlpha = 0.2 + 0.15 * Math.sin(tm / 2); X.strokeStyle = "#ff4a4a"; X.lineWidth = 1.5;
    X.beginPath(); X.moveTo(e.x, G - 3); X.lineTo(e.x + e.f * (MAL_HOOK - 2), G - 3); X.stroke(); X.restore();
  }
  if (e.mv === "counter" && e.mi === 0) {                 // the tail around Dante
    X.save(); X.strokeStyle = MAL_C.tail; X.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) { X.beginPath(); X.ellipse(p.x, p.y - 12 - i * 11, 9, 3.2, 0, 0, 7); X.stroke(); }
    X.restore();
  }
  if (e.mv === "counter" && e.mi >= 2 && e.mi <= 3) {     // fireball charge glow
    X.save(); X.globalAlpha = 0.35 + 0.2 * Math.sin(tm / 2); X.fillStyle = MAL_C.fire; X.beginPath(); X.arc(e.x - e.f * 2, y - 40, 8, 0, 7); X.fill(); X.restore();
  }
  if (e.mv === "summon") {                                // red sigil under his feet
    X.save(); X.globalAlpha = 0.5; X.strokeStyle = "#ff4a3a"; X.lineWidth = 1.5;
    X.beginPath(); X.ellipse(e.x, G - 2, 26 + Math.sin(tm / 3) * 3, 5, 0, 0, 7); X.stroke(); X.restore();
  }
  if (e.stagger > 0) {
    const bw = 30, bx = (e.x - bw / 2) | 0, by = (y - 70) | 0;
    X.fillStyle = "#000"; X.fillRect(bx - 1, by - 1, bw + 2, 4);
    X.fillStyle = "#ffd86a"; X.fillRect(bx, by, bw * Math.min(1, e.stagger / (e.sgMax || e.stagger)), 2);
    e.sgMax = Math.max(e.sgMax || 0, e.stagger);
  } else e.sgMax = 0;
}
