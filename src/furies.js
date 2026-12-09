// ===== The Furies of Heresy: Megaera (trial 5), Tisiphone & Alecto (trial 10) =====
// Winged, snake-haired sisters drawn after Aaron's designs: Megaera (purple eyes, bat wings), Tisiphone (red eyes, feathered wings,
// fire), Alecto (gold eyes, bone wings, poison, cannot fly). Each is slightly larger than Dante.
// e.fur = 1 Megaera, 2 Tisiphone, 3 Alecto. e.alt = height above the floor (e.y = G - e.alt).
//
// Moves (table-driven like Minos, see FU_M):
//   bite    a lunge, then one snake on her body bites. Parry (staggers her) or dodge. Tisiphone and Alecto add burning.
//   carry   she flies up, swoops, grabs Dante and carries him into the air while her snakes bite. Dodge only (roll or jump);
//           once caught, mash attack to break free. Failing ends with Dante thrown to the floor. Tisiphone adds burning.
//   volley  8 fast spreading bolts (purple for Megaera, fire for Tisiphone). Dodge, or parry to reflect them.
//   pierce  (Alecto) a lunge and a stab with a bone wing. Parry or dodge. A hit poisons Dante for 4 seconds.
// Flight: Megaera takes off at half health, Tisiphone flies from the start. In the air they cannot be hit by melee;
//   parrying two of their bolts back knocks them out of the sky (stagger) and they fight on the ground for a while.
// Alecto blocks Dante's attacks with her wings while she is not attacking. A small guard bar drains with each block;
//   when it empties her guard breaks and she is staggered.
// Deaths: Megaera bursts into ash; Tisiphone ignites, sinks to her knees and crumbles to dust; Alecto collapses and melts.

const FU_K = 1.0;              // draw scale (64-unit sprite, about 1.3 times Dante's height)
const FU_FLY = 105;            // flight height: out of reach of a jump
const FU_BURN = 180, FU_PSN = 240;
const FU_NAMES = ["", "Megaera", "Tisiphone", "Alecto"];
const FU_C = [
  null,
  { sk: "#5f4a5d", skd: "#402f40", hair: "#2a1d29", sn: "#261a25", snh: "#45313f", eye: "#c36bff", w: "#3a2737", wd: "#1f141d", wb: "#5a4458", bolt: "#b061ff", lt: "#ecd2ff" },
  { sk: "#5e4549", skd: "#3f2b2f", hair: "#2a1a1d", sn: "#29171a", snh: "#4b2c31", eye: "#ff3b30", w: "#4b3539", wd: "#2c1d20", wb: "#6a4c50", bolt: "#ff7a26", lt: "#ffd36a" },
  { sk: "#7b6d69", skd: "#574b48", hair: "#2c2224", sn: "#2b2022", snh: "#4a3a39", eye: "#eab040", w: "#3b302d", wd: "#241c1a", wb: "#cdbb9c", bolt: "#a6b03a", lt: "#e8e0a0" }
];
const FU_CHAR = { sk: "#2b1d1b", skd: "#1b1110", hair: "#140c0c", sn: "#160d0d", snh: "#2a1a18", eye: "#ff8a2a", w: "#241816", wd: "#120a0a", wb: "#3a2622", bolt: "#ff7a26", lt: "#ffd36a" };

let furDead = [];

// ===== Sprite =====
// q: fl wing raise (-1 down .. 1 up), lean (upper body shift), cr crouch, arm (0 hang, 1 reach, 2 raised, 3 carry), snk snake strike (0..1),
//    stab bone-wing thrust (0..1, Alecto), wrap wings folded in front (block), kn kneel, flt floating legs, lg stride (-1..1), wg wiggle seed.
const FU_P = {
  idle: [{ fl: 1, flt: 1, wg: 0 }, { fl: 0.35, flt: 1, wg: 1 }, { fl: -0.6, flt: 1, wg: 2 }, { fl: 0.2, flt: 1, wg: 3 }],
  walk: [{ fl: 0.1, lg: -1, wg: 0 }, { fl: 0, lg: 0, wg: 1 }, { fl: 0.1, lg: 1, wg: 2 }, { fl: 0, lg: 0, wg: 3 }],
  fly: [{ fl: 1, flt: 1, wg: 0 }, { fl: -0.1, flt: 1, wg: 1 }, { fl: -1, flt: 1, wg: 2 }, { fl: 0.1, flt: 1, wg: 3 }],
  lunge: [{ cr: 1, fl: 0.9, lean: -2, wg: 0 }, { lean: 5, arm: 1, fl: -0.8, flt: 1, wg: 1 }, { lean: 6, arm: 1, fl: -0.3, flt: 1, wg: 2 }],
  bite: [{ lean: -1, snk: 0.15, fl: 0.5, wg: 0 }, { lean: 3, snk: 1, arm: 1, fl: -0.5, wg: 1 }, { lean: 1, snk: 0.4, fl: 0.2, wg: 2 }],
  cast: [{ arm: 2, fl: 0.7, lean: -1, wg: 0 }, { arm: 1, fl: -0.6, lean: 3, wg: 1 }, { arm: 1, fl: 0.1, lean: 1, wg: 2 }],
  carry: [{ arm: 3, fl: 1, flt: 1, wg: 0 }, { arm: 3, fl: -0.8, flt: 1, wg: 2 }],
  stab: [{ wrap: 0.4, lean: -3, cr: 0.6, wg: 0 }, { stab: 1, lean: 5, arm: 1, wg: 1 }, { stab: 0.45, lean: 2, wg: 2 }],
  block: [{ wrap: 1, cr: 0.3, wg: 0 }],
  hurt: [{ lean: -3, fl: 0.6, wg: 1 }, { lean: -4, fl: -0.5, cr: 0.4, wg: 3 }],
  kneel: [{ kn: 1, fl: -1, lean: 2, arm: 0, wg: 2 }],
  slump: [{ kn: 1, lean: -4, fl: -1, wg: 3 }]
};

function furWing(c, C, sk, ax, ay, side, r) {
  const th = 0.3 + r * 0.5, ex = ax + side * 11 * Math.cos(th), ey = ay - 11 * Math.sin(th) - 2;
  const tips = [0, 1, 2, 3].map(i => {
    const ph = th - 0.35 - i * 0.5, L = sk === 2 ? 15 - i * 0.8 : 13 - i;
    return [ex + side * L * Math.cos(ph) * 0.95, ey - L * Math.sin(ph)];
  });
  if (sk === 2) {
    // Tisiphone: layered feathers fanning down from the arm
    for (let i = 0; i < 7; i++) {
      const u = i / 6, bx = ax + (ex - ax) * Math.min(1, u * 1.6) + (u > 0.6 ? side * (u - 0.6) * 6 : 0), by = ay + (ey - ay) * Math.min(1, u * 1.6);
      const ang = th - 1.4 - u * 0.8, L = 9 + u * 9;
      const tx = bx + side * L * Math.cos(ang), ty = by - L * Math.sin(ang);
      pg(c, i % 2 ? C.w : C.wd, bx - side * 1.2, by, bx + side * 1.4, by - 1, tx + side * 0.6, ty, tx - side * 1.6, ty - 0.6);
      ln(c, bx, by, tx, ty, 0.7, C.wb);
    }
    ln(c, ax, ay, ex, ey, 1.6, C.wd);
    return;
  }
  // Megaera (bat) and Alecto (bone): membrane between the fingers
  pg(c, sk === 3 ? C.w : C.wd, ax, ay + 1, ex, ey, tips[0][0], tips[0][1], tips[1][0], tips[1][1], tips[2][0], tips[2][1], tips[3][0], tips[3][1], ax + side * 2, ay + 9);
  if (sk === 1) pg(c, C.w, ax, ay + 2, ex, ey + 1, tips[1][0], tips[1][1], tips[2][0], tips[2][1], ax + side * 2, ay + 8);
  const bone = sk === 3 ? C.wb : C.wb, bw = sk === 3 ? 1.3 : 0.9;
  ln(c, ax, ay, ex, ey, bw + 0.5, bone);
  for (const t of tips) ln(c, ex, ey, t[0], t[1], bw, bone);
  if (sk === 3) { ln(c, ex, ey, ex + side * 2, ey - 3, 1, bone); rc(c, "#efe3c8", ex - 0.5, ey - 0.5, 1, 1); } // claw spur
}

function furSnake(c, C, pts, w, head) {
  c.strokeStyle = C.sn; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i + 3 < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
  c.stroke();
  c.strokeStyle = C.snh; c.lineWidth = Math.max(0.6, w * 0.3); c.beginPath(); c.moveTo(pts[0], pts[1] - w * 0.25);
  for (let i = 2; i + 3 < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1] - w * 0.25, pts[i + 2], pts[i + 3] - w * 0.25);
  c.stroke();
  c.lineCap = "butt";
  if (head) {
    const n = pts.length, hx = pts[n - 2], hy = pts[n - 1];
    c.fillStyle = C.sn; c.beginPath(); c.ellipse(hx, hy, w * 0.85, w * 0.65, 0, 0, 7); c.fill();
    rc(c, C.eye, hx + 0.2, hy - 0.5, 1, 1);
  }
}

function mkFur(sk, pose, fr, charred = 0) {
  const tab = FU_P[pose] || FU_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi];
  return spr("FU" + sk + pose + fi + (charred ? "c" : ""), c => {
    const C = charred ? FU_CHAR : FU_C[sk];
    const cx = 32, kn = q.kn || 0, cr = q.cr || 0, lean = q.lean || 0, wg = q.wg || 0;
    const hipY = 40 + cr * 3 + kn * 10, shY = hipY - 16, bx = cx + lean * 0.5, hx = bx + 0.6 + lean * 0.15, hy = shY - 6;
    const r = q.fl ?? 0;
    // wings behind the body
    if (!q.wrap) { furWing(c, C, sk, bx - 2, shY + 2, -1, r); furWing(c, C, sk, bx + 2, shY + 2, 1, r * 0.92); }
    else if (q.wrap < 1) { furWing(c, C, sk, bx - 2, shY + 2, -1, -0.6); }
    // legs
    const legW = 2.6;
    let f1, f2, k1, k2;
    if (kn) { k1 = [cx + 5, hipY + 8]; f1 = [cx - 5, 61]; k2 = [cx + 2, hipY + 9]; f2 = [cx - 7, 61]; }
    else if (q.flt) { k1 = [cx - 1, hipY + 10]; f1 = [cx - 3, 59]; k2 = [cx + 2, hipY + 11]; f2 = [cx + 1, 61]; }
    else { const s = q.lg || 0; k1 = [cx - 1 - s * 2, hipY + 11]; f1 = [cx - 3 - s * 4, 62]; k2 = [cx + 1 + s * 2, hipY + 11]; f2 = [cx + 3 + s * 4, 62]; }
    ln(c, bx - 1.5, hipY, k1[0], k1[1], legW, C.skd); ln(c, k1[0], k1[1], f1[0], f1[1], legW - 0.5, C.skd);
    ln(c, bx + 1.5, hipY, k2[0], k2[1], legW, C.sk); ln(c, k2[0], k2[1], f2[0], f2[1], legW - 0.5, C.sk);
    // torso
    pg(c, C.sk, bx - 4, shY, bx + 4, shY, bx + 2.6, shY + 9, bx + 3.8, hipY + 1, bx - 3.8, hipY + 1, bx - 2.6, shY + 9);
    pg(c, C.skd, bx - 4, shY, bx - 2, shY, bx - 1.4, shY + 9, bx - 2.4, hipY + 1, bx - 3.8, hipY + 1, bx - 2.6, shY + 9);
    // arms
    const arm = q.arm || 0;
    const back = [bx - 4, shY + 1], front = [bx + 4, shY + 1];
    const hb = arm === 2 ? [bx - 6, shY - 7] : arm === 3 ? [bx + 6, hipY + 3] : [bx - 6, hipY + 1];
    const hf = arm === 1 ? [bx + 13, shY + 4] : arm === 2 ? [bx + 7, shY - 9] : arm === 3 ? [bx + 9, hipY + 2] : [bx + 6, hipY];
    ln(c, back[0], back[1], (back[0] + hb[0]) / 2 - 1, (back[1] + hb[1]) / 2, 1.6, C.skd); ln(c, (back[0] + hb[0]) / 2 - 1, (back[1] + hb[1]) / 2, hb[0], hb[1], 1.4, C.skd);
    // snakes coiling around the body (as in the art)
    furSnake(c, C, [bx + 4, shY + 1, bx - 6, shY + 5, bx - 3, shY + 9, bx + 6, shY + 12, bx + 2, hipY + 2, bx - 6, hipY + 6, bx - 2, hipY + 12, bx + 5, hipY + 15, cx + 2, hipY + 19], 2.4, 0);
    furSnake(c, C, [bx - 4, hipY - 2, bx - 9, hipY + 1, bx - 8, hipY + 6 + Math.sin(wg) * 1.5], 1.8, 1);
    if (!kn) furSnake(c, C, [cx + 1, hipY + 16, cx + 7, hipY + 18, cx + 8, hipY + 21 + Math.cos(wg) * 1.5], 1.6, 1);
    // the striking snake
    if (q.snk) {
      const L = 4 + 16 * q.snk, sy = shY + 10;
      furSnake(c, C, [bx + 2, sy, bx + 2 + L * 0.5, sy - 3, bx + 2 + L, sy - 1], 2.2, 1);
      if (q.snk > 0.6) { const tx = bx + 2 + L; ln(c, tx + 1, sy - 2, tx + 3, sy - 3, 0.8, C.sn); ln(c, tx + 1, sy, tx + 3, sy + 1, 0.8, C.sn); rc(c, "#efe3c8", tx + 2, sy - 1, 1, 1); }
    }
    // front arm over the coils
    ln(c, front[0], front[1], (front[0] + hf[0]) / 2 + 1, (front[1] + hf[1]) / 2, 1.7, C.sk); ln(c, (front[0] + hf[0]) / 2 + 1, (front[1] + hf[1]) / 2, hf[0], hf[1], 1.5, C.sk);
    rc(c, C.sk, hf[0] - 0.8, hf[1] - 0.8, 1.8, 1.8);
    // Alecto's bone wing thrust forward
    if (q.stab) {
      const L = 6 + 18 * q.stab, sx = bx + 2, sy = shY + 2;
      ln(c, sx, sy, sx + L, sy + 3, 1.8, C.wb); ln(c, sx + L * 0.6, sy + 2, sx + L * 0.75, sy - 2, 1, C.wb);
      pg(c, "#efe3c8", sx + L, sy + 1.6, sx + L + 4, sy + 3.4, sx + L, sy + 4.4);
    }
    // neck and head
    ln(c, hx, hy + 3, bx + 0.4, shY, 1.8, C.sk);
    c.fillStyle = C.sk; c.beginPath(); c.ellipse(hx, hy, 3.2, 3.6, 0, 0, 7); c.fill();
    c.fillStyle = C.hair; c.beginPath(); c.ellipse(hx - 1, hy - 1.2, 3.4, 3.2, 0, Math.PI * 0.85, Math.PI * 2.05); c.fill();
    rc(c, C.eye, hx + 0.8, hy - 0.4, 1.2, 1); rc(c, C.eye, hx + 2.4, hy - 0.4, 0.9, 1);
    // hair snakes
    for (let i = 0; i < 9; i++) {
      const a = -2.75 + i * 0.29, w0 = Math.sin(wg * 1.7 + i * 1.3);
      const sx = hx + Math.cos(a) * 3, sy = hy + Math.sin(a) * 3.2;
      const mx = sx + Math.cos(a) * 3 + w0 * 1.6, my = sy + Math.sin(a) * 3 - 1;
      const ex = sx + Math.cos(a + w0 * 0.4) * 6.5, ey = sy + Math.sin(a + w0 * 0.4) * 6 - 0.5;
      furSnake(c, C, [sx, sy, mx, my, ex, ey], 1.3, 1);
    }
    // wings folded in front (block)
    if (q.wrap) {
      const s = q.wrap;
      for (const side of [1, -1]) {
        const ax = bx + side * 2, ay = shY;
        pg(c, C.w, ax, ay - 2, bx + side * 8 + 4 * s, shY + 6, bx + side * 3 + 3 * s, hipY + 10 * s, bx + 2 * s, hipY + 4);
        ln(c, ax, ay - 2, bx + side * 8 + 4 * s, shY + 6, 1.3, C.wb); ln(c, bx + side * 8 + 4 * s, shY + 6, bx + side * 3 + 3 * s, hipY + 10 * s, 1.2, C.wb);
      }
    }
    return [32, 34];
  });
}

// ===== AI =====
const furClamp = x => Math.max(40, Math.min(LW - 40, x));
const furDm = (e, m) => e.dm * m;
const furAir = e => (e.alt || 0) > 40;

const FU_M = {
  bite: { sq: [["bite", 0], ["lunge", 1], ["bite", 1], ["bite", 2]], fr: [26, 10, 7, 26], hit: 2, mv: [0, 4.6, 0.6, 0], al: [6, 6, null, null], as: [4, 6, 0, 0],
    gap: 80, ev: { 2: e => furBite(e) } },
  carry: { sq: [["fly", 0, 4], ["fly", 0, 3], ["lunge", 1], ["carry", 0, 6], ["fly", 0, 4], ["fly", 0, 5]], fr: [30, 20, 16, 1, 22, 26], warn: [0, 1], hit: 3, hold: 3, lock: 2,
    mv: [0, 0, "sx", 0, 0, 0], al: [80, 80, 14, 95, 80, null], as: [3, 3, 7, 1.4, 2, 2], gap: 320,
    tick: (e, i) => { if (i <= 1) { const tx = p.x - e.f * 95; e.x = furClamp(e.x + Math.max(-3, Math.min(3, (tx - e.x) * 0.08))); } if (i === 3 && p.grab && p.grab.e === e) e.x = furClamp(e.x - e.f * 0.6); },
    ev: { 0: e => { SFX.wing(); }, 1: e => { SFX.screech(e.fur); }, 2: e => { e.sx = Math.max(-8, Math.min(8, (p.x - e.x) / 15)); SFX.wing(); }, 3: e => furCarry(e) } },
  volley: { sq: [["cast", 0], ["cast", 1], ["cast", 2]], fr: [30, 8, 26], hit: 1, lock: 1, gap: 0, ev: { 0: e => SFX.hiss(), 1: e => furVolley(e) } },
  pierce: { sq: [["stab", 0], ["lunge", 1], ["stab", 1], ["stab", 2]], fr: [28, 10, 7, 28], hit: 2, mv: [0, 5, 0.5, 0], gap: 84, ev: { 2: e => furPierce(e) } },
  rise: { sq: [["fly", 0, 3]], fr: [44], hit: 0, al: [FU_FLY], as: [3], ev: { 0: e => SFX.wing() } }
};

function furInit(e, sk) {
  const fur = sk === 1 ? 2 : sk === 2 ? 3 : 1;
  Object.assign(e, {
    fur, w: 26, h: 58, mv: 0, cmb: [], cn: 0, rec: fur === 3 ? 120 : 70, am: "idle", af: 0, apT: 0, lc: "",
    alt: fur === 1 ? 6 : 0, fvy: 0, parN: 0, down: 0, flyOn: fur === 2 ? 1 : 0, sx: 0, grd: 100, blk: 0, blkT: 0, asp: 1, mhit: 0, whiff: 0
  });
  if (fur === 2) e.alt = FU_FLY;
  e.bossName = FU_NAMES[fur];
  e.y = G - e.alt;
}

function furInterrupt(e, d) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 60;
  staggerBoss(e, d);
  say("Parried! " + FU_NAMES[e.fur] + " staggers!");
}

// One strike in front of her. Returns 1 if Dante was hurt.
function furStrike(e, reach, mult, np) {
  const dx = p.x - e.x;
  if (p.hp <= 0 || dx * e.f < -16 || Math.abs(dx) > reach || Math.abs(p.y - e.y) > 46) return 0;
  const parried = !np && p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(furDm(e, mult), Math.sign(dx) || e.f, np ? { np: 1, inv: 12 } : undefined);
  if (parried) furInterrupt(e, furDm(e, mult));
  return p.hp < hp0 ? 1 : 0;
}

function furBurn(e) {
  if (!(p.brn > 0)) say(FU_NAMES[e.fur] + "’s fire sets you burning!");
  p.brn = FU_BURN; p.brnD = Math.max(1, Math.round(furDm(e, 0.07)));
  SFX.fire();
}

// Attack: lunge + snake bite (all three)
function furBite(e) {
  SFX.hiss();
  burst(e.x + e.f * 20, e.y - 30, 5, FU_C[e.fur].snh);
  if (furStrike(e, 58, 1.0, 0) && e.fur >= 2 && p.hp > 0) furBurn(e);
}

// Alecto: bone-wing stab. Poisons for 4 seconds.
function furPierce(e) {
  SFX.hit(true, false);
  burst(e.x + e.f * 26, e.y - 36, 6, FU_C[3].wb);
  if (furStrike(e, 64, 0.9, 0) && p.hp > 0) {
    if (!(p.psn > 0)) say("Alecto’s bone wing poisons you!");
    p.psn = FU_PSN; p.psnD = Math.max(1, Math.round(furDm(e, 0.08)));
    burst(p.x, p.y - 22, 10, FU_C[3].bolt);
  }
}

// 8 fast bolts spreading out toward Dante. Parry reflects them.
function furVolley(e) {
  const sx = e.x + e.f * 10, sy = e.y - 36, ta = Math.atan2((p.y - 22) - sy, p.x - sx);
  SFX.cast(e.fur === 2 ? "fire" : "verse"); if (e.fur === 2) SFX.fire();
  for (let i = 0; i < 8; i++) {
    const a = ta + (i - 3.5) * 0.13, v = 4.6;
    pj.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dm: furDm(e, 0.42), l: 150, rw: 7, pk: "fbolt", sk: e.fur, fu: e, brn: e.fur === 2 ? 1 : 0 });
  }
  burst(sx, sy, 10, FU_C[e.fur].bolt);
}

// The swoop ends in a grab. Only a dodge avoids it (roll i-frames, a jump, or distance); a parry window does not help.
function furCarry(e) {
  const dx = p.x - e.x;
  if (Math.abs(dx) < 46 && Math.abs(p.y - e.y) < 52 && p.inv <= 0 && p.hp > 0 && !p.grab) {
    p.grab = { e, fur: 1, t: 0, prog: 0, max: 240, gain: 9, decay: 0.32, taps: 0, pop: 0 };
    p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0; p.hs = 0;
    SFX.hurt(); SFX.screech(e.fur); sh = Math.max(sh, 8); hitstop = Math.max(hitstop, 4);
    burst(p.x, p.y - 22, 12, FU_C[e.fur].snh);
    say(FU_NAMES[e.fur] + " seizes you and takes to the air!");
  } else { e.whiff = 1; e.mi = 4; e.mt = 0; }
}

// Every frame while Dante is carried: he hangs from her claws, her snakes bite, and mashing attack breaks free.
function stepFurGrab(g, e) {
  if (e.mv !== "carry") { p.grab = null; return 0; }
  p.vx = 0; p.vy = 0; p.atk = 0; p.roll = 0; p.guard = 0; p.parry = 0; p.plunge = 0; p.hs = 0; p.jbuf = 0; p.inv = 0;
  p.x = Math.max(8, Math.min(LW - 8, e.x + e.f * 5)); p.y = Math.min(G, e.y + 36); p.f = -e.f;
  if (g.pop > 0) g.pop--;
  if (prAct("atk")) { g.prog += g.gain; g.taps++; g.pop = 5; SFX.ui(); burst(p.x, p.y - 22, 3, FU_C[e.fur].eye); }
  g.prog = Math.max(0, g.prog - g.decay);
  if (g.t % 45 === 30) {
    SFX.hiss();
    hurt(furDm(e, 0.18), 0, { np: 1, kb: 0, inv: 0 }); p.vx = 0; p.vy = 0; p.hs = 0; p.inv = 0;
    burst(p.x, p.y - 30, 4, FU_C[e.fur].snh);
    if (e.fur === 2 && p.hp > 0) furBurn(e);
    if (p.hp <= 0) { p.grab = null; return 0; }
  }
  if (g.prog >= 100) {
    p.grab = null; p.inv = 60; p.vx = -e.f * 2.5; p.vy = 1; p.hs = 6;
    e.mi = 4; e.mt = 0; e.rec = 50;
    say("You tear free of " + FU_NAMES[e.fur] + "!");
    SFX.parry(); sh = 6; hitstop = 4;
    burst(p.x, p.y - 20, 16, FU_C[e.fur].eye);
    return 0;
  }
  if (g.t >= g.max) {
    p.grab = null; p.inv = 0;
    hurt(furDm(e, 1.1), e.f, { np: 1, kb: 0.4, inv: 20 });
    p.vy = 7; p.hs = Math.max(p.hs, 20);
    say(FU_NAMES[e.fur] + " hurls you to the ground!");
    SFX.roar(); sh = 10;
    e.mi = 4; e.mt = 0;
    return 0;
  }
  return 1;
}

function furPick(e, ad) {
  const fly = e.flyOn && !(e.down > 0);
  let pool;
  if (e.fur === 3) pool = [["pierce", 5], ["bite", 4]];
  else if (fly) pool = [["volley", 6], ["carry", 2.5], ["bite", e.fur === 2 ? 1.5 : 1]];
  else pool = [["bite", 4], ["carry", 3], ["volley", 3]];
  pool = pool.filter(x => !(x[0] === e.lc && e.lc2 === e.lc));
  let tot = 0; for (const x of pool) tot += x[1];
  let r = R() * tot, pick = pool[0][0];
  for (const x of pool) { r -= x[1]; if (r <= 0) { pick = x[0]; break; } }
  e.lc2 = e.lc; e.lc = pick;
  const out = [pick];
  if (e.rg && R() < 0.45) out.push(e.fur === 3 ? (pick === "pierce" ? "bite" : "pierce") : (pick === "volley" ? "bite" : "volley"));
  return out;
}

function furBegin(e, name) {
  const M = FU_M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.whiff = 0; e.chain = e.cn > 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function furEnd(e) {
  e.mv = 0; e.wu = 0;
  e.cn = (e.cn || 0) + 1;
  if (!e.cmb.length) { e.cn = 0; e.rec = Math.round((e.fur === 2 ? 74 : 58) * (e.rg ? 0.7 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 30 : 0); }
}

function furMove(e, dx, ch) {
  const M = FU_M[e.mv], i = e.mi, hit = M.hit || 0;
  const held = M.hold === i;
  const dur = held ? ((p.grab && p.grab.e === e) ? 1e9 : 0) : Math.max(2, Math.round(M.fr[i] * e.asp * (e.chain && i < hit ? 0.8 : 1)));
  if (i < (M.lock ?? hit)) e.f = Math.sign(dx) || e.f;
  const sq = M.sq[i];
  if (!sq) { furEnd(e); return; }
  e.am = sq[0]; e.af = sq[2] ? (e.mt / sq[2] | 0) : sq[1];
  e.wu = (M.warn ? M.warn.includes(i) : i < hit) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v === "sx") e.x = furClamp(e.x + e.sx * ch);
  else if (v) e.x = furClamp(e.x + e.f * v * ch);
  const al = M.al && M.al[i];
  if (al != null && e.fur !== 3) { const sp = (M.as && M.as[i]) || 3, d = al - e.alt; e.alt += Math.max(-sp, Math.min(sp, d)); }
  if (M.tick) M.tick(e, i);
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) furEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}

// Knocked out of the sky by two reflected bolts.
function furGround(e) {
  e.parN = 0; e.down = 420;
  staggerBoss(e, furDm(e, 1.3));
  say(FU_NAMES[e.fur] + " is knocked out of the sky!");
  SFX.screech(e.fur); sh = Math.max(sh, 8);
  burst(e.x, e.y - 30, 18, FU_C[e.fur].eye);
}

// Called every frame of a stagger (via cancelBossMove): drop whatever she was doing and fall if airborne.
function furCancel(e) {
  if (e.mv) { e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 36; }
  if (p.grab && p.grab.e === e) p.grab = null;
  if (e.alt > 0 && e.fur !== 3) {
    e.fvy += 0.45; e.alt = Math.max(0, e.alt - e.fvy);
    if (e.alt <= 0) { e.fvy = 0; SFX.land(); sh = Math.max(sh, 5); burst(e.x, G - 4, 10, "#5a4a4a"); }
  } else e.fvy = 0;
  e.y = G - e.alt;
}

function stepFur(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = (e.rg ? 0.85 : 1) * (e.fur === 2 ? 1.2 : 1);
  if (e.blk > 0) e.blk--;
  if (e.blkT > 0) e.blkT--; else if (e.grd < 100) e.grd = Math.min(100, e.grd + 0.35);
  if (e.fur === 1 && !e.flyOn && e.hp <= e.mh * 0.5) {
    e.flyOn = 1; e.cmb = [];
    say("Megaera takes to the air!"); SFX.screech(1); SFX.phase();
    burst(e.x, e.y - 30, 16, FU_C[1].eye);
  }
  if (e.down > 0) e.down--;
  // her reflected bolts: count the parries and steer them back to her
  for (const o of pj) {
    if (o.fu !== e || !o.ref) continue;
    if (!o.cnt) {
      o.cnt = 1;
      if (e.flyOn && furAir(e) && !(e.down > 0)) {
        e.parN++;
        fx.push({ x: e.x, y: e.y - e.h - 12, vx: 0, vy: -0.6, l: 40, c: "#ffd86a", t: e.parN + " / 2" });
        if (e.parN >= 2) furGround(e);
      }
    }
    const tx = e.x - o.x, ty = (e.y - e.h / 2) - o.y, d = Math.hypot(tx, ty) || 1, sp = Math.max(4, Math.hypot(o.vx, o.vy));
    o.vx += (tx / d * sp - o.vx) * 0.2; o.vy += (ty / d * sp - o.vy) * 0.2;
  }
  if (e.mv) { furMove(e, dx, ch); e.y = G - e.alt; return; }

  e.wu = 0; e.f = Math.sign(dx) || 1;
  const fly = e.fur !== 3 && e.flyOn && !(e.down > 0);
  // take off again once she has recovered from being grounded
  if (fly && e.alt < FU_FLY - 30 && e.rec <= 0 && !p.grab) { furBegin(e, "rise"); e.y = G - e.alt; return; }
  const baseAlt = e.fur === 3 ? 0 : fly ? FU_FLY : e.fur === 1 ? 6 : 0;
  e.alt += Math.max(-2, Math.min(2, baseAlt - e.alt));
  const walkSp = e.sp * (e.fur === 2 ? 0.9 : 1.15) * ch;
  if (e.rec > 0) {
    e.rec--;
    if (fly) { const tx = p.x + (e.x > p.x ? 130 : -130); e.x = furClamp(e.x + Math.max(-1.4, Math.min(1.4, (tx - e.x) * 0.03))); e.am = "fly"; e.af = (e.bt / 6 | 0) % 4; }
    else if (ad > 100) { e.x = furClamp(e.x + e.f * walkSp * 0.7); e.am = e.fur === 3 ? "walk" : "idle"; e.af = (e.bt / 8 | 0) % 4; }
    else { e.am = "idle"; e.af = (e.bt / 10 | 0) % 4; }
    e.y = G - e.alt + (e.fur === 3 ? 0 : Math.sin(e.bt / 14) * 1.5);
    return;
  }
  if (!e.cmb.length) { e.cmb = furPick(e, ad); e.cn = 0; }
  const nm = e.cmb[0], M = FU_M[nm];
  if (M.gap && ad > M.gap && ++e.apT < 160) {
    e.x = furClamp(e.x + e.f * walkSp * (fly ? 1.4 : 1)); e.am = fly ? "fly" : e.fur === 3 ? "walk" : "idle"; e.af = (e.bt / 7 | 0) % 4;
    e.y = G - e.alt;
    return;
  }
  e.apT = 0; e.cmb.shift();
  furBegin(e, nm);
  furMove(e, dx, ch);
  e.y = G - e.alt;
}

// From resolveAttack: returns 1 when Dante's swing does no damage (she is in the air, or Alecto blocks it with her wings).
function furBlock(e, isPlunge) {
  if (furAir(e)) return 1;
  if (e.fur !== 3 || e.stagger > 0 || e.mv || e.grd <= 0) return 0;
  if ((Math.sign(p.x - e.x) || 1) !== e.f && !isPlunge) return 0; // hit from behind
  e.grd -= p.combo === 2 || isPlunge ? 34 : 24; e.blk = 16; e.blkT = 150;
  SFX.parry(); burst(e.x + e.f * 12, e.y - 34, 6, FU_C[3].wb);
  if (e.grd <= 0) {
    e.grd = 0;
    staggerBoss(e, furDm(e, 1.3));
    e.grd = 100; e.blkT = 0;
    say("Alecto’s wing guard breaks!");
    SFX.shatter(); sh = Math.max(sh, 6);
  } else fx.push({ x: e.x, y: e.y - e.h - 6, vx: 0, vy: -0.6, l: 22, c: "#cdbb9c", t: "BLOCKED" });
  return 1;
}

// Burning: ticked from stepP every frame.
function furStatusTick() {
  if (!(p.brn > 0)) return;
  p.brn--;
  if (p.brn % 4 === 0) fx.push({ x: p.x + (R() - 0.5) * 12, y: p.y - 8 - R() * 30, vx: 0, vy: -0.9, l: 14, c: R() < 0.5 ? "#ff7a26" : "#ffd36a", t: 0 });
  if (p.brn % 30 === 0 && p.hp > 0) {
    const d = p.brnD || 2;
    if (p.hp - d <= 0) { p.inv = 0; p.parry = 0; hurt(d, 0, { np: 1, kb: 0, inv: 0 }); }
    else { p.hp -= d; fx.push({ x: p.x + (R() - 0.5) * 8, y: p.y - 44, vx: 0, vy: -0.7, l: 26, c: "#ffb060", t: "-" + d }); }
  }
}

// ===== Death =====
function furDeath(e) {
  if (p.grab && p.grab.e === e) p.grab = null;
  pj = pj.filter(o => o.fu !== e);
  furDead.push({ sk: e.fur, x: e.x, alt: e.alt, f: e.f, t: 0, vy: 0, parts: [] });
  SFX.screech(e.fur);
  hitstop = Math.max(hitstop, 6); sh = Math.max(sh, 6);
  for (const o of en) if (o !== e && o.fur && !o.dead) {
    o.rg = 1; o.sp *= 1.3; o.grd = 100;
    say(FU_NAMES[o.fur] + " shrieks over her sister’s death!");
  }
}

function stepFurDead() {
  furDead = furDead.filter(z => {
    z.t++;
    if (z.alt > 0) { z.vy += 0.45; z.alt = Math.max(0, z.alt - z.vy); if (z.alt <= 0) { SFX.land(); burst(z.x, G - 4, 8, "#5a4a4a"); } }
    const y = G - z.alt;
    if (z.sk === 1 && z.t === 14) {
      SFX.ash();
      for (let i = 0; i < 90; i++) z.parts.push({ x: z.x + (R() - 0.5) * 24, y: y - R() * 56, vx: (R() - 0.5) * 2.6, vy: -0.3 - R() * 1.6, l: 70 + R() * 70, c: R() < 0.12 ? FU_C[1].eye : ["#8a8090", "#5e5662", "#b9aebd", "#433b45"][(R() * 4) | 0], s: R() < 0.3 ? 2 : 1 });
    }
    if (z.sk === 2) {
      if (z.t < 150 && z.t % 2 === 0) { const n = z.t < 30 ? 1 : 3; for (let i = 0; i < n; i++) z.parts.push({ x: z.x + (R() - 0.5) * 22, y: y - 4 - R() * (z.t < 120 ? 44 : 30), vx: (R() - 0.5) * 0.4, vy: -0.8 - R() * 1.2, l: 18 + R() * 16, c: ["#ffd36a", "#ff7a26", "#c22a14"][(R() * 3) | 0], s: R() < 0.4 ? 2 : 1, fire: 1 }); }
      if (z.t === 2) SFX.fire();
      if (z.t >= 140 && z.t < 240) { const cut = (z.t - 140) / 100; for (let i = 0; i < 3; i++) z.parts.push({ x: z.x + (R() - 0.5) * 22, y: y - 44 * (1 - cut), vx: (R() - 0.5) * 0.6, vy: 0.3 + R() * 0.6, l: 50, c: ["#4a3c38", "#2a201e", "#6a5a54"][(R() * 3) | 0], s: 1, dust: 1 }); }
    }
    if (z.sk === 3 && z.t > 36 && z.t < 160 && z.t % 6 === 0) z.parts.push({ x: z.x + (R() - 0.5) * 40, y: G - 2, vx: 0, vy: -0.25, l: 26, c: R() < 0.3 ? FU_C[3].eye : "#5a4a3a", s: 2, bub: 1 });
    for (const q of z.parts) {
      q.x += q.vx; q.y += q.vy; q.l--;
      if (q.fire) q.vy -= 0.02;
      else if (q.dust) { q.vy += 0.05; if (q.y > G - 1) { q.y = G - 1; q.vy = 0; q.vx *= 0.5; } }
      else if (!q.bub) { q.vx *= 0.97; q.vy = q.vy * 0.97 + 0.025; }
    }
    z.parts = z.parts.filter(q => q.l > 0);
    return z.t < (z.sk === 1 ? 160 : z.sk === 2 ? 320 : 300) || z.parts.length;
  });
}

function drawFurDead() {
  for (const z of furDead) {
    const y = G - z.alt, t = z.t;
    if (z.sk === 1) {
      if (t < 14) { const s = mkFur(1, "hurt", 1); X.save(); X.globalAlpha = 1; ds(s, z.x, y, z.f, FU_K * (1 + t * 0.006), (t >> 1) & 1 && !SET.flashRed); X.restore(); }
    } else if (z.sk === 2) {
      const ground = z.alt <= 0;
      const pose = ground ? "kneel" : "hurt";
      const ch = Math.max(0, Math.min(1, (t - 40) / 80));
      const cut = Math.max(0, Math.min(1, (t - 140) / 100));
      if (cut < 1) {
        X.save();
        if (cut > 0) { X.beginPath(); X.rect(z.x - 40, y - 64 + 64 * cut * 0.75, 80, 80); X.clip(); }
        if (ch < 1) { X.globalAlpha = 1 - ch; ds(mkFur(2, pose, 0), z.x, y, z.f, FU_K); }
        if (ch > 0) { X.globalAlpha = ch; ds(mkFur(2, pose, 0, 1), z.x, y, z.f, FU_K); }
        X.restore();
      }
      if (cut > 0) { X.save(); X.globalAlpha = Math.max(0, 1 - (t - 240) / 80); X.fillStyle = "#2e2422"; X.beginPath(); X.ellipse(z.x, G - 1, 6 + cut * 12, 1.5 + cut * 2.5, 0, 0, 7); X.fill(); X.restore(); }
    } else {
      const fall = Math.min(1, t / 36), m = Math.max(0, Math.min(1, (t - 36) / 120)), fade = Math.max(0, 1 - (t - 170) / 110);
      X.save(); X.globalAlpha = fade * 0.95; X.fillStyle = "#3b2a24";
      X.beginPath(); X.ellipse(z.x - z.f * 14 * fall, G - 1, 4 + m * 28, 1 + m * 3.5, 0, 0, 7); X.fill();
      X.fillStyle = "#6a5a2a"; X.globalAlpha = fade * 0.5 * m; X.beginPath(); X.ellipse(z.x - z.f * 10, G - 2, 3 + m * 14, 0.8 + m * 1.4, 0, 0, 7); X.fill();
      X.restore();
      if (m < 1) {
        const s = mkFur(3, "slump", 0);
        X.save();
        X.globalAlpha = 1 - m * 0.85;
        X.translate(z.x | 0, G | 0); X.scale(1 + m * 0.6, 1 - m * 0.92); X.rotate(-z.f * 1.35 * fall);
        X.scale(z.f * FU_K, FU_K); X.drawImage(s.cv, -32, -62, 64, 64);
        X.restore();
      }
    }
    for (const q of z.parts) {
      X.globalAlpha = Math.max(0, Math.min(1, q.l / 30)); X.fillStyle = q.c;
      X.fillRect(q.x | 0, q.y | 0, q.s, q.s);
    }
    X.globalAlpha = 1;
  }
}

// ===== Effects drawn with the boss (render.js dE) =====
function furFx(e, y) {
  const C = FU_C[e.fur];
  if (e.alt > 8) { // shadow on the floor
    X.save(); X.globalAlpha = Math.max(0.12, 0.4 - e.alt / 400); X.fillStyle = "#000";
    X.beginPath(); X.ellipse(e.x, G - 1, 14 - Math.min(8, e.alt / 20), 3, 0, 0, 7); X.fill(); X.restore();
  }
  if (e.flyOn && furAir(e) && !(e.down > 0)) { // parry counter: two pips
    for (let i = 0; i < 2; i++) { X.fillStyle = i < e.parN ? "#ffd86a" : "#3a2a2a"; X.fillRect((e.x - 6 + i * 8) | 0, (y - e.h - 12) | 0, 5, 3); }
  }
  if (e.fur === 3) { // guard bar
    const bw = 30, bx = (e.x - bw / 2) | 0, by = (y - e.h - 10) | 0;
    X.fillStyle = "#000"; X.fillRect(bx - 1, by - 1, bw + 2, 4);
    X.fillStyle = e.blk > 0 ? "#fff4d0" : C.wb; X.fillRect(bx, by, bw * Math.max(0, e.grd) / 100, 2);
  }
  if (e.mv === "volley" && e.mi === 0) { // gathering bolts in her hands
    const k = e.mt / 30;
    X.save(); X.globalAlpha = 0.35 + 0.4 * k; X.fillStyle = C.bolt;
    X.beginPath(); X.arc(e.x + e.f * 8, y - 40, 2 + k * 5, 0, 7); X.fill(); X.restore();
  }
}

function drawFurBolt(o) {
  const C = FU_C[o.sk] || FU_C[1];
  X.save();
  X.globalAlpha = 0.35; X.fillStyle = C.bolt;
  X.beginPath(); X.arc(o.x - o.vx * 1.6, o.y - o.vy * 1.6, 4, 0, 7); X.fill();
  X.globalAlpha = 0.6; X.beginPath(); X.arc(o.x, o.y, 5, 0, 7); X.fill();
  X.globalAlpha = 1; X.fillStyle = C.lt; X.beginPath(); X.arc(o.x, o.y, 2.4, 0, 7); X.fill();
  X.restore();
}
